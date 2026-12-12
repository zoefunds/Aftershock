"use client";
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="article-card">
      <h1>Unable to load this view</h1>
      <p>Check the filters or retry when the research database is available.</p>
      {error.digest && <p className="mono">Reference {error.digest}</p>}
      <button onClick={reset}>Retry</button>
    </section>
  );
}
