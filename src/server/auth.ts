import {
  randomBytes,
  scrypt as callback,
  timingSafeEqual,
  createHmac,
} from "node:crypto";
import { promisify } from "node:util";
import { first, rows, take } from "./db";
const derive = promisify(callback);
export async function passwordHash(password: string) {
  if (password.length < 14 || password.length > 256)
    throw new Error("PASSWORD_LENGTH");
  const salt = randomBytes(24).toString("hex");
  return (
    "scrypt:" +
    salt +
    ":" +
    ((await derive(password, salt, 64)) as Buffer).toString("hex")
  );
}
export function same(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
const digest = (raw: string) =>
  createHmac("sha256", process.env.SESSION_SECRET!).update(raw).digest("hex");
export async function login(password: string) {
  await take("admin-login", "quarterHour", 5);
  await take("admin-login-hour", "hour", 20);
  const [, salt, hex] = (process.env.ADMIN_PASSWORD_HASH || "").split(":");
  if (!salt || !hex || (process.env.SESSION_SECRET?.length ?? 0) < 32)
    throw new Error("ADMIN_NOT_CONFIGURED");
  if (
    !same(((await derive(password, salt, 64)) as Buffer).toString("hex"), hex)
  )
    throw new Error("UNAUTHENTICATED");
  const raw = randomBytes(32).toString("hex");
  await rows(
    "insert into admin_sessions(id,expires_at) values($1,now()+interval '8 hours')",
    [digest(raw)],
  );
  await rows("insert into audit_log(action) values('login')");
  return raw;
}
export async function session(raw?: string) {
  return !!(
    raw &&
    /^[a-f0-9]{64}$/.test(raw) &&
    process.env.SESSION_SECRET &&
    (await first(
      "select 1 from admin_sessions where id=$1 and expires_at>now()",
      [digest(raw)],
    ))
  );
}
export async function logout(raw: string) {
  await rows("delete from admin_sessions where id=$1", [digest(raw)]);
  await rows("insert into audit_log(action) values('logout')");
}
