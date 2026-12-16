import Link from "next/link";
import type { marketReports } from "@/server/market-study";
import { short, stamp } from "@/domain/display";
import { Attribution, Badge } from "./ui";

type Edition = Awaited<ReturnType<typeof marketReports>>[number];

export function EditionCard({
  edition,
  action = "Read market study",
}: {
  edition: Edition;
  action?: string;
}) {
  return (
    <article className="article-card edition-card">
      <Badge tone="green">Published study · frozen edition</Badge>
      <h2>
        {edition.kind === "lifecycle"
          ? "Observable market lifecycle"
          : edition.title}
      </h2>
      {edition.mint && (
        <p className="edition-mint" title={edition.mint}>
          {edition.symbol && (
            <span className="edition-symbol">
              {edition.symbol.slice(0, 32)} · observed label
            </span>
          )}
          <span>Mint {short(edition.mint)} · full address in edition</span>
        </p>
      )}
      <p>
        {stamp(edition.published_at)} · {edition.kind}
      </p>
      <Link
        className="text-action"
        href={"/reports/market/" + edition.id}
        aria-label={
          action +
          ": " +
          edition.title +
          (edition.mint ? " · mint " + edition.mint : "")
        }
      >
        {action} →
      </Link>
      <div className="edition-attribution">
        <Attribution />
      </div>
    </article>
  );
}
