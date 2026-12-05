import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MSWD Management Information System",
  description: "Municipal Social Welfare and Development system",
  icons: {
    icon: "/images/new mswd.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full bg-slate-100 text-slate-900">{children}</body>
    </html>
  );
}
