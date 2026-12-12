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
    </>
  );
}
