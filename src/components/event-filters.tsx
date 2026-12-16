import Link from "next/link";

type Dex = { id: string; name: string };

export function EventFilters({
  q,
  dexes,
  action,
}: {
  q: Record<string, string>;
  dexes: Dex[];
  action: string;
}) {
  const selectors: [string, string, string[][]][] = [
    [
      "period",
      "Period",
      [
        ["7d", "Last 7 days"],
        ["24h", "Last 24 hours"],
      ],
    ],
    ["dex", "DEX", [["", "All DEXes"], ...dexes.map((d) => [d.id, d.name])]],
    [
      "severity",
      "Magnitude",
      [
        ["", "Any magnitude"],
        ["moderate", "Moderate"],
        ["large", "Large"],
      ],
    ],
    [
      "verification",
      "Transaction",
      [
        ["", "All statuses"],
        ["found_success", "Found onchain"],
        ["unavailable", "Unavailable"],
        ["not_checked", "Awaiting check"],
      ],
    ],
    [
      "sort",
      "Sort by",
      [
        ["latest", "Latest"],
        ["magnitude", "Withdrawal size"],
      ],
    ],
  ];
  return (
    <form className="filters" action={action}>
      <label>
        Pool or mint
        <input
          name="q"
          maxLength={100}
          defaultValue={q.q}
          placeholder="Search name or address"
        />
      </label>
      {selectors.map(([key, label, options]) => (
        <label key={key}>
          {label}
          <select name={key} defaultValue={q[key]}>
            {options.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button className="primary">Apply</button>
      <Link className="button" href={action}>
        Clear
      </Link>
    </form>
  );
}
