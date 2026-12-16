import Link from "next/link";
import { Header, Panel, Empty, SourceFoot } from "@/components/ui";
import { tokenDirectory } from "@/server/ecosystem";
import { short } from "@/domain/display";
export const dynamic = "force-dynamic";
export const metadata = { title: "Token intelligence" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q || "").slice(0, 100);
  const { items: tokens, page, hasNext } = await tokenDirectory(q, params.page);
  const pageHref = (target: number) =>
    "/tokens?" +
    new URLSearchParams({ ...(q ? { q } : {}), page: String(target) });
  return (
    <>
      <Header eyebrow="Mint-level evidence" title="Token intelligence">
        Follow the same asset across pools, quote pairs and protocols using its
        Solana mint address.
      </Header>
      <Panel title="Tracked mint directory">
        <form className="filters">
          <label>
            Mint address or symbol
            <input name="q" defaultValue={q} maxLength={100} />
          </label>
          <button className="primary">Find token</button>
        </form>
        {!!tokens.length && (
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Mint</th>
                  <th>Discovered pools</th>
                  <th>DEXes</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((t) => (
                  <tr key={t.mint}>
                    <td>
                      <Link href={"/tokens/" + t.mint}>
                        {t.symbol || short(t.mint)}
                      </Link>
                    </td>
                    <td>{short(t.mint)}</td>
                    <td>{t.pools}</td>
                    <td>{t.venues}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!tokens.length && (
          <Empty
            title={page > 1 ? "No mints on this page" : "No matching mint"}
          >
            {page > 1 ? (
              <>
                The filtered mint directory ends before page {page}.{" "}
                <Link href={pageHref(page - 1)}>
                  Return to the previous page
                </Link>
                .
              </>
            ) : (
              "Try a full mint address or another symbol."
            )}
          </Empty>
        )}
        {(page > 1 || hasNext) && (
          <nav className="pagination" aria-label="Token pages">
            {page > 1 && (
              <Link className="button" href={pageHref(page - 1)}>
                ← Previous page
              </Link>
            )}
            <span className="muted">Page {page}</span>
            {hasNext && (
              <Link className="button" href={pageHref(page + 1)}>
                Next page →
              </Link>
            )}
          </nav>
        )}
        <SourceFoot>
          Base and quote membership · each mint and pool pair counted once · up
          to 100 mints per page
        </SourceFoot>
      </Panel>
    </>
  );
}
