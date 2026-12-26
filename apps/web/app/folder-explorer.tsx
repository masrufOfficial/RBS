"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Folder,
  FileText,
  FolderOpen,
  Send,
  Square,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  X,
  FileCode,
  FileSpreadsheet,
} from "lucide-react";
import type { Report } from "./api";
import { entries, operate, type Entry, type Step } from "./folder-tools";
import "./folder-explorer.css";

type PickerWindow = Window & {
  showDirectoryPicker?: (options: {
    mode: string;
  }) => Promise<FileSystemDirectoryHandle>;
};
const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
function useFolderSession({
  period,
  reports,
  role,
}: {
  period: string;
  reports: Report[];
  role: string;
}) {
  const [root, setRoot] = useState<FileSystemDirectoryHandle | null>(null);
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((n) => n + 1);
  const [preview, setPreview] = useState<{
    path: string;
    content: string;
  } | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState("");
  const [mode, setMode] = useState("Folder agent");
  const [task, setTask] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const previousTurn = useRef("");
  const run = useRef<AbortController | null>(null);
  const append = (line: string) => setLog((previous) => [...previous, line]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/folder-agent", { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setModels(data.models);
        setModel(
          data.models.includes("qwen3:8b")
            ? "qwen3:8b"
            : (data.models[0] ?? ""),
        );
        if (!data.models.length)
          setError("Install an Ollama chat model to run the agent.");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(message(e));
      });
    return () => {
      controller.abort();
      run.current?.abort();
    };
  }, []);
  async function connect(demo: boolean) {
    setError("");
    try {
      const picker = (window as PickerWindow).showDirectoryPicker;
      if (!demo && !picker)
        throw new Error(
          "Use desktop Chrome or Edge to open a disk folder, or use the demo folder.",
        );
      const dir = demo
        ? await (
            await navigator.storage.getDirectory()
          ).getDirectoryHandle("RBS demo", { create: true })
        : await picker!.call(window, { mode: "readwrite" });
      setPreview(null);
      refresh();
      setRoot(dir);
      setLog([]);
      previousTurn.current = "";
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError(message(e));
    }
  }
  async function inspect(next: string) {
    if (!root) return false;
    try {
      setPreview({
        path: next,
        content: await operate(
          root,
          { action: "read", path: next, content: "" },
          new Map(),
          role,
        ),
      });
      setError("");
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    }
  }
  async function execute() {
    if (!root || !model || !task.trim() || run.current) return;
    const controller = new AbortController();
    run.current = controller;
    setBusy(true);
    setError("");
    setLog([]);
    setPreview(null);
    const seen = new Map<string, string>();
    const history: string[] = [];
    const written = new Set<string>();
    const actor = role + " / " + model;
    try {
      const context = JSON.stringify({
        folder: root.name,
        previousTurn: previousTurn.current,
        rootEntries: (await entries(root, "")).slice(0, 160),
        ...(mode === "RBS generator"
          ? {
              period,
              returns: reports.map(
                ({ id, name, status, reason, fields, available }) => ({
                  id,
                  name,
                  status,
                  reason,
                  fields,
                  available,
                }),
              ),
            }
          : {}),
      });
      for (let i = 0; i < 16; i++) {
        const res = await fetch("/api/folder-agent", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            mode,
            task,
            context,
            history: JSON.stringify(
              history.slice(-8).map((h) => JSON.parse(h)),
            ),
          }),
        });
        const step = (await res.json()) as Step & { error?: string };
        if (!res.ok)
          throw new Error(step.error || "Local model request failed.");
        controller.signal.throwIfAborted();
        if (step.action === "finish") {
          append(step.content);
          previousTurn.current = JSON.stringify({
            task,
            answer: step.content,
            operations: history.map((h) => {
              const { action, path } = JSON.parse(h);
              return { action, path };
            }),
          }).slice(0, 3500);
          return;
        }
        let result: string;
        try {
          if (step.action === "write" && written.has(step.path))
            throw new Error(
              "Already written in this run. Continue with another file or finish.",
            );
          result = await operate(root, step, seen, actor);
          if (step.action === "read" && result.length > 12000) {
            seen.delete(step.path);
            throw new Error(
              "The file exceeds the 12,000-character model read limit. Open it in the preview or choose a smaller file.",
            );
          }
          if (step.action === "write") written.add(step.path);
          append(step.action + "  " + (step.path || "/") + "  ·  OK");
          if (step.action === "write" || step.action === "mkdir") refresh();
        } catch (e) {
          result = "Tool error: " + message(e);
          append(result + " (" + step.path + ")");
        }
        const event = JSON.stringify({
          action: step.action,
          path: step.path,
          content: step.action === "write" ? step.content.slice(0, 1800) : "",
          result: step.action === "read" ? result : result.slice(0, 4000),
        });
        if (history.at(-1) === event)
          throw new Error(
            "The model repeated a completed step. Review the activity and refine the task.",
          );
        history.push(event);
      }
      throw new Error(
        "The 16-step limit was reached. Review the files before continuing.",
      );
    } catch (e) {
      if (controller.signal.aborted) append("Stopped.");
      else setError(message(e));
    } finally {
      run.current = null;
      setBusy(false);
    }
  }
  return {
    root,
    revision,
    refresh,
    preview,
    models,
    model,
    setModel,
    mode,
    setMode,
    task,
    setTask,
    log,
    error,
    busy,
    period,
    execute,
    connect,
    inspect,
    setError,
    stop: () => run.current?.abort(),
  };
}

