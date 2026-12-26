type Directory = FileSystemDirectoryHandle & {
  values(): AsyncIterable<FileSystemHandle>;
};
export type Entry = { name: string; kind: FileSystemHandleKind };
export type Step = {
  action: "list" | "read" | "mkdir" | "write" | "finish";
  path: string;
  content: string;
};
export function parts(path: string): string[] {
  if (!path) return [];
  const items = path.split("/");
  if (
    items.length > 20 ||
    items.some(
      (n) =>
        !n ||
        n.length > 160 ||
        n.startsWith(".") ||
        /[<>:"\\|?*\x00-\x1f]/.test(n) ||
        /[. ]$/.test(n) ||
        /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(n),
    )
  )
    throw new Error("Use a visible, relative file or folder name.");
  return items;
}
async function directory(root: FileSystemDirectoryHandle, names: string[]) {
  for (const name of names) root = await root.getDirectoryHandle(name);
  return root;
}
export async function entries(root: FileSystemDirectoryHandle, path: string) {
  const dir = (await directory(root, parts(path))) as Directory;
  const result: Entry[] = [];
  for await (const item of dir.values()) {
    if (!item.name.startsWith("."))
      result.push({ name: item.name, kind: item.kind });
  }
  return result.sort(
    (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name),
  );
}
async function current(dir: FileSystemDirectoryHandle, name: string) {
  let handle: FileSystemFileHandle;
  try {
    handle = await dir.getFileHandle(name);
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError")
      return null;
    throw error;
  }
  const file = await handle.getFile();
  if (file.size > 48000)
    throw new Error("Choose a text file smaller than 48 KB.");
  const content = new TextDecoder("utf-8", { fatal: true }).decode(
    await file.arrayBuffer(),
  );
  if (content.includes("\0"))
    throw new Error("Only UTF-8 text files can be edited.");
  return content;
}
// Journal the expected version, revision and actor together before projecting the change to disk.
async function evidence(record: object) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("rbs-folder-revisions", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("changes", { keyPath: "id" });
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("changes", "readwrite");
      tx.objectStore("changes").put(record);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function operate(
  root: FileSystemDirectoryHandle,
  step: Step,
  seen: Map<string, string>,
  actor: string,
) {
  if (step.action === "list")
    return JSON.stringify((await entries(root, step.path)).slice(0, 250));
  const names = parts(step.path);
  const name = names.pop();
  if (!name) throw new Error("A file or folder name is required.");
  const dir = await directory(root, names);
  if (step.action === "read") {
    const value = await current(dir, name);
    if (value === null) throw new Error("File does not exist.");
    seen.set(step.path, value);
    return value;
  }
  return navigator.locks.request("rbs-folder-edits", async () => {
    const folder = step.action === "mkdir";
    if (
      folder &&
      (await entries(root, names.join("/"))).some(
        (e) => e.name === name && e.kind === "directory",
      )
    )
      return "Directory already exists.";
    const before = await current(dir, name);
    if (before !== null && (folder || seen.get(step.path) !== before))
      throw new Error("Read the current file before replacing it.");
    if (before === null && seen.has(step.path))
      throw new Error("The file was removed externally. Start a new task.");
    if (!folder && new Blob([step.content]).size > 48000)
      throw new Error("Generated text exceeds 48 KB.");
    const change = {
      id: crypto.randomUUID(),
      time: new Date().toISOString(),
      actor,
      root,
      path: step.path,
      operation: step.action,
      before,
      after: folder ? null : step.content,
    };
    await evidence({ ...change, status: "pending" });
    if (folder) await dir.getDirectoryHandle(name, { create: true });
    else {
      const handle = await dir.getFileHandle(name, { create: true });
      const stream = await handle.createWritable();
      try {
        if ((await current(dir, name)) !== (before ?? ""))
          throw new Error("The file changed during this edit.");
        await stream.write(step.content);
        await stream.close();
      } catch (error) {
        await stream.abort().catch(() => {});
        throw error;
      }
      seen.set(step.path, step.content);
    }
    await evidence({ ...change, status: "applied" });
    return folder ? "Directory created." : "File written.";
  });
}
