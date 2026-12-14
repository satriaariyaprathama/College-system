import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const viewport: Viewport = {
  themeColor: "#0B1120",
};

export const metadata: Metadata = {
  title: "Kuliah Hub — Executive Academic Flight Deck",
  description: "Personal Academic Trajectory, Telemetry & Portfolio Control System",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kuliah Hub",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=4" },
      { url: "/icon.svg?v=4", type: "image/svg+xml" },
      { url: "/icon-192.png?v=4", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png?v=4", sizes: "512x512", type: "image/png" },
      { url: "/icon-maskable-192.png?v=4", sizes: "192x192", type: "image/png" },
      { url: "/icon-maskable-512.png?v=4", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/icon-192.png?v=4"],
    apple: [
      { url: "/apple-icon.png?v=4", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} font-sans h-full bg-[#070B14] text-slate-100 antialiased selection:bg-blue-600 selection:text-white`}
      >
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(err) {
                    console.log('SW registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
