const scope = self.registration.scope,
  prefix = "astratide:" + scope + ":",
  name = prefix + config.version;
const url = (f) => new URL(f, scope).href;
async function get(f) {
  const c = await caches.open(name),
    key = url(f),
    cached = await c.match(key);
  if (cached) return cached;
  const res = await fetch(key, {
    credentials: "omit",
    cache: "no-cache",
    redirect: "error",
  });
  if (
    !res.ok ||
    res.status !== 200 ||
    (!f.endsWith(".html") &&
      res.headers.get("content-type")?.includes("text/html"))
  )
    throw Error("resource");
  await c.put(key, res.clone());
  return res;
}
self.oninstall = (e) => e.waitUntil(Promise.all(config.core.map(get)));
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== name) await caches.delete(k);
      await clients.claim();
    })(),
  );
self.onfetch = (e) => {
  if (
    e.request.method !== "GET" ||
    !e.request.url.startsWith(scope) ||
    e.request.headers.has("range")
  )
    return;
  const f = e.request.url.slice(scope.length) || "index.html";
  if (config.files.includes(f))
    e.respondWith(get(f).catch(() => fetch(e.request)));
};
self.onmessage = (e) =>
  e.waitUntil(
    (async () => {
      const port = e.ports[0];
      if (!port || !e.source.url.startsWith(scope)) return;
      try {
        if (e.data === "clear") await caches.delete(name);
        if (e.data === "prepare")
          for (let i = 0; i < config.files.length; i += 4)
            await Promise.all(config.files.slice(i, i + 4).map(get));
        const keys = new Set(
          (await (await caches.open(name)).keys()).map((k) => k.url),
        );
        const ok = (files) =>
          files.length > 0 && files.every((f) => keys.has(url(f)));
        const groups = {
          首页: config.core,
          编辑器: config.files.filter((x) =>
            /assets\/(Studio|Sheet|Sections|Crop)/.test(x),
          ),
          模板: config.files.filter((x) => x.startsWith("previews/")),
          Word: config.files.filter((x) =>
            /assets\/(Review|word|limits)/i.test(x),
          ),
          PDF: config.files.filter((x) =>
            /^(pdf-assets|assets\/(Review|pdf))/i.test(x),
          ),
          全部资源: config.files,
        };
        port.postMessage(
          config.version +
            " · " +
            Object.entries(groups)
              .map(([k, v]) => k + (ok(v) ? "已缓存" : "未齐"))
              .join(" · "),
        );
      } catch {
        port.postMessage("缓存操作失败，请检查网络和存储空间后重试。");
      }
    })(),
  );
