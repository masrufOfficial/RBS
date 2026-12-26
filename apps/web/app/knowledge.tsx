"use client";
import { useState, useEffect } from "react";
import { BookOpen, FileText, Search } from "lucide-react";
import { api } from "./api";
type Document = {
  document: string;
  version: string;
  approval: string;
  passages: number;
};
type Passage = Document & { locator: string; text: string };
export function Library() {
  const [docs, setDocs] = useState<Document[]>([]),
    [search, setSearch] = useState(""),
    [source, setSource] = useState(""),
    [hits, setHits] = useState<Passage[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    api<Document[]>("ai/knowledge/documents")
      .then(setDocs)
      .catch((e) => setError(String(e)));
  }, []);
  useEffect(() => {
    let active = true;
    setHits([]);
    setError("");
    setLoading(!!search.trim());
    const t = setTimeout(async () => {
      if (!search.trim()) return;
      try {
        const qs = new URLSearchParams({ q: search });
        if (source) qs.set("document", source);
        const data = await api<Passage[]>("ai/knowledge/search?" + qs);
        if (active) setHits(data);
      } catch (e) {
        if (active) setError(String(e));
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [source, search]);
  return (
    <section className="panel">
      <h2>Reference library</h2>
      <p className="dependencyIntro">
        Search the supplied review documents by topic, return, or source field.
        Regulatory sign-off is pending.
      </p>
      <div className="mappingFilters">
        <label>
          <Search size={14} />
          <input
            aria-label="Search reference library"
            placeholder="Search reference documents"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select
          value={source}
          aria-label="Reference document"
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="">All documents</option>
          {docs.map((d) => (
            <option key={d.document}>{d.document}</option>
          ))}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      {!search.trim() ? (
        docs.map((d) => (
          <div className="event" key={d.document}>
            <FileText size={16} />
            <div>
              <strong>{d.document}</strong>
              <p>
                {d.approval} · {d.passages} indexed passages
              </p>
            </div>
          </div>
        ))
      ) : loading ? (
        <p>Searching…</p>
      ) : hits.length === 0 ? (
        <p className="empty">No matching source passages.</p>
      ) : (
        hits.map((p) => (
          <details className="execution" key={p.document + p.locator}>
            <summary>
              <BookOpen size={12} /> {p.document} · {p.locator}
            </summary>
            <p>{p.text}</p>
            <small>
              Version {p.version.slice(0, 12)} · {p.approval}
            </small>
          </details>
        ))
      )}
    </section>
  );
}
