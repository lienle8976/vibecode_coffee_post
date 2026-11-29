// Hook PostToolUse (Edit|Write|MultiEdit): sau khi Claude sửa code, nhắc đúng tài liệu cần cập nhật
// (theo bảng "Thay đổi gì thì cập nhật ở đâu" trong .claude/rules/cap-nhat-tai-lieu.md).
// Không chặn gì: chỉ thêm một dòng nhắc vào ngữ cảnh của Claude qua additionalContext.
let raw = "";
for await (const chunk of process.stdin) raw += chunk;

const input = JSON.parse(raw || "{}");
const root = String(process.env.CLAUDE_PROJECT_DIR ?? "").replaceAll("\\", "/");
let path = String(input.tool_input?.file_path ?? "").replaceAll("\\", "/");
if (root && path.toLowerCase().startsWith(root.toLowerCase())) path = path.slice(root.length).replace(/^\//, "");

const DOCS = ".claude/docs";
/** [điều kiện đường dẫn, tài liệu cần xem lại] — dòng đầu khớp được dùng. */
const MAP = [
  [/^\.claude\/docs\/|^TEST_CHECKLIST\.md$|^CLAUDE\.md$|README\.md$/, null], // đang sửa tài liệu
  [/\.(spec|test|e2e-spec|perf-spec)\.tsx?$|^e2e\/tests\//, "TEST_CHECKLIST.md (số test, trạng thái); use-case.md mục 7 nếu là test LỖI #n"],
  [/^backend\/prisma\//, `${DOCS}/architecture/database.md (bảng, ràng buộc, ERD) + chạy node database/scripts/export-schema.mjs`],
  [/^backend\/src\/orders\/pricing\.ts$/, `${DOCS}/requirements/use-case.md mục 6, .claude/rules/nghiep-vu-ban-hang.md, ${DOCS}/architecture/README.md mục 4`],
  [/^backend\/src\/.*\.(controller|schema)\.ts$/, `${DOCS}/api/README.md (route, quyền, body, mã lỗi) + ma trận quyền test/auth/authorization-matrix.e2e-spec.ts`],
  [/^backend\/src\/auth\//, `${DOCS}/requirements/use-case.md mục 3, cột "Quyền" trong ${DOCS}/api/README.md, NAV trong frontend/src/lib/format.ts`],
  [/^backend\/src\/.*\.module\.ts$/, `${DOCS}/architecture/README.md mục 2–3`],
  [/^frontend\/src\/app\/globals\.css$|^frontend\/src\/components\/ui\.tsx$/, `${DOCS}/ui-ux/design-system.md`],
  [/^frontend\/src\/app\/.*page\.tsx$/, `${DOCS}/ui-ux/README.md (bảng route + mô tả màn) và trang tương ứng trong ui-ux/wireframe-man-hinh.drawio`],
  [/^database\/queries\//, "database/README.md (danh sách báo cáo) + test backend/test/database/sql-files.e2e-spec.ts"],
  [/^(docker-compose.*\.yml|.*Dockerfile|\.github\/workflows\/)/, `${DOCS}/architecture/README.md mục 7, ${DOCS}/conventions/development.md, CLAUDE.md nếu đổi lệnh`],
  [/package\.json$|^\.env\.example$/, `${DOCS}/conventions/development.md (lệnh, biến môi trường); CLAUDE.md nếu đổi lệnh thường dùng`],
];

const hit = MAP.find(([re]) => re.test(path));
if (hit?.[1]) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: `Nhắc cập nhật tài liệu (rule cap-nhat-tai-lieu) cho ${path}: xem lại ${hit[1]} trước khi báo xong.`,
      },
    }),
  );
}
