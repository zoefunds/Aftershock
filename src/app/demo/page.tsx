import Link from "next/link";
import { Header, Attribution } from "@/components/ui";
export const metadata = { title: "Research walkthrough" };
export default function Demo() {
  return (
    <>
      <Header
        eyebrow="Product walkthrough"
        title="Investigate a liquidity shock"
      >
        Follow the evidence for ALM / SOL from the Observatory to a reviewed,
        reproducible publication.
      </Header>
      <video
        style={{ width: "100%", borderRadius: 8, background: "#0b111b" }}
        controls
        playsInline
        preload="metadata"
        poster="/demo/poster.jpg"
      >
        <source src="/demo/aftershock.mp4" type="video/mp4" />
        <track
          kind="captions"
          src="/demo/captions.vtt"
          srcLang="en"
          label="English"
        />
      </video>
      <div className="market-links">
        <Link
          className="button"
          href="/investigations/e6f7df17-4f9b-4b45-b545-d3bbe78e64ba"
        >
          Open the investigation
        </Link>
        <Link
          className="button"
          href="/reports/anatomy-of-a-liquidity-shock-cbd279457a/1"
        >
          Read the exact revision
        </Link>
        <Attribution />
      </div>
      <section className="article-card" aria-labelledby="current-coverage">
        <h2 id="current-coverage">
          Continue into the current multi-DEX research
        </h2>
        <p>
          The 2:07 recording follows the original PumpSwap ALM case. That
          publication is frozen as revision 1. The live Observatory now monitors
          multiple CoinGecko Solana venues; the later token edition follows one
          mint across Meteora and PumpSwap. Its transaction matches support the
          recorded PumpSwap events, but do not establish a cross-DEX migration.
        </p>
        <div className="market-links">
          <Link className="button" href="/observatory">
            Explore monitored markets
          </Link>
          <Link className="button" href="/dex">
            Compare DEX coverage
          </Link>
          <Link
            className="button"
            href="/reports/market/b97c1572-cd2e-4254-bbd8-29986031a2ac"
          >
            Read the cross-DEX edition
          </Link>
        </div>
      </section>
    </>
  );
}
