// Hook PreToolUse (Bash|PowerShell): chặn lệnh nguy hiểm khó hoàn tác.
// Exit 2 = chặn lệnh, nội dung stderr được gửi lại cho Claude.

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

const input = JSON.parse(raw || "{}");
const cmd = String(input.tool_input?.command ?? "");

const rules = [
  [/git\s+push\b.*(--force\b|-f\b|--force-with-lease)/i, "push --force ghi đè lịch sử trên remote"],
  [/git\s+reset\s+--hard/i, "reset --hard xóa mất thay đổi chưa commit"],
  [/git\s+clean\s+-[a-z]*f/i, "git clean -f xóa file chưa theo dõi"],
  [/rm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\.|\.claude)(\s|\/?$)/i, "xóa đệ quy thư mục quan trọng"],
  // Chỉ chặn khi xóa ĐÚNG thư mục gốc dự án, .claude, .git (không chặn thư mục con như .claude/skills/x)
  [/Remove-Item\b.*-Recurse\b.*\s["']?(\.|\.claude|\.git|~|[A-Z]:\\?)["']?(\s|;|$)/i, "xóa đệ quy thư mục quan trọng"],
  [/rm\s+-[a-z]*r[a-z]*\s+["']?\.git["']?(\s|\/?$)/i, "xóa thư mục .git"],
  [/(cat|type|Get-Content|gc)\s+[^|;]*\.env(?!\.example)(\.|\s|$)/i, "in nội dung file bí mật .env"],
];

for (const [pattern, why] of rules) {
  if (pattern.test(cmd)) {
    console.error(`Đã chặn lệnh: ${why}. Nếu thật sự cần, hãy nhờ người dùng tự chạy.`);
    process.exit(2);
  }
}
