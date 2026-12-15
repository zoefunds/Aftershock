import { notFound } from "next/navigation";
import { report, slugSchema } from "@/server/read";
import { PublicationView } from "@/components/publication";
import { SaveAction } from "@/components/reading-list";
type Params = Promise<{ slug: string; revision?: string[] }>;
async function load(params: Params) {
  const { slug, revision } = await params;
  if (
    !slugSchema.safeParse(slug).success ||
    (revision && (revision.length !== 1 || !/^\d{1,5}$/.test(revision[0])))
  )
    notFound();
  const r = await report(slug, revision ? Number(revision[0]) : undefined);
  if (!r) notFound();
  return r;
}
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Params }) {
  const r = await load(params);
  return {
    title: r.payload.title,
    alternates: { canonical: "/reports/" + r.slug + "/" + r.version },
  };
}
export default async function Page({ params }: { params: Params }) {
  const r = await load(params);
  return (
    <>
      <div className="market-links">
        <SaveAction
          href={"/reports/" + r.slug + "/" + r.version}
          title={r.payload.title}
          kind="Report"
        />
      </div>
      <PublicationView
        p={r.payload}
        slug={r.slug}
        version={r.version}
        latest={r.latest}
        number={r.number}
        digest={r.digest}
        publishedAt={r.published_at}
      />
    </>
  );
}
