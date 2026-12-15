"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

const key = "aftershock-reader-settings-v1";
type Settings = { label: string; motion: "system" | "reduced" };
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("aftershock-reader-settings", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("aftershock-reader-settings", update);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) || "{}";
  } catch {
    return "unavailable";
  }
}
function parse(raw: string | null): Settings | null {
  if (raw === null || raw === "unavailable") return null;
  try {
    const value = JSON.parse(raw);
    return {
      label:
        typeof value.label === "string" && value.label.length <= 40
          ? value.label
          : "",
      motion: value.motion === "reduced" ? "reduced" : "system",
    };
  } catch {
    return { label: "", motion: "system" };
  }
}
export function applyReaderSettings() {
  const settings = parse(snapshot());
  document.documentElement.dataset.readerMotion = settings?.motion || "system";
}
export function ProfileSummary() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const settings = parse(raw);
  return (
    <p>
      {settings?.label
        ? `Reader: ${settings.label}. `
        : "Reader label not set. "}
      <Link className="text-action" href="/settings">
        Edit local settings →
      </Link>
    </p>
  );
}
export function ReaderSettingsForm() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const settings = parse(raw);
  const [message, setMessage] = useState("");
  if (raw === "unavailable")
    return <p className="notice">Browser storage is unavailable.</p>;
  if (!settings) return <p className="muted">Loading local settings…</p>;
  return (
    <form
      className="filters"
      key={raw}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const label = String(data.get("label") || "").trim();
        if (label.length > 40 || (label.length > 0 && label.length < 2)) {
          setMessage("Use 2–40 characters, or leave the label blank.");
          return;
        }
        const motion = data.get("motion") === "reduced" ? "reduced" : "system";
        try {
          localStorage.setItem(key, JSON.stringify({ label, motion }));
          window.dispatchEvent(new Event("aftershock-reader-settings"));
          applyReaderSettings();
          setMessage("Saved in this browser.");
        } catch {
          setMessage("Browser storage is unavailable.");
        }
      }}
    >
      <label>
        Reader label
        <input
          name="label"
          defaultValue={settings.label}
          minLength={2}
          maxLength={40}
          placeholder="Optional"
        />
      </label>
      <label>
        Motion
        <select name="motion" defaultValue={settings.motion}>
          <option value="system">Follow device setting</option>
          <option value="reduced">Reduce motion</option>
        </select>
      </label>
      <button className="primary">Save settings</button>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </form>
  );
}

export function ClearReaderData() {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <p className="muted">
        Remove your reader label, motion preference, saved research links and
        public-update read state from this browser. Market and publication data
        on the server are unaffected.
      </p>
      {confirming ? (
        <div
          className="inline-actions"
          role="group"
          aria-label="Confirm local data removal"
        >
          <button onClick={() => setConfirming(false)}>Cancel</button>
          <button
            className="danger"
            onClick={() => {
              try {
                for (const item of [
                  key,
                  "aftershock-reading-list-v1",
                  "aftershock-read-updates-v1",
                ])
                  localStorage.removeItem(item);
                for (const event of [
                  "aftershock-reader-settings",
                  "aftershock-reading-list",
                  "aftershock-read-updates",
                ])
                  window.dispatchEvent(new Event(event));
                applyReaderSettings();
                setMessage("Local reader data removed from this browser.");
              } catch {
                setMessage("Browser storage is unavailable.");
              }
              setConfirming(false);
            }}
          >
            Remove local data
          </button>
        </div>
      ) : (
        <div className="inline-actions">
          <button onClick={() => setConfirming(true)}>
            Clear device data…
          </button>
        </div>
      )}
      <p role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
