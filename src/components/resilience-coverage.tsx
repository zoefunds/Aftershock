import type { summarizeResilience } from "@/domain/resilience";
import { resilienceCoverage } from "@/domain/resilience-coverage";
import { Panel, SourceFoot } from "./ui";

export function ResilienceCoverage({
  result,
}: {
  result: ReturnType<typeof summarizeResilience>;
}) {
  const rows = resilienceCoverage(result);
  return (
    <Panel
      title="Why a comparison may be unavailable"
      kicker="Matching input coverage"
    >
      <div className="resilience-coverage">
        {rows.map((row) => (
          <section key={row.dex}>
            <h3>{row.dex}</h3>
            <dl>
              <div>
                <dt>Retained mints</dt>
                <dd>{row.retained}</dd>
              </div>
              <div>
                <dt>SOL-adjusted outcome</dt>
                <dd>{row.outcome}</dd>
              </div>
              <div>
                <dt>Prior positive reserve</dt>
                <dd>{row.reserve}</dd>
              </div>
              <div>
                <dt>Positive withdrawal intensity</dt>
                <dd>{row.intensity}</dd>
              </div>
              <div>
                <dt>Continuous pre-event hour</dt>
                <dd>{row.prePath}</dd>
              </div>
              <div>
                <dt>All matching inputs</dt>
                <dd>{row.allInputs}</dd>
              </div>
            </dl>
          </section>
        ))}
      </div>
      <SourceFoot>
        Counts come from this view&apos;s retained event evidence. All matching
        inputs require a SOL-adjusted outcome, pool age, positive prior reserve
        and intensity, and twelve consecutive volume-bearing five-minute closes
        before the event. This is an upper bound before quote, timing and
        covariate matching. Missing observations are not zero values.
      </SourceFoot>
    </Panel>
  );
}
