import IssueForm from "@/components/IssueForm";
import "@/components/issues.css";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "@/components/reading-theme.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bani Reader",
  description: "Read bani and align a recording with the text, line by line.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en" suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.reading=localStorage.getItem('bani.theme')||'Midnight'}catch{}"}}/></head>
      <body className="min-h-full flex flex-col">{children}<IssueForm/></body>
    </html>
  );
}
