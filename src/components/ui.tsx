import Link from "next/link";
import { ArrowUpRight, Database, Radio } from "lucide-react";
import type { ReactNode } from "react";
export function Attribution() {
  return (
    <a
      className="attribution"
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noreferrer"
    >
      Powered by CoinGecko API <ArrowUpRight size={12} />
    </a>
  );
}
export function Header({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div>
        <div className="eyebrow">
          <span className="mint-line" />
          {eyebrow}
        </div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </header>
  );
}
export function Panel({
  title,
  kicker,
  action,
  children,
  className = "",
}: {
  title: string;
  kicker?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      <div className="panel-head">
        <div>
          {kicker && <div className="eyebrow">{kicker}</div>}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      <Database size={24} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function Stat({
  label,
  value,
  hint,
  icon,
  href,
  tone = "",
}: {
  label: string;
  value: string;
  hint: string;
  icon?: ReactNode;
  href?: string;
  tone?: string;
}) {
  const body = (
    <>
      <span className="stat-label">
        {icon}
        {label}
      </span>
      <strong className={"stat-value " + tone}>{value}</strong>
      <span className="stat-hint">{hint}</span>
    </>
  );
  return href ? (
    <Link href={href} className="stat">
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}
export function SourceFoot({ children }: { children?: ReactNode }) {
  return (
    <div className="source-foot">
      <span>{children}</span>
      <Attribution />
    </div>
  );
}
export function Network() {
  return (
    <span className="network">
      <Radio size={13} />
      Solana mainnet
    </span>
  );
}
