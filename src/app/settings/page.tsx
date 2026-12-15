import { Header, Panel, SourceFoot } from "@/components/ui";
import {
  ClearReaderData,
  ReaderSettingsForm,
} from "@/components/reader-settings";
export const metadata = { title: "Reader settings" };
export default function Settings() {
  return (
    <>
      <Header eyebrow="Browser-local preferences" title="Reader settings">
        Choose a local reader label and motion preference. These settings never
        leave this browser and do not create a hosted account.
      </Header>
      <Panel title="Profile and display">
        <div className="content">
          <ReaderSettingsForm />
        </div>
        <SourceFoot>
          Device settings and browser storage govern this profile. Market
          measurements, report revisions and event timestamps remain in UTC.
        </SourceFoot>
      </Panel>
      <Panel title="Data on this device">
        <div className="content">
          <ClearReaderData />
        </div>
      </Panel>
    </>
  );
}
