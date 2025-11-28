import type { Metadata } from "next";
import { Crimson_Pro, Space_Grotesk } from "next/font/google";
import "./globals.css";

const crimsonPro = Crimson_Pro({
  subsets: ["latin"],
  variable: "--font-crimson",
  weight: ["400", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Exam God Cheatsheet Generator",
  description: "AI-powered exam cheatsheet generation from PDF materials",
  icons: {
    icon: [
      { url: "/logo_cheat_sheet_gen.png", sizes: "32x32" },
      { url: "/logo_cheat_sheet_gen.png", sizes: "192x192" },
    ],
    apple: { url: "/logo_cheat_sheet_gen.png", sizes: "180x180" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${crimsonPro.variable} ${spaceGrotesk.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
