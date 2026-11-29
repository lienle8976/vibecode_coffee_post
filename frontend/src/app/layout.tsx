import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CoffeePOS",
  description: "Phần mềm bán hàng quán cà phê",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