const FolderSession = createContext<ReturnType<typeof useFolderSession> | null>(
  null,
);

export function FolderSessionProvider({
  period,
  reports,
  role,
  children,
}: {
  period: string;
  reports: Report[];
  role: string;
  children: ReactNode;
}) {
  const session = useFolderSession({ period, reports, role });
  return (
    <FolderSession.Provider value={session}>{children}</FolderSession.Provider>
  );
}

function useSession() {
  const session = useContext(FolderSession);
  if (!session) throw new Error("Folder session unavailable.");
  return session;
}

export function AgentSettings() {
  const {
    mode,
    setMode,
    model,
    setModel,
    models,
    period,
    busy,
    root,
    connect,
    error,
  } = useSession();
  return (
    <>
      <div className="folder-actions">
        <label>
          Agent
          <select
            aria-label="Agent"
            value={mode}
            disabled={busy}
            onChange={(e) => {
              const next = e.target.value;
              setMode(next);
              const preferred =
                next === "RBS generator" ? "rbs-generator:latest" : "qwen3:8b";
              if (models.includes(preferred)) setModel(preferred);
            }}
          >
            <option>Folder agent</option>
            <option>RBS generator</option>
          </select>
        </label>
        <label>
          Model
          <select
            aria-label="Model"
            value={model}
            disabled={busy}
            onChange={(e) => setModel(e.target.value)}
          >
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      </div>
      {mode === "RBS generator" && (
        <p>Drafts use the visible return records for {period}.</p>
      )}

      <p>Working folder: {root?.name ?? "None selected"}</p>
      <div className="folder-actions">
        <button disabled={busy} onClick={() => connect(false)}>
          Open folder
        </button>
        <button disabled={busy} onClick={() => connect(true)}>
          Use demo folder
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

function DirectoryRows({
  root,
  path,
  openFile,
}: {
  root: FileSystemDirectoryHandle;
  path: string;
  openFile: () => void;
}) {
  const { revision, inspect, preview } = useSession();
  const [items, setItems] = useState<Entry[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    entries(root, path)
      .then((result) => {
        if (active) {
          setItems(result);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [root, path, revision]);
  return (
    <ul className="directory-rows">
      {error && <li role="alert">{error}</li>}
      {items.map((item) => {
        const full = path ? path + "/" + item.name : item.name;
        const directory = item.kind === "directory",
          open = expanded.includes(item.name);
        const ext = item.name.split(".").pop()?.toLowerCase();
        const Icon = directory
          ? open
            ? FolderOpen
            : Folder
          : ext === "csv"
            ? FileSpreadsheet
            : ["ts", "tsx", "js", "json", "py", "cs"].includes(ext ?? "")
              ? FileCode
              : FileText;
        return (
          <li key={item.name}>
            <button
              className="tree-row"
              aria-expanded={directory ? open : undefined}
              aria-current={
                !directory && preview?.path === full ? "page" : undefined
              }
              title={full}
              onClick={async () => {
                if (directory)
                  setExpanded((prev) =>
                    prev.includes(item.name)
                      ? prev.filter((n) => n !== item.name)
                      : [...prev, item.name],
                  );
                else if (await inspect(full)) openFile();
              }}
            >
              {directory ? (
                open ? (
                  <ChevronDown />
                ) : (
                  <ChevronRight />
                )
              ) : (
                <span className="tree-spacer" />
              )}
              <Icon
                className={
                  directory ? "folder-symbol" : "file-symbol ext-" + ext
                }
              />
              <span>{item.name}</span>
            </button>
            {directory && open && (
              <DirectoryRows root={root} path={full} openFile={openFile} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
export function FileSidebar({
  openFile,
  close,
}: {
  openFile: () => void;
  close: () => void;
}) {
  const { root, connect, refresh, busy, error } = useSession();
  const [menu, setMenu] = useState(false),
    [expanded, setExpanded] = useState(true);
  const [treeKey, setTreeKey] = useState(0);
  useEffect(() => {
    setExpanded(true);
    setTreeKey((k) => k + 1);
  }, [root]);
  return (
    <aside className="file-sidebar" aria-label="File explorer">
      <header>
        <strong>Explorer</strong>
        <button
          title="Folder actions"
          aria-label="Folder actions"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          <MoreHorizontal />
        </button>
        <button
          title="Hide explorer"
          aria-label="Hide explorer"
          onClick={close}
        >
          <X />
        </button>
      </header>
      {(!root || menu) && (
        <div className="tree-menu">
          <button
            disabled={busy}
            onClick={() => {
              setMenu(false);
              void connect(false);
            }}
          >
            Open folder
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setMenu(false);
              void connect(true);
            }}
          >
            Use demo folder
          </button>
          {root && (
            <button
              onClick={() => {
                refresh();
                setMenu(false);
              }}
            >
              Refresh files
            </button>
          )}
        </div>
      )}
      {root && (
        <>
          <button
            className="tree-root"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronDown /> : <ChevronRight />}
            {root.name}
          </button>
          {expanded && (
            <DirectoryRows
              key={treeKey}
              root={root}
              path=""
              openFile={openFile}
            />
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </aside>
  );
}
export function FilePreview() {
  const { preview } = useSession();
  return (
    <article className="file-preview">
      {preview ? (
        <>
          <h2>{preview.path}</h2>
          <pre>{preview.content}</pre>
        </>
      ) : (
        <p>Select a file in Explorer to preview its contents.</p>
      )}
    </article>
  );
}
export function FolderAgent({ openExplorer }: { openExplorer: () => void }) {
  const { root, model, task, setTask, log, error, busy, execute, stop } =
    useSession();
  const activity = (
    <div aria-live="polite">
      {busy && <p>Working in {root?.name}…</p>}
      {log.map((line, i) => (
        <pre key={i}>{line}</pre>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
  const ready = !!root && !!model && !!task.trim() && !busy;
  return (
    <>
      <div className="chatScroll copilot-files">
        {!root && (
          <button className="option" onClick={openExplorer}>
            <FolderOpen size={16} /> Choose a folder in Explorer
          </button>
        )}
        {activity}
      </div>
      <form
        className="compose"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) void execute();
        }}
      >
        <textarea
          aria-label="Agent task"
          placeholder="Ask Copilot to work in your folder"
          maxLength={4000}
          value={task}
          disabled={busy}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              if (ready) void execute();
            }
          }}
        />
        <div>
          <span>
            {busy ? "Working in " : ""}
            {root?.name ?? "Select a folder"}
          </span>
          {busy ? (
            <button type="button" aria-label="Stop agent" onClick={stop}>
              <Square size={15} />
            </button>
          ) : (
            <button aria-label="Run agent" disabled={!ready}>
              <Send size={16} />
            </button>
          )}
        </div>
      </form>
    </>
  );
}
