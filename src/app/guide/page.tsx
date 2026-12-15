import Link from "next/link";
import { Header, Panel, SourceFoot } from "@/components/ui";

export const metadata = { title: "Start investigating" };

const steps = [
  {
    title: "1 · Establish the observed scope",
    body: "Open the Observatory to see the monitored pool sample, freshness and available direct-event coverage. These counts are not network-wide totals.",
    href: "/observatory",
    action: "Open Observatory",
  },
  {
    title: "2 · Follow one recorded shock",
    body: "Replay the ALM / SOL withdrawal, choose a five-minute response, then inspect the CoinGecko event and its finalized Solana transaction evidence.",
    href: "/investigations/e6f7df17-4f9b-4b45-b545-d3bbe78e64ba",
    action: "Open the ALM case",
  },
  {
    title: "3 · Compare the wider market",
    body: "DEX Intelligence compares pools on a common capture window. Liquidity Flows separates verified direct events from changes in provider-reported USD reserves.",
    href: "/dex",
    action: "Compare protocols",
  },
  {
    title: "4 · Inspect and reproduce the finding",
    body: "Report 001 freezes its sample, calculations, sources, limitations and revision digest. The public README has a keyless command to check the published arithmetic.",
    href: "/reports/anatomy-of-a-liquidity-shock-cbd279457a/1",
    action: "Read Report 001",
  },
];

export default function Guide() {
  return (
    <>
      <Header eyebrow="First investigation" title="Start investigating">
        A four-step route through actual market observations, transaction
        evidence and reproducible research. No account or wallet is required.
      </Header>
      <div className="sections">
        {steps.map((step) => (
          <Panel key={step.href} title={step.title}>
            <div className="content">
              <p>{step.body}</p>
              <Link className="text-action" href={step.href}>
                {step.action} →
              </Link>
            </div>
          </Panel>
        ))}
      </div>
      <Panel title="How to read an evidence label">
        <div className="content">
          <p>
            A CoinGecko event identifies a provider observation. A finalized
            Solana receipt confirms transaction success and pool association.
            Decoded instructions support an add or remove direction only where
            the program structure is verified. A missing check remains missing;
            timing alone does not prove a migration or cause.
          </p>
          <div className="market-links">
            <Link className="button" href="/methodology">
              Read the methodology
            </Link>
            <Link className="button" href="/help">
              Get help with coverage
            </Link>
          </div>
        </div>
        <SourceFoot>
          This guide links to live pages and one immutable historical report.
        </SourceFoot>
      </Panel>
    </>
  );
}
