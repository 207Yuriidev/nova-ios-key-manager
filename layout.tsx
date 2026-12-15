import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOVA KEY — License Manager",
  description: "Quản lý mã kích hoạt ứng dụng iOS",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}