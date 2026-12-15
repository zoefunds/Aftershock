export default function Loading() {
  return (
    <div className="loading" role="status" aria-busy="true" aria-live="polite">
      <p className="muted">Loading research workspace…</p>
      <div className="loading-title skeleton" aria-hidden="true" />
      <div className="loading-subtitle skeleton" aria-hidden="true" />
      <div className="loading-cards" aria-hidden="true">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
      <div className="loading-panel skeleton" aria-hidden="true" />
    </div>
  );
}
