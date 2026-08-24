import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MockMate Admin",
  description: "Admin panel for MockMate",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#060a13] text-white min-h-screen antialiased">{children}</body>
    </html>
  );
}
