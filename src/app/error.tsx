"use client";
import Link from "next/link";
export default function ErrorBoundary({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <section className="article-card" role="alert">
      <h1>Unable to load this view</h1>
      <p>
        The data request may have failed temporarily. Try loading the view
        again, or check current collection status.
      </p>
      {error.digest && <p className="mono">Error reference {error.digest}</p>}
      <div className="report-meta">
        <button className="primary" type="button" onClick={retry}>
          Try again
        </button>
        <Link className="button" href="/status">
          System status
        </Link>
        <Link className="button" href="/help">
          Help and support
        </Link>
      </div>
    </section>
  );
}
