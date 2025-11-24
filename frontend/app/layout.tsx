import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Exam God Cheatsheet Generator",
  description: "AI-powered exam cheatsheet generation from PDF materials",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
