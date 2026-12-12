import { cookies } from "next/headers";
import { session } from "@/server/auth";
import { rows } from "@/server/db";
import { Admin, type ConsoleData } from "@/components/admin";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Operator console",
  robots: { index: false, follow: false },
};
export default async function Page() {
  if (!(await session((await cookies()).get("aftershock_session")?.value)))
    return <Admin initial={null} />;
  const [jobs, cohorts, studies, reports, quota] = await Promise.all([
    rows<ConsoleData["jobs"][number]>(
      "select id,kind,status,error_code,attempts,updated_at from jobs order by updated_at desc limit 25",
    ),
    rows<ConsoleData["cohorts"][number]>(
      "select id,as_of from monitor_cohorts order by as_of desc limit 30",
    ),
    rows<ConsoleData["studies"][number]>(
      "select id,as_of from study_runs order by as_of desc limit 15",
    ),
    rows<ConsoleData["reports"][number]>(
      "select id,slug,latest,draft_digest,draft->>'intro' intro from reports order by latest,slug limit 30",
    ),
    rows<ConsoleData["quota"][number]>(
      "select scope,count from rate_limits where (scope='cg-day' and window_at=date_trunc('day',now())) or (scope='cg-month' and window_at=date_trunc('month',now()))",
    ),
  ]);
  return <Admin initial={{ jobs, cohorts, studies, reports, quota }} />;
}
