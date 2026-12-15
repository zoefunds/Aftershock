"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui";

export type UpdateItem = {
  id: string;
  href: string;
  title: string;
  category: string;
  published: string;
  research?: boolean;
};

const storageKey = "aftershock-read-updates-v1";
const signal = "aftershock-read-updates";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(signal, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(signal, update);
  };
}

function snapshot() {
  try {
    return localStorage.getItem(storageKey) || "[]";
  } catch {
    return "unavailable";
  }
}

function parse(raw: string | null): string[] | null {
  if (raw === null || raw === "unavailable") return null;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value
          .filter(
            (id): id is string =>
              typeof id === "string" &&
              /^(event|market|report):[a-zA-Z0-9-]{1,100}$/.test(id),
          )
          .slice(0, 500)
      : [];
  } catch {
    return [];
  }
}

function save(ids: string[]) {
  localStorage.setItem(storageKey, JSON.stringify(ids.slice(0, 500)));
  window.dispatchEvent(new Event(signal));
}

export function UpdateList({ items }: { items: UpdateItem[] }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const seen = parse(raw);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [failed, setFailed] = useState(false);
  const unavailable = raw === "unavailable" || failed;
  const unread = seen ? items.filter((item) => !seen.includes(item.id)) : [];
  const visible = unreadOnly && seen ? unread : items;
  return (
    <div className="content stack">
      <div className="update-controls">
        <p className="muted" role="status" aria-live="polite">
          {unavailable
            ? "Read state unavailable in this browser"
            : seen
              ? `${unread.length} unread of ${items.length} shown updates`
              : "Checking read state…"}
        </p>
        <label className="update-filter">
          <input
            type="checkbox"
            checked={unreadOnly}
            disabled={!seen || unavailable}
            onChange={(event) => setUnreadOnly(event.target.checked)}
          />
          Unread only
        </label>
        <button
          disabled={!seen || unread.length === 0 || unavailable}
          onClick={() => {
            if (!seen) return;
            try {
              save([...items.map((item) => item.id), ...seen]);
            } catch {
              setFailed(true);
            }
          }}
        >
          Mark shown as read
        </button>
      </div>
      {visible.length ? (
        visible.map((item) => {
          const isUnread = !!seen && !seen.includes(item.id);
          return (
            <article className="evidence-row" key={item.id}>
              <Badge tone={item.research ? "green" : undefined}>
                {item.category}
              </Badge>
              <p>
                <Link
                  className="text-action"
                  href={item.href}
                  onClick={() => {
                    if (!seen || unavailable) return;
                    try {
                      save([item.id, ...seen.filter((id) => id !== item.id)]);
                    } catch {
                      setFailed(true);
                    }
                  }}
                >
                  {item.title} →
                </Link>
              </p>
              <small className="muted">
                {item.published}
                {isUnread && <span className="update-unread"> · Unread</span>}
              </small>
            </article>
          );
        })
      ) : (
        <p className="muted">
          All shown updates have been read on this device.
        </p>
      )}
    </div>
  );
}
