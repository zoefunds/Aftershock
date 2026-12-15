import Link from "next/link";
import { Header, Attribution } from "@/components/ui";
export const metadata = { title: "Privacy and data rights" };
export default function Page() {
  return (
    <div className="prose">
      <Header eyebrow="Reference" title="Privacy and data rights" />
      <h2>Public market research</h2>
      <p>
        AFTERSHOCK displays bounded derived research from CoinGecko market
        observations and Solana mainnet transactions. Public reading requires no
        account or wallet. Saved research links, the optional reader label,
        motion preference, and public-update read state stay in this browser and
        are not sent to the server. The platform collects no wallet credentials.
      </p>
      <h2>Sources and retention</h2>
      <p>
        Market data remains subject to the provider’s terms. The software
        license covers original application code. Hackathon API access ends on
        31 December 2026. Stored research has an explicit as-of date.
      </p>
      <p>
        <Attribution /> ·{" "}
        <a href="https://www.coingecko.com/en/api_terms">CoinGecko API terms</a>
      </p>
      <h2>Operator access and corrections</h2>
      <p>
        The operator console uses a short-lived session cookie. Public readers
        can{" "}
        <a href="https://github.com/zoefunds/Aftershock/issues">
          request a correction
        </a>{" "}
        with the report permalink and source reference. Market research is
        informational. See the <Link href="/methodology">methodology</Link> for
        coverage and interpretation.
      </p>
    </div>
  );
}
