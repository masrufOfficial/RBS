"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  House,
  FolderOpen,
  Maximize,
  Grid3X3,
  ClipboardCheck,
  Database,
  FileText,
  Filter,
  Flag,
  GitBranch,
  History,
  Layers3,
  ListChecks,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AgentPanel, useAgentPanel } from "./agent-panel";
import { Glyph, navigationGlyphs } from "./icons/fluent";
import Image from "next/image";
import portrait from "./profile-photo.jpg";
import { ReportCanvas } from "./report-canvas";
import { FileSidebar, FilePreview, FolderAgent, AgentSettings, FolderSessionProvider } from "./folder-explorer";
import { Library } from "./knowledge";
import { Dependencies, ManifestView, MappingGrid } from "./explorers";
import {
  api,
  Chat,
  Mapping,
  periodName,
  quarter,
  Report,
  tone,
  Workspace,
} from "./api";

const sections: [string, [string, LucideIcon][]][] = [
  [
    "Workspace",
    [
      ["Overview", House],
      ["Reporting cycles", CalendarDays],
      ["Regulatory returns", FolderOpen],
      ["Dependencies", GitBranch],
      ["Reporting calendar", CalendarDays],
    ],
  ],
  [
    "Data management",
    [
      ["Data mapping", GitBranch],
      ["Department inputs", Database],
    ],
  ],
  [
    "Operations",
    [
      ["Validation center", ShieldCheck],
      ["Approval center", ClipboardCheck],
      ["Export center", ArrowDownToLine],
      ["Job monitor", Activity],
    ],
  ],
  [
    "Intelligence",
    [
      ["Folder Explorer", FolderOpen],
      ["Agent workflows", Workflow],
      ["Knowledge base", BookOpen],
    ],
  ],
  ["Governance", [["Audit trail", History]]],
];
const roles = [
  "RBS Maker",
  "RBS Checker",
  "Credit Risk Maker",
  "Credit Risk Checker",
  "Compliance",
];
const descriptions: Record<string, string> = {
  "Folder Explorer": "Open a project folder to read, create, and edit files with a local model.",
  "Knowledge base":
    "Find supporting passages in the versioned project references.",
  Dependencies: "Trace the upstream returns required for this cycle.",
  "Job monitor": "Inspect recorded worker activity and queued executions.",
  "Agent workflows":
    "Run a local evidence check and inspect its recorded tool results.",
  "Reporting cycles": "Register a period and open its applicable returns.",
  Overview:
    "Monitor return readiness, reporting deadlines, and cycle activity.",
  "Regulatory returns": "Inspect return status and open a reporting workbench.",
  "Reporting calendar":
    "Provisional deadlines for the selected reporting cycle.",
  "Data mapping": "Explore field-level evidence from the source workbook.",
  "Department inputs":
    "Review outstanding departmental evidence and input approvals.",
  "Validation center": "Investigate blocking issues for this reporting period.",
  "Approval center": "Inspect returns awaiting independent review.",
  "Export center": "Retrieve sealed synthetic exports for this cycle.",
  "Audit trail": "Inspect recorded reporting events for the selected period.",
};
function ChatTurn({ c }: { c: Chat }) {
  return (
    <div className="chatitem">
      <b>{c.question}</b>
      <p>{c.answer}</p>
      <details className="execution">
        <summary>
          {c.steps.length} tool {c.steps.length === 1 ? "result" : "results"}
        </summary>
        {c.steps.map((s) => (
          <div key={s.name}>
            <strong>{s.name}</strong>
            <p>{s.evidence}</p>
          </div>
        ))}
      </details>
    </div>
  );
}
function Badge({ status }: { status: string }) {
  return (
    <span className={"badge " + tone(status)}>
      <i />
      {status}
    </span>
  );
}
const railTitles: Record<string, string> = {
  "Reporting cycles": "Cycles",
  "Regulatory returns": "Returns",
  "Reporting calendar": "Calendar",
  "Data mapping": "Mappings",
  "Department inputs": "Inputs",
  "Validation center": "Validation",
  "Approval center": "Approvals",
  "Export center": "Exports",
  "Job monitor": "Jobs",
  "Agent workflows": "Workflows",
  "Folder Explorer": "Explorer",
  "Knowledge base": "Library",
  "Audit trail": "Audit",
  Dependencies: "Links",
};
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialoghead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close dialog" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export default function Page() {
  const [period, setPeriod] = useState("2026-12-31"),
    [data, setData] = useState<Workspace | null>(null),
    [page, setPage] = useState("Overview"),
    [dueDay, setDueDay] = useState(""),
    [nav, showNav] = useState(false),
    [modal, setModal] = useState(""),
    [query, setQuery] = useState(""),
    [palette, setPalette] = useState(""),
    [filter, setFilter] = useState("All statuses"),
    [selected, setSelected] = useState<number | null>(null),
    [fields, setFields] = useState<Mapping[]>([]),
    [tab, setTab] = useState("Overview"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [input, setInput] = useState(""),
    [chat, setChat] = useState(""),
    [frequency, setFrequency] = useState("All"),
    [filtersOpen, setFiltersOpen] = useState(false),
    [rows, setRows] = useState<{ headers: string[]; rows: string[][] } | null>(
      null,
    );
  const agent = useAgentPanel();
  const [treeOpen,setTreeOpen]=useState(false);
  const [fileMode, setFileMode] = useState(false);
  const [reading, setReading] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(localStorage.getItem("rbs-theme") === "dark");
  }, []);
  const end = useRef<HTMLDivElement>(null),
    scrollReply = useRef(false),
    loadSeq = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++loadSeq.current;
    const result = await api<Workspace>("workspace?period=" + period);
    if (n === loadSeq.current) {
      setData(result);
      setError("");
    }
  }, [period]);
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        try {
          await refresh();
        } catch (e) {
          if (!(e instanceof Error) || !e.message.includes("401")) throw e;
          await api("demo/session", { role: "RBS Maker" });
          if (alive) await refresh();
        }
      } catch (e) {
        if (alive) setError(String(e));
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [refresh]);
  useEffect(() => {
    if (!data?.reports.some((r) => r.status === "Queued")) return;
    const t = setInterval(
      () => refresh().catch((e) => setError(String(e))),
      800,
    );
    return () => clearInterval(t);
  }, [data, refresh]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setModal("Search workspace");
        setPalette("");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    let alive = true;
    setFields([]);
    setRows(null);
    if (selected) {
      api<{ fields: Mapping[] }>("templates/" + selected)
        .then((d) => {
          if (alive) setFields(d.fields);
        })
        .catch((e) => setError(String(e)));
      if (selected === 1264)
        api<{ headers: string[]; rows: string[][] }>(
          "runs/1264/rows?period=" + period,
        )
          .then((d) => {
            if (alive) setRows(d);
          })
          .catch((e) => setError(String(e)));
    }
    return () => {
      alive = false;
    };
  }, [selected, period, data]);
  useEffect(() => {
    if (scrollReply.current && data?.chats.length) {
      end.current?.scrollIntoView({ block: "nearest" });
      scrollReply.current = false;
    }
  }, [data?.chats.length]);
  function goto(p: string, f = "All statuses") {
    if(p==="Folder Explorer"){setTreeOpen(true);setFileMode(true);if(!agent.compact) agent.show(true);}
    setPage(p);
    setDueDay("");
    if (agent.compact) agent.show(false);
    setFilter(f);
    setQuery("");
    setInput("");
    setSelected(null);
    setModal("");
    showNav(false);
  }
  function open(r: Report) {
    setSelected(r.id);
    setModal("");
    setTab(page === "Data mapping" ? "Field mapping" : "Overview");
    setInput("");
    setError("");
  }
  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  function ask(text: string) {
    if (!text.trim() || busy) return;
    scrollReply.current = true;
    setChat("");
    void act(() => api("ai/messages", { period, text, id: selected }));
  }
  const reports = data?.reports ?? [],
    r = reports.find((x) => x.id === selected);
  const blockedStates = ["Blocked", "Failed", "Validation failed"];
  const blocked = reports.filter((x) => blockedStates.includes(x.status)),
    review = reports.filter((x) => x.status === "In review");
  const list = reports.filter(
    (x) =>
      (frequency === "All" || x.frequency === frequency) &&
      (!dueDay || page !== "Reporting calendar" || x.day === Number(dueDay)) &&
      (page !== "Approval center" || x.status.includes("review")) &&
      (page !== "Validation center" || blockedStates.includes(x.status)) &&
      (page !== "Department inputs" || x.id === 1264) &&
      (page !== "Export center" ||
        ["Exported", "Archived"].includes(x.status)) &&
      (filter === "All statuses" ||
        x.status === filter ||
        (filter === "Blocked" && blockedStates.includes(x.status)) ||
        (filter === "Other states" &&
          ![
            "Approved",
            "Exported",
            "Archived",
            "In review",
            ...blockedStates,
          ].includes(x.status)) ||
        (filter === "Approved" &&
          ["Exported", "Archived"].includes(x.status))) &&
      (!query ||
        (x.name + " " + x.id).toLowerCase().includes(query.toLowerCase())),
  );
  const deadlines = Array.from(new Set(reports.map((x) => x.day)))
    .sort((a, b) => a - b)
    .map((day) => ({
      day,
      count: reports.filter((r) => r.day === day).length,
    }));
  const title = r ? r.name : page === "Overview" ? "Reporting overview" : page;
  const step = (action: string) =>
    act(async () => {
      await api("runs/1264/actions", {
        period,
        version: r!.version,
        action,
        value: input,
      });
      setInput("");
    });
  const actions: Record<string, [string, string, string][]> = {
    Blocked: [["input", "Submit score", "Credit Risk Maker"]],
    "Input review": [["verify", "Verify input", "Credit Risk Checker"]],
    "In preparation": [["run", "Run synthetic report", "RBS Maker"]],
    Failed: [["run", "Retry failed job", "RBS Maker"]],
    "Validation failed": [["run", "Retry synthetic report", "RBS Maker"]],
    Rejected: [["run", "Rerun report", "RBS Maker"]],
    "Ready for review": [["review", "Submit for review", "RBS Maker"]],
    "In review": [
      ["approve", "Approve revision", "RBS Checker"],
      ["reject", "Reject revision", "RBS Checker"],
    ],
    Approved: [["export", "Seal demo export", "Compliance"]],
    Exported: [["archive", "Record receipt and archive", "Compliance"]],
  };
  return (
    <FolderSessionProvider key={period + (data?.role ?? "")} period={period} reports={reports} role={data?.role ?? ""}>
    <div
      style={agent.style}
      className={
        "shell studio " +
        (reading ? "reading-mode " : "") +
        (agent.open ? "withAI " : "") +
        (dark ? "night" : "")
      }
    >
      <aside className={"sidebar " + (nav ? "mobileOpen" : "")}>
        <button
          className="launcher"
          aria-label="Workspace launcher"
          title="Workspace launcher"
          onClick={() => {
            setModal("Search workspace");
            setPalette("");
          }}
        >
          <Glyph name="grid_dots" />
        </button>
        <div className="workspaceid">
          <span className="square">
            <Layers3 size={17} />
          </span>
          <div>
            Supervision desk<small>Bank workspace</small>
          </div>
        </div>
        <nav>
          {sections.map(([label, items]) => (
            <div key={label}>
              <h3>{label}</h3>
              {items.map(([name]) => (
                <button
                  key={name}
                  aria-label={name}
                  title={name}
                  aria-current={page === name ? "page" : undefined}
                  className={page === name ? "active" : ""}
                  onClick={() => goto(name)}
                >
                  <Glyph name={navigationGlyphs[name]} />
                  <span className="navLong">{name}</span>
                  <span className="navShort" aria-hidden="true">
                    {railTitles[name] ?? name}
                  </span>
                  {name === "Validation center" && blocked.length > 0 && (
                    <b>{blocked.length}</b>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="rbs-rail-brand">
          <Glyph name="data_bar_vertical" />
          RBS
        </div>
      </aside>
      <header className="top">
        <button
          className="icon navToggle"
          aria-label="Toggle navigation"
          onClick={() => showNav(!nav)}
        >
          <Menu />
        </button>
        <div className="crumb">
          <Layers3 size={16} />
          RBS Workspace <ChevronRight size={13} />
          <strong>{page}</strong>
        </div>
        <div className="topTools">
          <button
            className="searchBtn"
            onClick={() => {
              setModal("Search workspace");
              setPalette("");
            }}
          >
            <Glyph name="search" size={16} />
            <span>Search workspace</span>
            <kbd>Ctrl K</kbd>
          </button>
          <span className="demo">
            <i />
            Demo mode
          </span>
          <button
            className="icon themeToggle"
            aria-label="Workspace settings"
            title="Workspace settings"
            onClick={() => setModal("Workspace settings")}
          >
            <Glyph name="settings" />
          </button>
          <button
            className="icon header-extra"
            aria-label="Reporting activity"
            title="Reporting activity"
            onClick={() => goto("Audit trail")}
          >
            <Glyph name="alert" />
          </button>
          <button
            className="icon header-extra"
            aria-label="Open exports"
            title="Export center"
            onClick={() => goto("Export center")}
          >
            <Glyph name="arrow_download" />
          </button>
          <button
            className="icon header-extra"
            aria-label="Open reference library"
            title="Reference library"
            onClick={() => goto("Knowledge base")}
          >
            <Glyph name="question_circle" />
          </button>
          <button
            className="profile-trigger"
            aria-label="Masruf Rahman profile"
            onClick={() => setModal("Profile")}
          >
            <Image src={portrait} alt="" width={32} height={32} />
            <span>Masruf Rahman</span>
            <ChevronsUpDown size={13} />
          </button>{" "}
        </div>
      </header>
      <div className="report-ribbon">
        <button onClick={() => setModal("Report file")}>
          File <ChevronDown size={12} />
        </button>
        <button onClick={() => setModal("Report view")}>
          View <ChevronDown size={12} />
        </button>
        <button aria-pressed={reading} onClick={() => setReading(!reading)}>
          {reading ? "Exit reading view" : "Reading view"}
        </button>
        <button aria-label="Toggle file explorer" title="Explorer" aria-expanded={treeOpen} onClick={()=>setTreeOpen(!treeOpen)}><FolderOpen size={16}/></button>
        <div className="ribbon-tools">
          <button
            className="icon"
            aria-label="Toggle copilot"
            aria-controls="agent-panel"
            aria-expanded={agent.open}
            onClick={() => agent.show(!agent.open)}
          >
            {agent.open ? <PanelRightClose /> : <PanelRightOpen />}
            <span className="agent-toggle-label">Copilot</span>
          </button>
          <button
            aria-label="Refresh report"
            title="Refresh report"
            onClick={() => refresh().catch((e) => setError(String(e)))}
          >
            <Glyph name="arrow_clockwise" />
          </button>
          <button
            aria-label="Print report"
            title="Print report"
            onClick={() => window.print()}
          >
            <Glyph name="print" />
          </button>
        </div>
      </div>
      {treeOpen && !reading && <FileSidebar close={()=>setTreeOpen(false)} openFile={()=>{goto("Folder Explorer");if(agent.compact)setTreeOpen(false);}}/>}
      <main className={treeOpen && !reading ? "beside-tree" : undefined}>
        <div className="heading">
          <div>
            <div className="eyebrow">
              <span className="line" />{" "}
              {r ? "Return workbench" : "Reporting workspace"}
            </div>
            <h1>{title}</h1>
          </div>
          <div className="report-selectors">
            {page === "Overview" && (
              <label className="head-select">
                Return frequency
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                >
                  <option>All</option>
                  <option>Monthly</option>
                  <option>Quarterly</option>
                </select>
              </label>
            )}
            <label className="head-select">
              Reporting period
              <select
                aria-label="Reporting period"
                value={period}
                onChange={(e) => {
                  setData(null);
                  setPeriod(e.target.value);
                  setSelected(null);
                }}
              >
                {(data?.periods ?? [period]).map((p) => (
                  <option key={p} value={p}>
                    {quarter(p)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {page !== "Overview" || r ? (
          <p className="subtitle">{r ? r.grain : descriptions[page]}</p>
        ) : null}
        {error && (
          <div role="alert" className="error">
            {error}{" "}
            <button onClick={() => refresh().catch((e) => setError(String(e)))}>
              Refresh
            </button>
          </div>
        )}
        {!data ? (
          <section className="panel empty" aria-live="polite">
            {error ? "Workspace unavailable" : "Loading reporting workspace…"}
          </section>
        ) : r ? (
          <section className="panel detail">
            <button className="textbtn" onClick={() => setSelected(null)}>
              ← Back to {page.toLowerCase()}
            </button>
            <div className="row">
              <span className="mono">
                RBS {r.id} · Revision {r.version}
              </span>
              <Badge status={r.status} />
            </div>
            <div className="tabs">
              {[
                "Overview",
                "Field mapping",
                ...(r.id === 1264 ? ["Processed rows", "Run evidence"] : []),
                "History",
              ].map((t) => (
                <button
                  key={t}
                  className={tab === t ? "sel" : ""}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Field mapping" ? (
              <div className="mapping">
                {fields.map((f) => (
                  <details key={f.row}>
                    <summary>
                      <small>{f.row}</small>
                      <strong>{r.kind === "COA" ? f.meaning : f.field}</strong>
                      <ChevronDown size={14} />
                    </summary>
                    <p>
                      {f.status} · {f.sheet}, row {f.row}
                    </p>
                    <p>
                      {f.source} {f.method} {f.note}
                    </p>
                  </details>
                ))}
              </div>
            ) : tab === "Run evidence" ? (
              <ManifestView period={period} version={r.version} />
            ) : tab === "History" ? (
              data.audit
                .filter((e) => e.id === r.id)
                .map((e, i) => (
                  <p key={i}>
                    {e.event} · {e.actor} · {new Date(e.time).toLocaleString()}
                  </p>
                ))
            ) : tab === "Processed rows" ? (
              rows?.rows.length ? (
                <div className="mapping">
                  {rows.headers.map((h, i) => (
                    <div className="row" key={h}>
                      <span>{h}</span>
                      <b>{rows.rows[0][i]}</b>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="empty">
                  Run the synthetic pilot to inspect results.
                </p>
              )
            ) : (
              <>
                <div className="facts">
                  {[
                    ["Reporting period", periodName(period)],
                    ["Frequency", r.frequency],
                    ["Assessed items", r.fields],
                    ["Upload layouts", r.files.length],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
                {r.reason && (
                  <p className="notice">
                    <Flag size={16} />
                    {r.reason}
                  </p>
                )}
                <h3>
                  {r.id === 1264 ? "Past Due pilot" : "Workbook evidence"}
                </h3>
                <p>
                  {r.id === 1264
                    ? "Local synthetic workflow with independent input and return review."
                    : "Source mappings are available for inspection. This return uses a seeded cycle status and has no executable handler."}
                </p>
                {r.id === 1264 && (
                  <>
                    {(actions[r.status] ?? []).map(([action, label, role]) => (
                      <div className="action" key={action}>
                        {role !== data.role ? (
                          <button onClick={() => setModal("Demo account")}>
                            Switch to {role}
                          </button>
                        ) : (
                          <>
                            {action === "run" && (
                              <select
                                aria-label="Synthetic scenario"
                                value={input || "Standard"}
                                onChange={(e) => setInput(e.target.value)}
                              >
                                {[
                                  "Standard",
                                  "Missing source key",
                                  "Unavailable source fixture",
                                  "Negative exposure",
                                  "Zero net exposure",
                                  "Reconciliation variance",
                                ].map((v) => (
                                  <option key={v}>{v}</option>
                                ))}
                              </select>
                            )}
                            {["input", "archive"].includes(action) && (
                              <input
                                aria-label={
                                  action === "input"
                                    ? "Synthetic credit score"
                                    : "Submission receipt"
                                }
                                placeholder={
                                  action === "input"
                                    ? "Synthetic score (0–100)"
                                    : "Demo receipt reference"
                                }
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                              />
                            )}
                            <button
                              className="primary"
                              disabled={busy}
                              onClick={() => step(action)}
                            >
                              {label}
                            </button>
                          </>
                        )}
                      </div>
                    ))}
                    {["Archived", "Exported"].includes(r.status) &&
                      data.role === "Compliance" && (
                        <a href={"/api/v1/exports/1264?period=" + period}>
                          Download synthetic CSV
                        </a>
                      )}
                    {r.hash && (
                      <p className="hash">Result SHA-256 · {r.hash}</p>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        ) : (
          <>
            {page === "Overview" && (
              <ReportCanvas
                reports={reports.filter(
                  (x) => frequency === "All" || x.frequency === frequency,
                )}
                open={open}
                go={goto}
                day={(n) => {
                  goto("Reporting calendar");
                  setDueDay(String(n));
                }}
                mapping={(r) => {
                  open(r);
                  setTab("Field mapping");
                }}
              />
            )}
            {page === "Reporting cycles" ? (
              <section className="panel">
                <h2>Reporting cycles</h2>
                {data.periods.map((p) => (
                  <button
                    key={p}
                    className="option"
                    onClick={() => {
                      setPeriod(p);
                      goto("Overview");
                    }}
                  >
                    <CalendarDays size={15} />
                    {periodName(p)}
                    <small>{p}</small>
                  </button>
                ))}
                <h3 className="cycleForm">Create a synthetic cycle</h3>
                {data.role === "RBS Maker" ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act(async () => {
                        await api("cycles", { period: input });
                        setInput("");
                      });
                    }}
                    className="action"
                  >
                    <input
                      required
                      aria-label="New period end"
                      type="date"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                    />
                    <button disabled={busy}>Create cycle</button>
                  </form>
                ) : (
                  <button
                    className="textbtn"
                    onClick={() => setModal("Demo account")}
                  >
                    Switch to RBS Maker
                  </button>
                )}
              </section>
            ) : page === "Folder Explorer" ? (
              <FilePreview />
            ) : page === "Knowledge base" ? (
              <Library />
            ) : page === "Data mapping" ? (
              <MappingGrid reports={reports} open={open} />
            ) : page === "Dependencies" ? (
              <Dependencies reports={reports} open={open} />
            ) : page === "Job monitor" ? (
              <section className="panel">
                <h2>Processing jobs</h2>
                {!data.audit.some(
                  (e) =>
                    e.actor === "Demo worker" || e.event.startsWith("run "),
                ) && (
                  <p className="empty">
                    No worker jobs recorded for this cycle. Run the Past Due
                    pilot to queue a job.
                  </p>
                )}
                {data.audit
                  .filter(
                    (e) =>
                      e.actor === "Demo worker" || e.event.startsWith("run "),
                  )
                  .map((e, i) => (
                    <div className="event" key={i}>
                      <Activity size={16} />
                      <span>
                        {e.event} · RBS {e.id}
                      </span>
                      <small>{new Date(e.time).toLocaleString()}</small>
                    </div>
                  ))}
              </section>
            ) : page === "Agent workflows" ? (
              <section className="panel">
                <h2>Readiness assessment</h2>
                <p>
                  Check the cycle register and collect its blocking issues in
                  one run.
                </p>
                <button
                  className="primary workflowBtn"
                  disabled={busy}
                  onClick={() => ask("Assess cycle readiness")}
                >
                  Run assessment <ArrowRight size={14} />
                </button>
                <h3>Execution history</h3>
                {data.chats.length === 0 && (
                  <p className="empty">
                    No workflows recorded for this identity and cycle.
                  </p>
                )}
                {data.chats
                  .slice()
                  .reverse()
                  .map((c, i) => (
                    <details className="execution" key={i}>
                      <summary>
                        {c.question} · {c.steps.length} tools
                      </summary>
                      {c.steps.map((step) => (
                        <div key={step.name}>
                          <strong>{step.name}</strong>
                          <p>{step.result}</p>
                          <small>{step.evidence}</small>
                        </div>
                      ))}
                    </details>
                  ))}
              </section>
            ) : page === "Audit trail" ? (
              <section className="panel">
                <h2>Reporting events</h2>
                {data.audit.map((e, i) => (
                  <div className="event" key={i}>
                    <Activity size={17} />
                    <div>
                      <strong>{e.event}</strong>
                      <p>
                        RBS {e.id} · {e.actor}
                      </p>
                    </div>
                    <small>{new Date(e.time).toLocaleDateString()}</small>
                  </div>
                ))}
              </section>
            ) : (
              <div hidden={page === "Overview"}>
                <section className="panel register">
                  <div className="paneltop">
                    <div>
                      <h2>
                        {page === "Overview"
                          ? "Return register"
                          : page === "Reporting calendar"
                            ? "Scheduled returns"
                            : page === "Regulatory returns"
                              ? "Return register"
                              : page}
                      </h2>
                      <p>
                        {page === "Overview"
                          ? "Reporting status for the selected cycle"
                          : periodName(period)}
                      </p>
                    </div>
                    {page === "Overview" ? (
                      <button
                        className="textbtn"
                        onClick={() => goto("Regulatory returns")}
                      >
                        View all <ArrowRight size={14} />
                      </button>
                    ) : (
                      <span className="count">{list.length}</span>
                    )}
                  </div>
                  {page !== "Overview" && (
                    <div className="filters">
                      {page === "Reporting calendar" && (
                        <select
                          aria-label="Due day"
                          value={dueDay}
                          onChange={(e) => setDueDay(e.target.value)}
                        >
                          <option value="">All deadlines</option>
                          {deadlines.map(({ day }) => (
                            <option key={day} value={day}>
                              Day {day}
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        value={query}
                        placeholder="Search by name or template ID"
                        aria-label="Filter returns"
                        onChange={(e) => setQuery(e.target.value)}
                      />
                      <select
                        aria-label="Filter by status"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      >
                        {[
                          "All statuses",
                          "Other states",
                          ...Array.from(new Set(reports.map((x) => x.status))),
                        ].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="tablewrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Regulatory return</th>
                          <th>Template</th>
                          <th>
                            {page === "Reporting calendar"
                              ? "Due date"
                              : "Frequency"}
                          </th>
                          <th>Status</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {(page === "Overview" ? list.slice(0, 6) : list).map(
                          (x) => (
                            <tr key={x.id}>
                              <td>
                                <button
                                  className="returnLink"
                                  onClick={() => open(x)}
                                >
                                  <FileText size={15} />
                                  {x.name}
                                </button>
                              </td>
                              <td className="mono">{x.id}</td>
                              <td>
                                {page === "Reporting calendar"
                                  ? new Date(
                                      +period.slice(0, 4),
                                      +period.slice(5, 7),
                                      x.day,
                                    ).toLocaleDateString("en-GB", {
                                      day: "numeric",
                                      month: "short",
                                    })
                                  : x.frequency}
                              </td>
                              <td>
                                <Badge status={x.status} />
                              </td>
                              <td>
                                <button
                                  className="icon"
                                  aria-label={"Open " + x.name}
                                  onClick={() => open(x)}
                                >
                                  <ChevronRight size={14} />
                                </button>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                  {list.length === 0 && (
                    <p className="empty">No matching returns in this cycle.</p>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>
      <div className="filters-rail">
        <button
          aria-label="Report filters"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <Filter size={15} /> Filters
        </button>
        {filtersOpen && (
          <div className="filter-pop">
            <b>Report filters</b>
            <label>
              Frequency
              <select
                value={frequency}
                onChange={(e) => {
                  setFrequency(e.target.value);
                  goto("Overview");
                }}
              >
                {["All", "Monthly", "Quarterly"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button
              onClick={() => {
                setFrequency("All");
                setFiltersOpen(false);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
      <footer className="report-tabs">
        {["Overview", "Regulatory returns", "Reporting calendar"].map((n) => (
          <button
            aria-current={page === n ? "page" : undefined}
            key={n}
            onClick={() => goto(n)}
          >
            {n === "Overview" ? "Reporting overview" : n}
          </button>
        ))}
        <button
          aria-label="Browse workspace pages"
          onClick={() => {
            setModal("Search workspace");
            setPalette("");
          }}
        >
          <Grid3X3 size={14} />
        </button>
      </footer>
      <AgentPanel panel={agent}>
        <div className="cophead">
          <span className="aiicon">
            <Sparkles size={18} />
          </span>
          <h2>Copilot</h2>
          <small>RBS</small>
          <button className="icon" aria-label="Agent settings" title="Agent settings" onClick={()=>setModal("Agent settings")}><Glyph name="settings" size={17}/></button>
          <button
            className="icon"
            aria-label="Close copilot"
            onClick={() => agent.show(false)}
          >
            <Glyph name="dismiss" size={16} />
          </button>
        </div>
        <div className="copilot-modes" role="group" aria-label="Copilot mode">
          <button aria-pressed={!fileMode} onClick={() => setFileMode(false)}>Report chat</button>
          <button aria-pressed={fileMode} disabled={!data} onClick={() => {setFileMode(true);if(!agent.compact)setTreeOpen(true);}}>File agent</button>
        </div>
        {fileMode && data ? <FolderAgent openExplorer={()=>goto("Folder Explorer")} /> : <>
        <div className="chatScroll">
          <div className="brief">
            <strong>Explore this report with Copilot</strong>
            <p>
              Ask about reporting deadlines, mapping gaps, or the status of a
              return.
            </p>
          </div>
          {!data?.chats.length && data && (
            <div className="cycle-note">
              <b>{quarter(period)} reporting cycle</b>
              <p>
                {reports.length} returns in scope. {blocked.length} have
                blocking issues and {review.length} are awaiting review.
              </p>
              <button
                className="textbtn"
                onClick={() => goto("Validation center")}
              >
                View blocking issues <ArrowRight size={12} />
              </button>
            </div>
          )}
          {data && data.chats.length > 1 && (
            <details className="chat-history">
              <summary>Earlier messages ({data.chats.length - 1})</summary>
              {data.chats.slice(0, -1).map((c, i) => (
                <ChatTurn key={i} c={c} />
              ))}
            </details>
          )}
          {data?.chats.slice(-1).map((c) => (
            <ChatTurn key={c.time} c={c} />
          ))}
          <div ref={end} />
        </div>
        <div className="agent-suggestions">
          {[
            "Summarize cycle readiness",
            "Which returns are blocked?",
            "Show upcoming deadlines",
          ].map((s, i) => {
            const I = [ListChecks, Workflow, CalendarDays][i];
            return (
              <button
                className="prompt"
                key={s}
                disabled={busy || !data}
                onClick={() => ask(s)}
              >
                <I size={15} />
                {s}
                <ArrowUpRight size={13} />
              </button>
            );
          })}
        </div>
        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            ask(chat);
          }}
        >
          <textarea
            aria-label="Ask RBS Copilot"
            maxLength={500}
            value={chat}
            placeholder="Ask about this cycle…"
            onChange={(e) => setChat(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(chat);
              }
            }}
          />
          <div>
            <span>
              <span className="liveDot" />
              Local tools
            </span>
            <button
              aria-label="Send question"
              disabled={busy || !chat.trim() || !data}
            >
              <Glyph name="send" size={17} />
            </button>
          </div>
        </form>
        </>}
      </AgentPanel>
      {modal && (
        <Dialog title={modal} close={() => setModal("")}>
          {modal === "Agent settings" ? (<div className="workspace-settings"><AgentSettings />              {!agent.compact && (
                <>
                  <label>
                    Show agent panel
                    <input
                      type="checkbox"
                      checked={agent.open}
                      onChange={(e) => {agent.show(e.target.checked);setModal("");}}
                    />
                  </label>
                  <label>
                    Agent width <span>{agent.width} px</span>
                    <input
                      type="range"
                      aria-label="Agent width"
                      min={260}
                      max={agent.limit}
                      value={agent.width}
                      onChange={(e) => agent.size(Number(e.target.value))}
                    />
                  </label>
                </>
              )}
</div>) : modal === "Workspace settings" ? (
            <div className="workspace-settings">
              <label>
                Appearance
                <select
                  value={dark ? "dark" : "light"}
                  onChange={(e) => {
                    setDark(e.target.value === "dark");
                    localStorage.setItem("rbs-theme", e.target.value);
                  }}
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
              <button className="option" onClick={() => setModal("Profile")}>
                Open profile <ChevronRight size={14} />
              </button>
            </div>
          ) : modal === "Profile" ? (
            <>
              <div className="profile-card">
                <Image
                  src={portrait}
                  alt="Masruf Rahman"
                  width={80}
                  height={80}
                />
                <div>
                  <h3>Masruf Rahman</h3>
                  <p>{data?.role} &middot; Local demo workspace</p>
                </div>
              </div>
              <button
                className="option"
                onClick={() => setModal("Demo account")}
              >
                Switch demo role <ChevronRight size={14} />
              </button>
              <button
                className="option"
                onClick={() => setModal("Workspace settings")}
              >
                Workspace settings <Glyph name="settings" size={16} />
              </button>
            </>
          ) : modal === "Report file" ? (
            <>
              <button className="option" onClick={() => goto("Export center")}>
                <ArrowDownToLine />
                Open export center
              </button>
              <button
                className="option"
                onClick={() => {
                  setModal("");
                  window.print();
                }}
              >
                <Glyph name="print" />
                Print report
              </button>
            </>
          ) : modal === "Report view" ? (
            <>
              <button
                className="option"
                onClick={() => {
                  agent.show(!agent.open);
                  setModal("");
                }}
              >
                <PanelRightOpen />
                {agent.open ? "Hide" : "Show"} agent panel
              </button>
              <button
                className="option"
                onClick={() => {
                  setModal("");
                  if (document.fullscreenElement)
                    void document.exitFullscreen();
                  else
                    void document.documentElement
                      .requestFullscreen()
                      .catch((e) => setError(String(e)));
                }}
              >
                <Maximize />
                Toggle full screen
              </button>
            </>
          ) : modal === "Demo account" ? (
            <>
              <p>Select a synthetic identity for this local workspace.</p>
              {roles.map((role) => (
                <button
                  className="option"
                  key={role}
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      await api("demo/session", { role });
                      setModal("");
                    })
                  }
                >
                  {role}
                  {role === data?.role && <Check size={16} />}
                </button>
              ))}
            </>
          ) : (
            <>
              <input
                autoFocus
                placeholder="Search pages and returns…"
                value={palette}
                onChange={(e) => setPalette(e.target.value)}
                aria-label="Search pages and returns"
              />
              {sections
                .flatMap((s) => s[1])
                .filter(([n]) =>
                  n.toLowerCase().includes(palette.toLowerCase()),
                )
                .map(([n, I]) => (
                  <button className="option" key={n} onClick={() => goto(n)}>
                    <I size={16} />
                    {n}
                  </button>
                ))}
              {reports
                .filter((x) =>
                  (x.name + x.id).toLowerCase().includes(palette.toLowerCase()),
                )
                .map((x) => (
                  <button className="option" key={x.id} onClick={() => open(x)}>
                    {x.name}
                    <small>{x.id}</small>
                  </button>
                ))}
            </>
          )}
        </Dialog>
      )}
    </div>
    </FolderSessionProvider>
  );
}
