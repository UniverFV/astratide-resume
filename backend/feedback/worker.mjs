import { dashboard } from "./dashboard.mjs";
const statuses = [
  "待处理",
  "处理中",
  "已解决",
  "重复问题",
  "无法复现",
  "暂不处理",
];
const digest = async (x) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
const purge = (env) =>
  env.DB.prepare("DELETE FROM feedback WHERE created < ?")
    .bind(Math.floor(Date.now() / 1000) - 180 * 86400)
    .run();
export default {
  async scheduled(_, env) {
    await purge(env);
  },
  async fetch(req, env) {
    const { pathname: path, origin, searchParams: q } = new URL(req.url),
      m = req.method,
      from = req.headers.get("Origin");
    const headers = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
    };
    const reply = (v, status = 200) => Response.json(v, { status, headers });
    const fail = (n) => reply({ error: n }, n);
    const query = (sql, ...args) =>
      args.length ? env.DB.prepare(sql).bind(...args) : env.DB.prepare(sql);
    try {
      if (path === "/health" && m === "GET") return reply({ ok: true });
      if (path === "/feedback") {
        if (!from || from !== env.APP_ORIGIN) return fail(403);
        headers["Access-Control-Allow-Origin"] = from;
        if (m === "OPTIONS")
          return new Response(null, {
            headers: {
              ...headers,
              "Access-Control-Allow-Headers": "Content-Type",
              "Access-Control-Allow-Methods": "POST",
            },
          });
        if (m !== "POST") return fail(405);
        if (env.ENABLED !== "yes") return fail(503);
        if (env.PRODUCTION === "yes") {
          if (!env.ADMIN_HASH || !env.SUBMIT_LIMIT || !env.TOTAL_LIMIT)
            return fail(503);
          const key = await digest(
            Math.floor(Date.now() / 60000) +
              ":" +
              (req.headers.get("CF-Connecting-IP") || "unknown"),
          );
          if (
            !(await env.SUBMIT_LIMIT.limit({ key })).success ||
            !(await env.TOTAL_LIMIT.limit({ key: "feedback" })).success
          )
            return fail(429);
        }
      } else {
        if (!path.startsWith("/admin") || (from && from !== origin))
          return fail(403);
        if (
          !env.ADMIN_HASH ||
          !/^Basic /i.test(req.headers.get("Authorization") || "") ||
          (await digest(req.headers.get("Authorization"))) !== env.ADMIN_HASH
        )
          return new Response(null, {
            status: 401,
            headers: {
              ...headers,
              "WWW-Authenticate": 'Basic realm="Astratide"',
            },
          });
        if (m !== "GET" && from !== origin) return fail(403);
        if (path === "/admin" && m === "GET")
          return new Response(dashboard, {
            headers: {
              ...headers,
              "Content-Type": "text/html;charset=utf-8",
              "Content-Security-Policy":
                "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
            },
          });
      }
      let data;
      if (["POST", "PATCH"].includes(m)) {
        if (
          req.headers.get("Content-Type")?.split(";")[0] !==
            "application/json" ||
          !req.body
        )
          return fail(415);
        let s = "",
          bytes = 0;
        const decoder = new TextDecoder();
        for await (const chunk of req.body) {
          bytes += chunk.length;
          if (bytes > 24576) return fail(413);
          s += decoder.decode(chunk, { stream: true });
        }
        try {
          data = JSON.parse(s + decoder.decode());
        } catch {
          return fail(400);
        }
        if (!data || typeof data !== "object" || Array.isArray(data))
          return fail(400);
      }
      const str = (v, n) => typeof v === "string" && v.length <= n;
      if (path === "/feedback") {
        const { key, version, build, topic, notes, diagnostics } = data;
        if (
          !/^[a-f0-9-]{36}$/.test(key) ||
          !str(version, 40) ||
          !str(build, 60) ||
          !str(topic, 60) ||
          !notes ||
          !str(notes["问题描述"], 2000) ||
          !notes["问题描述"].trim() ||
          Object.entries(notes).some(
            ([k, v]) =>
              !["问题描述", "复现步骤", "预期结果", "实际结果"].includes(k) ||
              !str(v, 2000),
          ) ||
          (diagnostics !== undefined &&
            (!diagnostics ||
              typeof diagnostics !== "object" ||
              Array.isArray(diagnostics))) ||
          /base64,/i.test(JSON.stringify(data))
        )
          return fail(400);
        const hash = await digest(JSON.stringify(data)),
          now = Math.floor(Date.now() / 1000);
        const old = await query(
          "SELECT ref,digest FROM feedback WHERE request_key=?",
          key,
        ).first();
        if (old)
          return old.digest === hash ? reply({ ref: old.ref }) : fail(409);
        const ref =
          "AR-" + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
        const result = await query(
          "INSERT INTO feedback(ref,request_key,digest,created,updated,version,build,topic,notes,diagnostics) VALUES(?,?,?,?,?,?,?,?,?,?)",
          ref,
          key,
          hash,
          now,
          now,
          version,
          build,
          topic,
          JSON.stringify(notes),
          diagnostics ? JSON.stringify(diagnostics) : null,
        ).run();
        return result.meta.changes === 1 ? reply({ ref }, 201) : fail(503);
      }
      if (path === "/admin/overview" && m === "GET") {
        const rows = (
          await query(
            `SELECT id,ref,created,topic,version,status,priority,fix,related,
 substr(json_extract(notes,'$."问题描述"'),1,110) AS summary,
 substr(json_extract(diagnostics,'$.system'),1,64) AS os,
 substr(json_extract(diagnostics,'$.browser'),1,160) AS browser,
 substr(json_extract(diagnostics,'$.device'),1,32) AS device
 FROM feedback WHERE id>? ORDER BY id LIMIT 250`,
            Number(q.get("after")) || 0,
          ).all()
        ).results;
        const guard = await query(
          "SELECT sql FROM sqlite_master WHERE type='trigger' AND name='capacity'",
        ).first();
        return reply({
          rows,
          version: "1.0.0-g1",
          guard: !!guard?.sql?.includes(">=5000") && guard.sql.includes(">=20"),
          enabled: env.ENABLED === "yes",
          stage: env.STAGING === true,
          days: 180,
        });
      }
      const ref = path.match(/^\/admin\/items\/(AR-[a-f0-9]{16})$/)?.[1];
      if (ref) {
        if (m === "GET")
          return reply(
            await query(
              "SELECT ref,created,updated,topic,version,build,notes,diagnostics,status,priority,memo,fix,related FROM feedback WHERE ref=?",
              ref,
            ).first(),
          );
        if (m === "DELETE")
          return reply({
            changes: (
              await query("DELETE FROM feedback WHERE ref=?", ref).run()
            ).meta.changes,
          });
        if (m === "PATCH") {
          if (Object.keys(data).length === 1 && statuses.includes(data.status))
            return reply({
              changes: (
                await query(
                  "UPDATE feedback SET status=?,updated=unixepoch() WHERE ref=?",
                  data.status,
                  ref,
                ).run()
              ).meta.changes,
            });
          const { status, priority, memo, fix, topic, related } = data;
          if (
            related !== undefined &&
            related !== "" &&
            (typeof related !== "string" ||
              !/^AR-[a-f0-9]{16}$/.test(related) ||
              related === ref ||
              !(await query(
                "SELECT 1 FROM feedback WHERE ref=?",
                related,
              ).first()))
          )
            return fail(400);
          if (
            (topic !== undefined && (!str(topic, 60) || !topic.trim())) ||
            !statuses.includes(status) ||
            !/^P[0-3]$/.test(priority) ||
            !str(memo, 2000) ||
            !str(fix, 50)
          )
            return fail(400);
          return reply({
            changes: (
              await query(
                "UPDATE feedback SET related=CASE WHEN ? IS NULL THEN related ELSE NULLIF(?,'') END,status=?,priority=?,memo=?,fix=?,topic=COALESCE(?,topic),updated=unixepoch() WHERE ref=?",
                related ?? null,
                related ?? null,
                status,
                priority,
                memo,
                fix,
                topic ?? null,
                ref,
              ).run()
            ).meta.changes,
          });
        }
      }
      if (m !== "GET" || !["/admin/items", "/admin/export"].includes(path))
        return fail(404);
      let sql = " WHERE 1=1",
        args = [];
      for (const k of ["ref", "topic", "version", "priority", "status"])
        if (q.get(k)) {
          sql += " AND " + k + "=?";
          args.push(q.get(k));
        }
      if (q.get("search")) {
        sql += " AND instr(notes,?)>0";
        args.push(q.get("search"));
      }
      const rows = (
        await query(
          "SELECT ref,created,topic,version,status,priority,fix FROM feedback" +
            sql +
            " ORDER BY id " +
            (q.has("asc") ? "ASC" : "DESC") +
            " LIMIT ? OFFSET ?",
          ...args,
          path.endsWith("export") ? 5000 : 25,
          Math.max(0, parseInt(q.get("offset")) || 0),
        ).all()
      ).results;
      if (path.endsWith("export")) return reply(rows);
      const stats = {};
      for (const k of ["version", "topic", "status"])
        stats[k] = (
          await query(
            "SELECT " + k + ",count(*) AS n FROM feedback GROUP BY " + k,
          ).all()
        ).results;
      return reply({ rows, stats });
    } catch (e) {
      return fail(String(e).includes("capacity") ? 429 : 503);
    }
  },
};
