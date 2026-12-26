export type Report = {
  id: number;
  name: string;
  frequency: string;
  day: number;
  kind: string;
  grain: string;
  sheet: string;
  files: string[];
  status: string;
  reason: string;
  version: number;
  hash: string | null;
  receipt: string | null;
  fields: number;
  available: number;
};
export type Chat = {
  question: string;
  answer: string;
  tool: string;
  steps: { name: string; evidence: string; result: string }[];
  time: string;
};
export type Workspace = {
  role: string;
  periods: string[];
  reports: Report[];
  audit: { time: string; id: number; actor: string; event: string }[];
  chats: Chat[];
};
export type Mapping = {
  ordinal: number;
  field: string;
  group: string | number;
  meaning: string;
  source: string | null;
  method: string | null;
  status: string;
  note: string | null;
  row: number;
  sheet: string;
};
export async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/v1/" + url, {
    method: body ? "POST" : "GET",
    headers: body
      ? { "Content-Type": "application/json", "X-Rbs-Workspace": "demo" }
      : {},
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Request failed (" + res.status + ").");
  }
  return res.json();
}
export const periodName = (p: string) =>
  new Date(p + "T12:00:00").toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
export const quarter = (p: string) =>
  Number(p.slice(5, 7)) % 3 === 0
    ? "Q" + Math.ceil(Number(p.slice(5, 7)) / 3) + " " + p.slice(0, 4)
    : new Date(p + "T12:00:00").toLocaleDateString("en-GB", {
        month: "short",
        year: "numeric",
      });
export const tone = (s: string) =>
  s === "Approved" || s === "Archived" || s === "Exported"
    ? "green"
    : ["Blocked", "Rejected", "Failed", "Validation failed"].includes(s)
      ? "orange"
      : s.toLowerCase().includes("review")
        ? "purple"
        : "blue";
