import Link from "next/link";
import { Header, Panel, SourceFoot } from "@/components/ui";
import { ReadingList } from "@/components/reading-list";
import { ProfileSummary } from "@/components/reader-settings";
export const metadata = { title: "Reader workspace" };
export default function Workspace() {
  return (
    <>
      <Header eyebrow="Browser-local profile" title="Reader workspace">
        Keep investigations and publications together on this device. No public
        account, wallet or server-side personal record is created.
      </Header>
      <div className="content">
        <ProfileSummary />
      </div>
      <Panel
        title="Saved research"
        action={
          <Link className="text-action" href="/reports">
            Browse reports →
          </Link>
        }
      >
        <div className="content">
          <ReadingList />
        </div>
        <SourceFoot>
          Saved links are held only in this browser and can be removed here.
          Published evidence remains public at its permanent URL.
        </SourceFoot>
      </Panel>
    </>
  );
}
