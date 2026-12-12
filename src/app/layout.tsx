import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/shell";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: {
    default: "AFTERSHOCK · Solana Market Observatory",
    template: "%s · AFTERSHOCK",
  },
  description:
    "Every market move has a story. Find the evidence. Investigate Solana liquidity events with CoinGecko market data and inspectable transaction evidence.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
