import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kaarya", template: "%s · Kaarya" },
  description: "Plan. Approve. Deliver. — the work portal of Shree Gajanan Technologies Pvt Ltd",
  manifest: "/kaarya/manifest.json",
  icons: { icon: "/kaarya/icon-192.png", apple: "/kaarya/icon-192.png" },
};

export const viewport: Viewport = { themeColor: "#1E3A8A" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
