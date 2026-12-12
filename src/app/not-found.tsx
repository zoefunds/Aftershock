import Link from "next/link";
import { Header } from "@/components/ui";
export default function Missing() {
  return (
    <>
      <Header eyebrow="404 · Research workspace" title="Record unavailable">
        The record may be unpublished, outside the monitored sample or mistyped.
      </Header>
      <Link className="button" href="/investigations">
        Browse investigations →
      </Link>
    </>
  );
}
