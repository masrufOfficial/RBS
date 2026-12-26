"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Search,
} from "lucide-react";
import { api, Mapping, Report } from "./api";
type Item = { id: number; name: string; kind: string; item: Mapping };
export function MappingGrid({
  reports,
  open,
}: {
  reports: Report[];
  open: (r: Report) => void;
}) {
  const [search, setSearch] = useState(""),
    [id, setId] = useState(""),
    [status, setStatus] = useState(""),
    [offset, setOffset] = useState(0),
    [result, setResult] = useState<{ total: number; items: Item[] } | null>(
      null,
    ),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setResult(null);
    setError("");
    const t = setTimeout(() => {
      const qs = new URLSearchParams({
        search,
        status,
        offset: String(offset),
      });
      if (id) qs.set("id", id);
      api<{ total: number; items: Item[] }>("mappings?" + qs)
        .then((v) => {
          if (active) setResult(v);
        })
        .catch((e) => {
          if (active) setError(String(e));
        });
    }, 120);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [id, offset, search, status]);
  return (
    <section className="panel">
      <div className="paneltop">
        <h2>Mapping catalogue</h2>
        <span className="count">{result?.total ?? "…"} items</span>
      </div>
      <div className="mappingFilters">
        <label>
          <Search size={14} />
          <input
            placeholder="Search fields or source evidence"
            aria-label="Search mapping evidence"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
            }}
          />
        </label>
        <select
          aria-label="Mapping template"
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            setOffset(0);
          }}
        >
          <option value="">All templates</option>
          {reports.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id} · {r.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Source availability"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setOffset(0);
          }}
        >
          <option value="">All availability</option>
          {[
            "Have",
            "Have – needs mapping / calculation",
            "Parameter / derived in procedure",
            "Partly have",
            "No data – likely nil (confirm)",
            "Don't have",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      {!result && !error && <p className="empty">Loading mappings…</p>}
      {result?.total === 0 && (
        <p className="empty">No source items match these filters.</p>
      )}
      <div className="mapping">
        {result?.items.map(({ id, name, kind, item: f }) => (
          <details key={id + "-" + f.row}>
            <summary>
              <small>{id}</small>
              <strong>{kind === "COA" ? f.meaning : f.field}</strong>
              <ChevronDown size={14} />
            </summary>
            <div className="mapDetail">
              <p>
                {name} · {kind} · {f.status}
              </p>
              <p>{f.meaning}</p>
              <p>
                <b>Source</b> {f.source || "Unspecified"}
              </p>
              <p>
                <b>Method</b> {f.method || "Unspecified"}
              </p>
              <p>{f.note}</p>
              <small>
                {f.sheet}, row {f.row} · {f.group}
              </small>
              {reports.some((r) => r.id === id) && (
                <button
                  className="textbtn"
                  onClick={() => open(reports.find((r) => r.id === id)!)}
                >
                  Open return <ArrowRight size={12} />
                </button>
              )}
            </div>
          </details>
        ))}
      </div>
      {result && result.total > 0 && (
        <div className="pager">
          <button
            disabled={!offset}
            onClick={() => setOffset(offset - 25)}
            aria-label="Previous mapping page"
          >
            <ChevronLeft size={16} />
          </button>
          {offset + 1}–{Math.min(offset + 25, result.total)} of {result.total}
          <button
            disabled={offset + 25 >= result.total}
            onClick={() => setOffset(offset + 25)}
            aria-label="Next mapping page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
type Manifest = {
  period: string;
  version: number;
  config: string | null;
  hash: string | null;
  maker: string | null;
  checker: string | null;
  receipt: string | null;
  scenario: string;
  score: string | null;
  inputApproved: boolean;
  snapshot: string | null;
  rule: string;
  rowCount: number;
  controlTotal: number | null;
  reportedTotal: number | null;
};
export function ManifestView({
  period,
  version,
}: {
  period: string;
  version: number;
}) {
  const [m, setM] = useState<Manifest | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setM(null);
    api<Manifest>("runs/1264/manifest?period=" + period)
      .then((r) => {
        if (active) setM(r);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, [period, version]);
  if (!m) return <p>{error || "Loading run evidence…"}</p>;
  return (
    <div className="manifest">
      <h3>Run manifest</h3>
      {Object.entries({
        "Period end": m.period,
        "Rule fixture": m.rule,
        "Rows processed": m.rowCount,
        "Control total": m.controlTotal,
        "Reported exposure": m.reportedTotal,
        Variance:
          m.controlTotal == null || m.reportedTotal == null
            ? null
            : m.reportedTotal - m.controlTotal,
        "Credit Risk score": m.score,
        "Input verified": m.inputApproved ? "Yes" : "Pending",
        "Return maker": m.maker,
        "Return checker": m.checker,
        "Submission receipt": m.receipt,
        "Workbook SHA-256": m.config,
        "Result SHA-256": m.hash,
      }).map(([k, v]) => (
        <div className="row" key={k}>
          <small>{k}</small>
          <span>{v ?? "Unavailable"}</span>
        </div>
      ))}
      {m.snapshot && (
        <details>
          <summary>Frozen synthetic source</summary>
          <pre>{m.snapshot}</pre>
        </details>
      )}
    </div>
  );
}
export function Dependencies({
  reports,
  open,
}: {
  reports: Report[];
  open: (r: Report) => void;
}) {
  return (
    <section className="panel">
      <h2>Report dependencies</h2>
      <p className="dependencyIntro">
        Select a return to inspect its cycle status and workbook evidence.
      </p>
      {[
        [1260, 1261],
        [1242, 1270],
        [1252, 1270],
      ].map(([a, b]) => (
        <div className="edge" key={a}>
          {[a, b].map((id, i) => {
            const r = reports.find((t) => t.id === id);
            return (
              <div key={id}>
                {i === 1 && <ArrowRight size={16} />}
                <button disabled={!r} onClick={() => r && open(r)}>
                  <GitBranch size={15} />
                  <span>
                    <strong>{r?.name ?? "RBS " + id}</strong>
                    <small>{r?.status ?? "Outside selected cycle"}</small>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      ))}
      <p>
        Past Due and All Claims also require approved Basel rules and
        departmental inputs. RBS Summary requires applicable capital and risk
        inputs.
      </p>
    </section>
  );
}
