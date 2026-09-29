import type { Metadata } from "next";
import "./globals.css";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastProvider } from "@/lib/toastContext";
import { WebPreload } from "@/components/WebPreload";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Client Feedback Reconciler | YIIC 8.0 MVP",
  description: "AI-powered tool that converts scattered, contradictory client feedback into a structured, reviewable revision brief.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="bg-zinc-950 text-zinc-100 font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <WebPreload />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
