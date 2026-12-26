import type { ReactNode } from "react";
import type { Report } from "./api";

type Point = {
  label: string;
  value: number;
  extra?: number;
  action: () => void;
};
function Chart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="visual">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function Lines({ points, dual = false }: { points: Point[]; dual?: boolean }) {
  const max = Math.max(1, ...points.flatMap((p) => [p.value, p.extra ?? 0]));
  const x = (i: number) =>
    points.length === 1 ? 146 : 22 + (i * 248) / Math.max(1, points.length - 1);
  const y = (n: number) => 75 - (n / max) * 60;
  const line = (second: boolean) =>
    points
      .map((p, i) => x(i) + "," + y(second ? (p.extra ?? 0) : p.value))
      .join(" ");
  return (
    <svg
      className="series"
      viewBox="0 0 290 100"
      aria-label="Values by provisional due day"
    >
      {[0, max].map((n) => (
        <g key={n}>
          <text x="1" y={y(n) + 3}>
            {n}
          </text>
          <path d={`M 19 ${y(n)} H 280`} />
        </g>
      ))}
      <polyline points={line(false)} />
      {dual && <polyline className="secondary" points={line(true)} />}
      {points.map((p, i) => (
        <g
          key={p.label}
          tabIndex={0}
          role="button"
          aria-label={p.label + ", " + p.value + (dual ? ", " + p.extra : "")}
          onClick={p.action}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              p.action();
            }
          }}
        >
          <title>
            {p.label}: {p.value}
            {dual ? " / " + p.extra : ""}
          </title>
          <rect x={x(i) - 10} y="2" width="20" height="91" fill="transparent" />
          <circle cx={x(i)} cy={y(p.value)} r="3.3" />
          {dual && (
            <circle
              className="secondary"
              cx={x(i)}
              cy={y(p.extra ?? 0)}
              r="3"
            />
          )}
          <text x={x(i)} y="94" textAnchor="middle">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
function Bars({ points }: { points: Point[] }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="rank-bars">
      {points.map((p) => (
        <button
          key={p.label}
          title={p.label + ": " + p.value}
          onClick={p.action}
        >
          <span>{p.label}</span>
          <i>
            <em style={{ width: (100 * p.value) / max + "%" }} />
          </i>
          <b>{p.value}</b>
        </button>
      ))}
    </div>
  );
}
function Pair({ items }: { items: [string, number, () => void][] }) {
  return (
    <div className="metric-pair">
      {items.map(([label, n, action]) => (
        <button key={label} className="metric" onClick={action}>
          <label>{label}</label>
          <strong>{n.toString().padStart(2, "0")}</strong>
        </button>
      ))}
    </div>
  );
}
export function ReportCanvas({
  reports,
  open,
  go,
  day,
  mapping,
}: {
  reports: Report[];
  open: (r: Report) => void;
  go: (page: string, filter?: string) => void;
  day: (n: number) => void;
  mapping: (r: Report) => void;
}) {
  const groups = Array.from(new Set(reports.map((r) => r.day)))
    .sort((a, b) => a - b)
    .map((n) => ({ n, items: reports.filter((r) => r.day === n) }));
  const approved = reports.filter((r) =>
    ["Approved", "Exported", "Archived"].includes(r.status),
  ).length;
  const review = reports.filter((r) => r.status === "In review").length;
  const blocked = reports.filter((r) =>
    ["Blocked", "Failed", "Validation failed"].includes(r.status),
  ).length;
  const fields = reports.reduce((s, r) => s + r.fields, 0),
    available = reports.reduce((s, r) => s + r.available, 0);
  const amt = Math.round((100 * available) / Math.max(fields, 1));
  const availableRank = reports
    .map((r) => ({
      label: r.name,
      value: r.available,
      action: () => mapping(r),
    }))
    .sort((a, b) => b.value - a.value);
  const days = groups.map((g) => ({
    label: "D" + g.n,
    value: g.items.length,
    action: () => day(g.n),
  }));
  const assessment = groups.map((g) => ({
    label: "D" + g.n,
    value: g.items.reduce((s, r) => s + r.available, 0),
    extra: g.items.reduce((s, r) => s + r.fields - r.available, 0),
    action: () => day(g.n),
  }));
  return (
    <div className="report-board">
      <div className="report-lane first">
        <Pair
          items={[
            ["Total returns", reports.length, () => go("Regulatory returns")],
            ["Approved", approved, () => go("Regulatory returns", "Approved")],
          ]}
        />
        <Chart title="Returns by due day">
          <Lines points={days} />
        </Chart>
        <Chart title="Producible items by return">
          <Bars points={availableRank} />
        </Chart>
      </div>
      <div className="report-lane second">
        <Pair
          items={[
            ["Assessed items", fields, () => go("Data mapping")],
            ["Producible items", available, () => go("Data mapping")],
          ]}
        />
        <Chart title="Mapping readiness">
          <div className="chart-key">
            <span>Producible</span>
            <span>Needs input</span>
          </div>
          <button
            className="split-bar"
            onClick={() => go("Data mapping")}
            title={available + " producible of " + fields}
          >
            <i style={{ width: amt + "%" }}>{amt}%</i>
            <b>{100 - amt}%</b>
          </button>
        </Chart>
        <Chart title="Mapping assessment by due day">
          <div className="chart-key">
            <span>Producible</span>
            <span>Needs input</span>
          </div>
          <Lines points={assessment} dual />
        </Chart>
        <Chart title="Assessed items by report type">
          <Bars
            points={["Detail", "COA"].map((k) => ({
              label: k,
              value: reports
                .filter((r) => r.kind === k)
                .reduce((s, r) => s + r.fields, 0),
              action: () => go("Data mapping"),
            }))}
          />
        </Chart>
      </div>
      <div className="report-lane third">
        <Pair
          items={[
            ["In review", review, () => go("Approval center")],
            ["Blocked", blocked, () => go("Validation center")],
          ]}
        />
        <Chart title="Upload layouts by due day">
          <Lines
            points={groups.map((g) => ({
              label: "D" + g.n,
              value: g.items.reduce((s, r) => s + r.files.length, 0),
              action: () => day(g.n),
            }))}
          />
        </Chart>
        <Chart title="Reporting deadlines">
          <div className="due-columns deadline-list">
            {days.map((p) => (
              <button
                key={p.label}
                title={p.value + " returns due on " + p.label}
                onClick={p.action}
              >
                <b>{p.value}</b>
                <i
                  style={{
                    height:
                      Math.max(
                        3,
                        (64 * p.value) / Math.max(...days.map((d) => d.value)),
                      ) + "px",
                  }}
                />
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </Chart>
        <Chart title="Largest mapping gaps">
          <Bars
            points={reports
              .map((r) => ({
                label: r.name,
                value: r.fields - r.available,
                action: () => open(r),
              }))
              .sort((a, b) => b.value - a.value)
              .slice(0, 4)}
          />
        </Chart>
      </div>
    </div>
  );
}
