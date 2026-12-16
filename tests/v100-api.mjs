import { localEnv, serve } from "../backend/feedback/local.mjs";
import { createHash, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import fs from "node:fs";
const password = randomUUID(),
  auth = "Basic " + Buffer.from("test:" + password).toString("base64"),
  env = localEnv(createHash("sha256").update(auth).digest("hex"));
const server = serve(env, 8791),
  base = "http://127.0.0.1:8791",
  out = "artifacts/v100/";
const app = await createServer({
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
});
const b = await chromium.launch({ channel: "chrome" });
try {
  if (!process.env.EXISTING_DEV) await app.listen();
  const data = {
    key: randomUUID(),
    topic: "未分类",
    version: "test",
    build: "local",
    notes: { 问题描述: "测试 <b>文字</b>" },
  };
  const submit = (x) =>
    fetch(base + "/feedback", {
      method: "POST",
      headers: { Origin: env.APP_ORIGIN, "Content-Type": "application/json" },
      body: typeof x === "string" ? x : JSON.stringify(x),
    });
  const admin = (path, method = "GET", body) =>
    fetch(base + "/admin/" + path, {
      method,
      headers: {
        Authorization: auth,
        Origin: base,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  for (const path of ["/admin", "/admin/items", "/admin/export"])
    assert.equal((await fetch(base + path)).status, 401);
  assert.equal((await submit("{")).status, 400);
  assert.equal((await submit("a".repeat(25000))).status, 413);
  const r = await submit(data);
  assert.equal(r.status, 201);
  const { ref } = await r.json();
  assert.equal((await (await submit(data)).json()).ref, ref);
  assert.equal((await submit({ ...data, topic: "其他" })).status, 409);
  assert.equal(
    (
      await admin("items/" + ref, "PATCH", {
        status: "处理中",
        priority: "P1",
        topic: "建议",
        memo: "内部",
        fix: "",
      })
    ).status,
    200,
  );
  const p = await b.newPage();
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => console.log(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().split("?")[0]);
  });
  await p.route("**/feedback", async (route) =>
    route.fulfill({ response: await route.fetch({ url: base + "/feedback" }) }),
  );
  await p.goto(env.APP_ORIGIN);
  await p.locator(".helpBtn:visible").first().click();
  const h = p.locator(".help[open]");
  await h.locator("textarea").first().fill("示例反馈");
  await h.locator("input[type=checkbox]").check();
  assert.equal(await h.locator("select").isVisible(), false);
  await h.getByText("提交反馈").click();
  await p.screenshot({ path: out + "submit.png" });
  await h.getByText("确认提交").click();
  await h.getByText(/感谢你的反馈/).waitFor();
  const q = await b.newPage({
    httpCredentials: { username: "test", password },
  });
  await q.goto(base + "/admin");
  await q.locator("#rows button").first().click();
  await q.locator("#edit").waitFor();
  await q.screenshot({ path: out + "admin.png", fullPage: true });
  await q.locator("#close").click();
  const rows = await (await admin("export")).json();
  assert.equal(rows.length, 2);
  assert.equal(rows.find((x) => x.ref === ref).topic, "建议");
  assert.equal(rows.find((x) => x.ref !== ref).topic, "未分类");
  assert.ok(!JSON.stringify(rows).includes("内部"));
  const unclassified = rows.find((x) => x.topic === "未分类");
  const record = await (await admin("items/" + unclassified.ref)).json();
  assert.ok(JSON.parse(record.diagnostics).performanceMs.fcp > 0);
  await q.locator("#rows button").filter({ hasText: "未分类" }).first().click();
  await q.getByLabel("人工分类").fill("模板显示异常");
  const changed = q.waitForResponse((r) => r.request().method() === "PATCH");
  await q.locator("#save").click();
  assert.equal((await changed).status(), 200);
  assert.equal(
    (await (await admin("items/" + unclassified.ref)).json()).topic,
    "模板显示异常",
  );
  fs.writeFileSync(out + "example.json", JSON.stringify(rows, null, 2));
  assert.equal((await admin("items/" + ref, "DELETE")).status, 200);
  for (let i = 0; i < 19; i++)
    assert.equal((await submit({ ...data, key: randomUUID() })).status, 201);
  assert.equal((await submit({ ...data, key: randomUUID() })).status, 429);
  env.DB = null;
  assert.equal((await submit(data)).status, 503);
  console.log("API + browser OK");
} finally {
  server.close();
  await b.close();
  await app.close();
}
