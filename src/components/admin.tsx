"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Panel, Header, Empty, Badge } from "./ui";
import { stamp } from "@/domain/display";
type Job = {
  id: string;
  kind: string;
  status: string;
  attempts: number;
  error_code: string | null;
  updated_at: string;
};
export type ConsoleData = {
  jobs: Job[];
  cohorts: { id: string; as_of: string }[];
  studies: { id: string; as_of: string }[];
  reports: {
    id: string;
    slug: string;
    latest: number;
    draft_digest: string | null;
    intro: string | null;
  }[];
  quota: { scope: string; count: number }[];
};
async function send(path: string, payload: unknown = {}, method = "POST") {
  const res = await fetch("/api/v1/admin/" + path, {
    method,
    headers: {
      "content-type": "application/json",
      "x-aftershock-action": "operator",
    },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok)
    throw new Error(body.error?.message || "Operator action failed.");
  return body.data;
}
export function Admin({ initial }: { initial: ConsoleData | null }) {
  const router = useRouter(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [job, setJob] = useState<string | null>(null),
    [password, setPassword] = useState("");
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!job) return;
    let cancelled = false,
      timer: ReturnType<typeof setTimeout>;
    let wait = 1500;
    const poll = async () => {
      try {
        const r = await fetch("/api/v1/admin/jobs/" + job, {
          cache: "no-store",
        });
        const b = await r.json();
        if (cancelled) return;
        if (!r.ok) throw new Error(b.error.message);
        setMessage(
          b.data.kind +
            " · " +
            b.data.status +
            (b.data.error_code ? " · " + b.data.error_code : ""),
        );
        if (["done", "failed"].includes(b.data.status)) {
          setJob(null);
          router.refresh();
          return;
        }
        wait = Math.min(15000, wait * 1.5);
        timer = setTimeout(poll, wait);
      } catch {
        if (!cancelled) {
          setMessage("Job status unavailable.");
          setJob(null);
        }
      }
    };
    timer = setTimeout(poll, 1000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job, router]);
  const notice = (
    <p role="status" aria-live="polite" className={message ? "notice" : ""}>
      {message}
    </p>
  );
  if (!initial)
    return (
      <div className="reader">
        <Header eyebrow="Protected workspace" title="Operator sign-in">
          Operators sign in to manage collection jobs and publish research.
        </Header>
        <form
          className="article-card stack"
          onSubmit={(ev) => {
            ev.preventDefault();
            void act(async () => {
              await send("login", { password });
              setPassword("");
              setMessage("Signed in.");
            });
          }}
        >
          <label>
            Operator password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            Sign in
          </button>
          {notice}
        </form>
        <p className="sub">
          Reading the research?{" "}
          <Link className="text-action" href="/reports">
            Browse public reports →
          </Link>
        </p>
      </div>
    );
  return (
    <>
      <Header
        eyebrow="Protected workspace"
        title="Operator console"
        action={
          <button
            onClick={() =>
              act(async () => {
                await send("logout");
                setJob(null);
                setMessage("Signed out.");
              })
            }
          >
            Sign out
          </button>
        }
      >
        Manage ingestion, run cohort studies and review publication revisions.
      </Header>
      {notice}
      <div className="stack">
        <Panel title="Collection jobs">
          <div className="content">
            <div className="controls">
              {["discover", "snapshot", "health"].map((kind) => (
                <button
                  disabled={busy}
                  key={kind}
                  onClick={() =>
                    act(async () => {
                      const j = await send("jobs", { kind });
                      setJob(j.id);
                      setMessage("Queued " + kind);
                    })
                  }
                >
                  Queue {kind}
                </button>
              ))}
            </div>
            <p className="sub">
              {initial.quota
                .map((s) => s.scope + " " + s.count.toLocaleString())
                .join(" · ")}
            </p>
          </div>
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Status</th>
                  <th>Attempt</th>
                  <th>Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {initial.jobs.map((j) => (
                  <tr key={j.id}>
                    <td>{j.kind}</td>
                    <td>
                      {j.status} {j.error_code}
                    </td>
                    <td>{j.attempts}</td>
                    <td>{stamp(j.updated_at)}</td>
                    <td>
                      {j.status === "failed" ? (
                        <button
                          disabled={busy}
                          onClick={() =>
                            act(async () => {
                              await send("jobs/" + j.id + "/retry");
                              setJob(j.id);
                            })
                          }
                        >
                          Retry
                        </button>
                      ) : (
                        <button onClick={() => setJob(j.id)}>Inspect</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Run a frozen study">
          <form
            className="content controls"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void act(async () => {
                const j = await send("studies", {
                  cohort: f.get("cohort"),
                  from: new Date(
                    String(f.get("from")) + "T00:00:00Z",
                  ).toISOString(),
                  asOf: new Date().toISOString(),
                });
                setJob(j.id);
                setMessage("Study queued.");
              });
            }}
          >
            <label>
              Monitoring cohort
              <select name="cohort" required>
                {initial.cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {stamp(c.as_of)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Period start UTC
              <input
                required
                type="date"
                name="from"
                defaultValue={new Date(
                  Date.parse(
                    initial.cohorts[0]?.as_of ?? "1970-01-08T00:00:00Z",
                  ) -
                    7 * 86400000,
                )
                  .toISOString()
                  .slice(0, 10)}
              />
            </label>
            <button disabled={busy || !initial.cohorts.length}>
              Queue study
            </button>
          </form>
          <div className="content">
            {initial.studies.map((s) => (
              <div key={s.id} className="controls">
                <span>Frozen {stamp(s.as_of)}</span>
                <button
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      await send("reports", { studyId: s.id });
                      setMessage("Review draft ready.");
                    })
                  }
                >
                  Create review draft
                </button>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Publication review">
          <div className="content stack">
            {!initial.reports.length && (
              <Empty title="No research drafts">
                Run a study to generate an editorial draft.
              </Empty>
            )}
            {initial.reports.map((r) => (
              <article className="article-card" key={r.id}>
                <Badge>
                  {r.draft_digest ? "Draft" : "Published v" + r.latest}
                </Badge>
                <h3 className="break">{r.slug}</h3>
                {r.draft_digest ? (
                  <>
                    <Link
                      className="text-action"
                      href={"/admin/preview/" + r.id}
                    >
                      Review exact report layout →
                    </Link>
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const intro = new FormData(e.currentTarget).get(
                          "intro",
                        );
                        void act(async () => {
                          await send(
                            "reports/" + r.id,
                            { digest: r.draft_digest, intro },
                            "PATCH",
                          );
                          setMessage("Editorial introduction saved.");
                        });
                      }}
                    >
                      <label>
                        Editorial introduction
                        <textarea
                          name="intro"
                          maxLength={2000}
                          defaultValue={r.intro ?? ""}
                        />
                      </label>
                      <button disabled={busy}>Save introduction</button>
                    </form>
                    <form
                      className="controls"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void act(async () => {
                          await send("reports/" + r.id + "/publish", {
                            digest: r.draft_digest,
                            reviewed: true,
                          });
                          setMessage("Published immutable revision.");
                        });
                      }}
                    >
                      <label>
                        <span>
                          <input type="checkbox" required /> I reviewed the
                          calculations, sources and limitations.
                        </span>
                      </label>
                      <button disabled={busy} className="primary">
                        Publish revision
                      </button>
                    </form>
                  </>
                ) : (
                  <Link
                    className="text-action"
                    href={"/reports/" + r.slug + "/" + r.latest}
                  >
                    Open published revision →
                  </Link>
                )}
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
