import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { session } from "@/server/auth";
import { idSchema } from "@/server/read";
import { first } from "@/server/db";
import { PublicationView } from "@/components/publication";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private draft review",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await session((await cookies()).get("aftershock_session")?.value)))
    notFound();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const r = await first(
    "select slug,latest,draft,draft_digest from reports where id=$1",
    [id],
  );
  if (!r?.draft) notFound();
  return (
    <PublicationView
      p={r.draft}
      slug={r.slug}
      version={r.latest + 1}
      latest={r.latest}
      digest={r.draft_digest}
    />
  );
}
