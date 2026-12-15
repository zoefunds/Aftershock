"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

type Saved = { href: string; title: string; kind: string; savedAt: string };
const key = "aftershock-reading-list-v1";
function valid(value: unknown): value is Saved {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Saved>;
  return (
    typeof item.href === "string" &&
    /^\/(investigations|reports)\/[a-zA-Z0-9/_-]+$/.test(item.href) &&
    typeof item.title === "string" &&
    item.title.length <= 150 &&
    typeof item.kind === "string" &&
    item.kind.length <= 30 &&
    typeof item.savedAt === "string" &&
    !Number.isNaN(Date.parse(item.savedAt))
  );
}
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("aftershock-reading-list", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("aftershock-reading-list", update);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return "unavailable";
  }
}
function parse(raw: string | null): Saved[] | null {
  if (raw === null || raw === "unavailable") return null;
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(valid).slice(0, 50) : [];
  } catch {
    return [];
  }
}
function write(items: Saved[]) {
  localStorage.setItem(key, JSON.stringify(items.slice(0, 50)));
  window.dispatchEvent(new Event("aftershock-reading-list"));
}
export function SaveAction({
  href,
  title,
  kind,
}: {
  href: string;
  title: string;
  kind: string;
}) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const items = parse(raw);
  const [failed, setFailed] = useState(false);
  const state =
    failed || raw === "unavailable"
      ? "error"
      : items === null
        ? "loading"
        : items.some((item) => item.href === href)
          ? "saved"
          : "ready";
  return (
    <button
      disabled={state === "loading" || state === "error"}
      onClick={() => {
        if (!items) return;
        try {
          write(
            state === "saved"
              ? items.filter((item) => item.href !== href)
              : [
                  { href, title, kind, savedAt: new Date().toISOString() },
                  ...items,
                ],
          );
        } catch {
          setFailed(true);
        }
      }}
    >
      <span aria-live="polite">
        {state === "saved"
          ? "Saved · remove"
          : state === "loading"
            ? "Checking saved items"
            : state === "error"
              ? "Browser storage unavailable"
              : "Save to reading list"}
      </span>
    </button>
  );
}
export function ReadingList() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const items = parse(raw);
  if (raw === "unavailable")
    return <p className="notice">Browser storage is unavailable.</p>;
  if (!items) return <p className="muted">Loading saved research…</p>;
  if (!items.length)
    return (
      <p className="muted">
        No saved research in this browser. Open an investigation or report and
        select Save to reading list.
      </p>
    );
  return (
    <div className="stack">
      {items.map((item) => (
        <div className="evidence-row" key={item.href}>
          <p>
            <Link className="text-action" href={item.href}>
              {item.title} →
            </Link>
          </p>
          <small className="muted">
            {item.kind} · saved {new Date(item.savedAt).toLocaleDateString()}
          </small>
          <button
            onClick={() =>
              write(items.filter((entry) => entry.href !== item.href))
            }
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
