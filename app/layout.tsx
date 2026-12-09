import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

// Noto covers Latin and Devanagari with matching metrics, so English and Hindi set as one family.
const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "TrafficPulse AI",
  description: "See the road ahead before you reach it.",
  icons: {
    icon: [
      { url: '/brand/favicon-app-icon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/brand/favicon-app-icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon-app-icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/brand/favicon-app-icon-64.png', sizes: '64x64', type: 'image/png' },
      { url: '/brand/favicon-app-icon.svg', type: 'image/svg+xml' }
    ],
    apple: [
      { url: '/brand/favicon-app-icon-180.png', sizes: '180x180', type: 'image/png' }
    ]
  },
  manifest: '/manifest.json'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${notoSans.variable} ${notoDevanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
