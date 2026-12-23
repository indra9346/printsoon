import type { Metadata, Viewport } from "next";
import { Poppins, Roboto } from "next/font/google";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-poppins", display: "swap" });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-roboto", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3100"),
  title: { default: "PrintSoon – Custom Printing & Corporate Gifts With Your Logo", template: "%s | PrintSoon" },
  description: "Visiting cards, T-shirts, mugs, banners, labels and corporate gifts printed with your logo. Order online with design support and delivery across India.",
  openGraph: { siteName: "PrintSoon", type: "website", locale: "en_IN" },
  icons: { icon: "/brand/logo.png" },
};
export const viewport: Viewport = { themeColor: "#b5139c" };

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${poppins.variable} ${roboto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
