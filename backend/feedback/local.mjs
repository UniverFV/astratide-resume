import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

import api from "./worker.mjs";
export function localEnv(secret) {
  const db = new DatabaseSync(":memory:");
  const sql = readFileSync(new URL("./0001.sql", import.meta.url), "utf8");
  db.exec(sql);
  db.exec(sql);
  db.exec(readFileSync(new URL("./0002.sql", import.meta.url), "utf8"));
  return {
    ADMIN_HASH: secret,
    ENABLED: "yes",
    APP_ORIGIN: "http://127.0.0.1:5173",
    DB: {
      prepare(sql) {
        let args = [];
        const s = db.prepare(sql);
        return {
          bind(...a) {
            args = a;
            return this;
          },
          first() {
            return s.get(...args) ?? null;
          },
          run() {
            return { meta: s.run(...args) };
          },
          all() {
            return { results: s.all(...args) };
          },
        };
      },
    },
  };
}
export function serve(env, port) {
  return createServer(async (req, res) => {
    try {
      if (req.headers.host !== "127.0.0.1:" + req.socket.localPort) {
        res.writeHead(403).end();
        return;
      }
      const request = new Request("http://" + req.headers.host + req.url, {
        method: req.method,
        headers: req.headers,
        body: ["POST", "PATCH"].includes(req.method) ? req : undefined,
        duplex: "half",
      });
      const r = await api.fetch(request, env);
      res
        .writeHead(r.status, Object.fromEntries(r.headers))
        .end(Buffer.from(await r.arrayBuffer()));
    } catch {
      res.writeHead(400).end();
    }
  }).listen(port, "127.0.0.1");
}
if (import.meta.main) serve(localEnv(process.env.ADMIN_HASH), 8789);
