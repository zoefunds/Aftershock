import "server-only";
import { integritySample } from "./integrity";
import {
  freezeMarkets,
  publishMarkets,
  marketReport,
  publishedSensitivity,
} from "./market-study";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import {
  overview,
  events,
  status,
  findPools,
  poolDetail,
  bars,
  detail,
  replay,
  studies,
  study,
  reports,
  report,
  idSchema,
  slugSchema,
} from "./read";
import {
  protocolTable,
  marketList,
  poolCapabilities,
  ecosystemSummary,
} from "./ecosystem";
import { rows, first, take, transaction, hash } from "./db";
import { login, logout, session } from "./auth";
import { address } from "../domain/schemas";
import { enqueue } from "./queue";
import { draft, publish, editDraft } from "./study";
const pageSize = z.coerce.number().int().min(1).max(50).default(20);
const feedback: Record<string, [number, string]> = {
  MULTI_DEX_COHORT_REQUIRED: [
    409,
    "Run multi-DEX discovery before creating a market study.",
  ],
  RESILIENCE_COVERAGE_REQUIRED: [
    422,
    "This edition needs five SOL-adjusted outcomes overall and observations from two documented protocols.",
  ],
  RESILIENCE_SAMPLE_LIMIT: [
    422,
    "The sample exceeds the 500-mint edition limit.",
  ],
  INSUFFICIENT_PROTOCOL_COVERAGE: [
    409,
    "At least two protocols with eligible paired snapshots are required.",
  ],
  LIFECYCLE_COVERAGE_REQUIRED: [
    422,
    "A lifecycle edition needs at least three discovered pools across two venue identifiers and two dated pool creations for the same mint.",
  ],
  LIFECYCLE_POOL_LIMIT: [
    422,
    "This mint has more than 100 associated pools. The edition cannot freeze a complete pool sample.",
  ],
  LIFECYCLE_EVENT_LIMIT: [
    422,
    "This mint has more than 150 stored direct events. The edition cannot freeze a complete event sample.",
  ],
  INVALID_INPUT: [400, "Check the requested parameters."],
  UNAUTHENTICATED: [401, "Operator sign-in required."],
  FORBIDDEN: [403, "This action requires the trusted application origin."],
  NOT_FOUND: [404, "The requested public record is unavailable."],
  REVISION_CONFLICT: [409, "The draft changed. Review its latest revision."],
  REVIEW_REQUIRED: [409, "Review the draft before publication."],
  RATE_LIMIT: [429, "Request allowance reached. Try again later."],
  ADMIN_NOT_CONFIGURED: [503, "Operator sign-in requires configuration."],
  UNAVAILABLE: [503, "Research storage is temporarily unavailable."],
};
export function apiError(error: unknown, id = randomUUID()) {
  const raw = error instanceof Error ? error.message : "UNAVAILABLE",
    code =
      error instanceof z.ZodError || error instanceof SyntaxError
        ? "INVALID_INPUT"
        : feedback[raw]
          ? raw
          : "UNAVAILABLE";
  const [status, message] = feedback[code];
  return NextResponse.json(
    {
      error: {
        code,
        message,
        retryable: status === 429 || status >= 500,
        requestId: id,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(status === 429 ? { "Retry-After": "60" } : {}),
      },
    },
  );
}
async function body(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new Error("INVALID_INPUT");
  const reader = req.body?.getReader();
  if (!reader) throw new Error("INVALID_INPUT");
  let size = 0;
  const parts: Uint8Array[] = [];
  try {
    while (true) {
      const v = await reader.read();
      if (v.done) break;
      size += v.value.length;
      if (size > 8192) {
        await reader.cancel();
        throw new Error("INVALID_INPUT");
      }
      parts.push(v.value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(parts).toString()) as unknown;
}
export function checkOrigin(req: NextRequest) {
  const origin = process.env.APP_URL;
  if (
    !origin ||
    req.headers.get("origin") !== new URL(origin).origin ||
    req.headers.get("x-aftershock-action") !== "operator"
  )
    throw new Error("FORBIDDEN");
}
export async function handle(req: NextRequest, path: string[]) {
  const id = randomUUID();
  const [root, key, sub, action] = path;
  const q = Object.fromEntries(req.nextUrl.searchParams);
  const read = req.method === "GET";
  const raw = req.cookies.get("aftershock_session")?.value;
  const respond = (
    data: unknown,
    code = 200,
    meta: Record<string, unknown> = {},
    cache = "no-store",
  ) =>
    NextResponse.json(
      {
        data,
        meta: {
          asOf: null,
          freshness: "unknown",
          coverage: "partial",
          nextCursor: null,
          requestId: id,
          ...meta,
        },
      },
      { status: code, headers: { "Cache-Control": cache } },
    );
  try {
    if (root === "admin") {
      if (!read) checkOrigin(req);
      if (key === "login" && req.method === "POST" && path.length === 2) {
        const b = z
          .object({ password: z.string().min(1).max(256) })
          .strict()
          .parse(await body(req));
        const token = await login(b.password);
        const res = respond({ signedIn: true });
        res.cookies.set("aftershock_session", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 28800,
        });
        return res;
      }
      if (!(await session(raw))) throw new Error("UNAUTHENTICATED");
      if (key === "market-studies" && req.method === "POST") {
        if (path.length === 2) {
          const request = z
            .discriminatedUnion("kind", [
              z
                .object({ kind: z.literal("lifecycle"), mint: address })
                .strict(),
              z
                .object({
                  kind: z.enum([
                    "activity",
                    "fragmentation",
                    "resilience",
                    "brief",
                  ]),
                })
                .strict(),
            ])
            .parse(await body(req));
          return respond(
            {
              id: await freezeMarkets(
                request.kind,
                request.kind === "lifecycle" ? request.mint : undefined,
              ),
            },
            201,
          );
        }
        if (path.length === 4 && action === "publish") {
          const b = z
            .object({
              digest: z.string().regex(/^[a-f0-9]{64}$/),
              reviewed: z.literal(true),
            })
            .strict()
            .parse(await body(req));
          return respond(
            await publishMarkets(idSchema.parse(sub), b.digest, b.reviewed),
          );
        }
      }
      if (key === "logout" && req.method === "POST" && path.length === 2) {
        await logout(raw!);
        const res = respond({ signedIn: false });
        res.cookies.delete("aftershock_session");
        return res;
      }
      if (key === "jobs" && read && sub && path.length === 3) {
        const j = await first(
          "select id,kind,status,attempts,run_after,error_code,updated_at from jobs where id=$1",
          [idSchema.parse(sub)],
        );
        if (!j) throw new Error("NOT_FOUND");
        return respond(j);
      }
      if (key === "jobs" && !sub && req.method === "POST") {
        const b = z
          .object({
            kind: z.enum(["snapshot", "discover", "health", "enrich"]),
            id: idSchema.optional(),
          })
          .strict()
          .parse(await body(req));
        if (
          b.kind === "enrich" &&
          (!b.id ||
            !(await first("select id from investigations where id=$1", [b.id])))
        )
          throw new Error("INVALID_INPUT");
        const at = new Date(
          Math.floor(Date.now() / 3600000) * 3600000,
        ).toISOString();
        const j = await enqueue(
          b.kind,
          "operator:" +
            b.kind +
            ":" +
            (b.id ?? "") +
            ":" +
            Math.floor(Date.now() / 60000),
          b.id ? { id: b.id } : { asOf: at },
          2,
        );
        await rows("insert into audit_log(action,target) values('queue',$1)", [
          j.id,
        ]);
        return respond({ ...j, pollUrl: "/api/v1/admin/jobs/" + j.id }, 202);
      }
      if (
        key === "jobs" &&
        action === "retry" &&
        req.method === "POST" &&
        path.length === 4
      ) {
        const j = await transaction(async () => {
          const v = await first(
            "update jobs set status='queued',retry_base=attempts,run_after=now(),error_code=null where id=$1 and status='failed' returning id",
            [idSchema.parse(sub)],
          );
          if (!v) throw new Error("REVISION_CONFLICT");
          await rows(
            "insert into audit_log(action,target) values('retry',$1)",
            [v.id],
          );
          return v;
        });
        return respond(j, 202);
      }
      if (key === "studies" && req.method === "POST" && !sub) {
        const b = z
          .object({
            cohort: idSchema,
            from: z.iso.datetime(),
            asOf: z.iso.datetime(),
          })
          .strict()
          .parse(await body(req));
        const duration = Date.parse(b.asOf) - Date.parse(b.from);
        if (
          duration <= 0 ||
          duration > 90 * 86400000 ||
          Date.parse(b.asOf) > Date.now() ||
          !(await first("select id from monitor_cohorts where id=$1", [
            b.cohort,
          ]))
        )
          throw new Error("INVALID_INPUT");
        const j = await enqueue("study", "study:" + hash(b), b, 3);
        return respond({ ...j, pollUrl: "/api/v1/admin/jobs/" + j.id }, 202);
      }
      if (key === "reports" && !sub && req.method === "POST") {
        const { studyId } = z
          .object({ studyId: idSchema })
          .strict()
          .parse(await body(req));
        return respond(await draft(studyId), 201);
      }
      if (key === "reports" && sub && req.method === "PATCH" && !action) {
        const b = z
          .object({
            digest: z.string().regex(/^[a-f0-9]{64}$/),
            intro: z.string().max(2000),
          })
          .strict()
          .parse(await body(req));
        return respond({
          digest: await editDraft(idSchema.parse(sub), b.digest, b.intro),
        });
      }
      if (
        key === "reports" &&
        action === "publish" &&
        req.method === "POST" &&
        path.length === 4
      ) {
        const b = z
          .object({
            digest: z.string().regex(/^[a-f0-9]{64}$/),
            reviewed: z.literal(true),
          })
          .strict()
          .parse(await body(req));
        return respond(await publish(idSchema.parse(sub), b.digest, true));
      }
      throw new Error("NOT_FOUND");
    }
    if (!read) throw new Error("FORBIDDEN");
    await take("public-read-global", "minute", 1200);
    const ip =
      process.env.VERCEL === "1"
        ? req.headers.get("x-vercel-forwarded-for")
        : null;
    if (ip)
      await take(
        "reader:" + hash([process.env.SESSION_SECRET, ip]).slice(0, 24),
        "minute",
        60,
      );
    const limit = pageSize.parse(q.limit);
    let data: unknown = null,
      nextCursor: string | null = null;
    let archive = false,
      dataTime: string | null = null;
    if (root === "market-studies" && key && path.length === 2) {
      const record = await marketReport(idSchema.parse(key));
      data = record;
      dataTime = record?.as_of ?? null;
      archive = true;
    }
    if (
      root === "market-studies" &&
      sub === "sensitivity" &&
      path.length === 4 &&
      path[3] === "1"
    ) {
      const record = await publishedSensitivity(idSchema.parse(key));
      data = record;
      dataTime = record?.asOf ?? null;
      archive = true;
    }
    if (root === "protocols" && path.length === 1) data = await protocolTable();
    if (root === "markets" && path.length === 1) data = await marketList(q);
    if (root === "ecosystem" && path.length === 1) {
      const summary = await ecosystemSummary((q.dex || "").slice(0, 100));
      data = summary;
      dataTime = summary.as_of;
    }
    if (root === "pools" && sub === "capabilities" && path.length === 3)
      data = await poolCapabilities(address.parse(key));
    if (root === "integrity" && path.length === 1)
      data = await integritySample(q);
    if (root === "overview" && path.length === 1)
      data = await overview(
        z.enum(["24h", "7d"]).default("24h").parse(q.period),
        (q.dex || "").slice(0, 100),
        z
          .enum(["reported", "screened", "validated"])
          .default("reported")
          .parse(q.mode),
      );
    if (root === "events" && path.length === 1) {
      const p = await events({ ...q, q: q.q ?? q.search ?? "" });
      data = p.items;
      nextCursor = p.nextCursor;
    }
    if (root === "events" && key && path.length <= 3) {
      if (!sub) data = await detail(key);
      else if (sub === "replay") data = await replay(key, q.window);
      else if (["evidence", "comparison"].includes(sub)) {
        const item = await detail(key);
        if (item) {
          if (sub === "comparison")
            data = item.metrics.find(
              (m) =>
                m.horizon ===
                z.coerce
                  .number()
                  .pipe(
                    z.union([
                      z.literal(300),
                      z.literal(1800),
                      z.literal(3600),
                      z.literal(21600),
                      z.literal(86400),
                    ]),
                  )
                  .default(1800)
                  .parse(q.horizon),
            ) ?? { status: "pending" };
          else
            data = {
              providerId: item.event.provider_id,
              sourceId: item.event.source_id,
              time: item.event.t0,
              signature: item.event.signature,
              rpcStatus: item.event.rpc_status,
              poolAssociation: item.event.association,
              semanticStatus: item.event.semantic,
              decodedInstructions: item.event.decoded ?? [],
              slot: item.event.slot,
              coverage: item.coverage.slice(0, limit),
            };
        }
      }
    }
    if (root === "pools" && path.length === 1) {
      const p = await findPools(q.q, q.cursor, limit);
      data = p.items;
      nextCursor = p.nextCursor;
    }
    if (root === "pools" && path.length === 2) data = await poolDetail(key);
    if (root === "pools" && sub === "candles" && path.length === 3) {
      address.parse(key);
      const days =
        z.enum(["1d", "7d"]).default("1d").parse(q.window) === "1d" ? 1 : 7;
      data = await bars(
        key,
        new Date(Date.now() - days * 86400000).toISOString(),
        new Date().toISOString(),
      );
    }
    if (root === "search" && path.length === 1) {
      const term = z.string().trim().min(3).max(100).parse(q.q);
      const [p, e, r] = await Promise.all([
        findPools(term, undefined, 8),
        events({ q: term, limit: "8" }),
        reports(term, 8),
      ]);
      data = { pools: p.items, events: e.items, reports: r.items };
    }
    if (root === "studies" && path.length <= 2) {
      const record = key ? await study(key) : null;
      data = key ? record : await studies();
      dataTime = record?.asOf ?? null;
    }
    if (root === "reports" && path.length === 1) {
      const p = await reports(q.q, limit, q.cursor);
      data = p.items;
      nextCursor = p.nextCursor;
    }
    if (root === "reports" && path.length === 2) {
      const revision = await report(
        slugSchema.parse(key),
        q.version
          ? z.coerce.number().int().positive().max(10000).parse(q.version)
          : undefined,
      );
      data = revision;
      dataTime = revision?.payload.asOf ?? null;
      archive = !!q.version;
    }
    if (root === "status" && path.length === 1) data = await status();
    if (data == null) throw new Error("NOT_FOUND");
    const health = await status();
    return respond(
      data,
      200,
      {
        nextCursor,
        asOf: dataTime ?? health.asOf,
        freshness: archive ? "historical revision" : health.freshness,
      },
      archive
        ? "public, max-age=3600"
        : "public, max-age=15, s-maxage=30, stale-while-revalidate=30",
    );
  } catch (e) {
    return apiError(e, id);
  }
}
