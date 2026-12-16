import { imageSize } from "./imageSize";
import { clean } from "./safety";
import Dexie, { type Table } from "dexie";
import { migrate, uid, type Project } from "./core/model.ts";
import { type Personal } from "./core/library";
class Local extends Dexie {
  designs!: Table<Personal, string>;
  files!: Table<Project, string>;
  previous!: Table<Project, string>;
  constructor() {
    super("jianye-v2");
    this.version(2).stores({ designs: "id,updated" });
    this.version(1).stores({
      files: "doc.id, doc.updated",
      previous: "doc.id",
    });
  }
}
export const db = new Local();
async function replay() {
  try {
    const key = "astratide-pending",
      raw = sessionStorage.getItem(key);
    if (!raw) return;
    const data = JSON.parse(raw),
      p = migrate(data.p);
    const old = await db.files.get(p.doc.id);
    if (old && old.rev === data.saved && p.rev > old.rev)
      await commit(p, old.rev);
    else if (
      old &&
      p.rev > data.saved &&
      old.rev !== data.saved &&
      JSON.stringify(migrate(old)) !== JSON.stringify(p)
    ) {
      // A different tab can commit a different edit with the same revision.
      await insert(p, true);
    }
    sessionStorage.removeItem(key);
  } catch {
    /* Keep the original database available. */
  }
}
const ready = replay();
export const all = async () => {
  await ready;
  return db.files.toArray();
};
export const previous = async (id: string) =>
  migrate(await db.previous.get(id));
export async function insert(p: Project, copy = false) {
  const q = migrate(p);
  q.doc.id = uid();
  q.doc.created = q.doc.updated = Date.now();
  q.rev = 0;
  if (copy) q.doc.name += " · 副本";
  await db.transaction("rw", db.files, async () => {
    await db.files.add(q);
    const actual = await db.files.get(q.doc.id);
    if (!actual || JSON.stringify(actual) !== JSON.stringify(q))
      throw Error("创建校验失败，请检查本地存储");
  });
  return q;
}
export async function erase(id: string, rev: number) {
  await db.transaction("rw", db.files, db.previous, async () => {
    if ((await db.files.get(id))?.rev !== rev) throw Error("版本冲突，请刷新");
    await db.files.delete(id);
    await db.previous.delete(id);
  });
}
export function commit(p: Project, expected: number) {
  return db.transaction("rw", db.files, db.previous, async () => {
    const old = await db.files.get(p.doc.id);
    if (!old || old.rev !== expected)
      throw Error("另一窗口已修改或删除，请备份后刷新");
    await db.previous.put(migrate(old));
    await db.files.put(migrate(p));
  });
}
async function checksum(data: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function backup(p: unknown) {
  const value = { format: "jianye-backup", sha256: await checksum(p), data: p };
  const a = document.createElement("a");
  a.download = "astratide-resume-" + Date.now() + ".backup.json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(value)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export async function portrait(file: Blob) {
  if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 3000000)
    throw Error("请选择 3 MB 以内的 PNG 或 JPEG");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (
    file.type === "image/png"
      ? ![137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => n === bytes[i])
      : bytes[0] !== 255 || bytes[1] !== 216
  )
    throw Error("图片格式错误");
  imageSize(bytes, 16000000);
  const image = await createImageBitmap(file);
  try {
    if (image.width * image.height > 16000000)
      throw Error("请使用 1600 万像素以内的图片");
    const c = document.createElement("canvas"),
      k = Math.min(1, 800 / Math.max(image.width, image.height));
    c.width = Math.max(1, image.width * k);
    c.height = Math.max(1, image.height * k);
    c.getContext("2d")!.drawImage(image, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  } finally {
    image.close();
  }
}
export async function restore(file: File) {
  if (file.size > 16 * 1024 * 1024) throw Error("备份超出 16 MiB");
  const raw = JSON.parse(await file.text());
  const wrapped = raw?.format === "jianye-backup";
  if (wrapped && (await checksum(raw.data)) !== raw.sha256)
    throw Error("备份内容有损坏");
  const p = migrate(wrapped ? raw.data : raw);
  for (const a of p.doc.sections)
    for (const b of a.items)
      for (const f of b.fields) if (f.role === "rich") f.value = clean(f.value);
  for (const [key, data] of Object.entries(p.assets)) {
    const bytes = Uint8Array.from(atob(data.split(",")[1]), (x) =>
      x.charCodeAt(0),
    );
    p.assets[key] = await portrait(
      new Blob([bytes], { type: data.slice(5, data.indexOf(";")) }),
    );
  }
  return insert(p);
}

import { personal } from "./core/library";
export async function restoreDesign(f: File) {
  if (f.size > 1048576) throw Error();
  const x = JSON.parse(await f.text());
  if (x.format !== "jianye-backup" || (await checksum(x.data)) !== x.sha256)
    throw Error();
  return personal.parse(x.data);
}

export async function recent(limit: number) {
  await ready;
  return db.transaction("r", db.files, async () => {
    const total = await db.files.count();
    const sorted = db.files.orderBy("doc.updated");
    const rows =
      (await sorted.count()) === total
        ? await sorted.reverse().limit(limit).toArray()
        : await db.files.toArray();
    return { total, rows };
  });
}
