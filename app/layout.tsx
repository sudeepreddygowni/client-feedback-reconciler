import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ToastProvider } from "@/lib/toastContext";
import { ThemeProvider } from "@/lib/themeContext";

const hankenGrotesk = localFont({
  src: "./fonts/hanken-grotesk.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  variable: "--font-hanken-grotesk",
});

export const metadata: Metadata = {
  title: "Reconciler – Conflicting feedback. One clear brief.",
  description:
    "Turn scattered client messages into actionable requirements, detect contradictions, and resolve uncertainty before starting revisions.",
  icons: {
    icon: "/brand/reconciler-icon.png",
    shortcut: "/brand/reconciler-icon.png",
    apple: "/brand/reconciler-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={hankenGrotesk.variable}
    >
      <head>
        {/* Zero-Flash Theme Script: Execute before initial paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var root = document.documentElement;
                  var cr = localStorage.getItem('crtheme');
                  var legacy = localStorage.getItem('cfr_theme');
                  var stored = cr || legacy;
                  var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (stored === 'dark' || stored === 'light') {
                    root.dataset.theme = stored;
                    root.classList.toggle('dark', stored === 'dark');
                    root.classList.toggle('light', stored === 'light');
                  } else {
                    root.removeAttribute('data-theme');
                    root.classList.toggle('dark', systemDark);
                    root.classList.toggle('light', !systemDark);
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
