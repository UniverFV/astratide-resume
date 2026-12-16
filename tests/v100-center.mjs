import { localEnv, serve } from "../backend/feedback/local.mjs";
import { chromium } from "playwright";
import { randomUUID, createHash } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
const password = randomUUID(),
  auth = "Basic " + Buffer.from("admin:" + password).toString("base64"),
  env = localEnv(createHash("sha256").update(auth).digest("hex")),
  base = "http://127.0.0.1:8792",
  s = serve(env, 8792),
  b = await chromium.launch({ channel: "chrome" }),
  out = "artifacts/v100/center/";
fs.mkdirSync(out, { recursive: true });
try {
  const p = await b.newPage({
    httpCredentials: { username: "admin", password },
    viewport: { width: 1440, height: 980 },
    colorScheme: "light",
  });
  p.setDefaultTimeout(4000);
  const click = (x) => p.locator(x).first().click(),
    shot = async (name) => {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: out + name + ".png" });
    };
  const read = async (ref) =>
    (
      await fetch(base + "/admin/items/" + ref, {
        headers: { Authorization: auth },
      })
    ).json();
  for (const path of ["", "/overview", "/items", "/export"])
    assert.equal((await fetch(base + "/admin" + path)).status, 401);
  await p.goto(base + "/admin");
  await p.locator(".metric").first().waitFor();
  assert.equal(await p.locator(".metric b").first().innerText(), "0");
  const refs = [];
  for (let i = 0; i < 18; i++) {
    const r = await fetch(base + "/feedback", {
      method: "POST",
      headers: { Origin: env.APP_ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({
        key: randomUUID(),
        version: i % 3 ? "v0.9.0" : "v0.9.0-beta.3",
        build: "demo",
        topic: ["移动端", "文档导入", "排版编辑", "功能建议"][i % 4],
        notes: {
          问题描述: [
            "横屏时工具栏遮挡画布",
            "右侧日期没有跟随项目标题",
            "项目经历换页间距过大",
            "希望增加模板收藏",
          ][i % 4],
          复现步骤: "选择学术模板，再打开预览。<b>示例</b>",
        },
        diagnostics:
          i === 16
            ? undefined
            : {
                system: "Android 14",
                browser: ["Chrome/133"],
                viewport: [390, 844],
                theme: "light",
                resources: { PDF: "已就绪" },
                events: [{ event: "open", time: Date.now() }],
              },
      }),
    });
    assert.equal(r.status, 201);
    refs.push((await r.json()).ref);
    env.DB.prepare(
      "UPDATE feedback SET created=created-?,status=?,priority=? WHERE ref=?",
    )
      .bind(
        i < 16 ? (6 - (i % 7)) * 86400 : 0,
        ["待处理", "处理中", "已解决"][i % 3],
        "P" + (i % 4),
        refs[i],
      )
      .run();
  }
  await p.reload();
  await p.locator(".metric").first().waitFor();
  assert.deepEqual(await p.locator(".metric b").allTextContents(), [
    "18",
    "6",
    "6",
    "6",
    "4",
    "18",
  ]);
  await shot("overview");
  await click('[data-m="0"]');
  await shot("list");
  await click("#next");
  assert.equal(await p.locator("#rows button").count(), 3);
  await p.fill("#search", "工具栏");
  await click("#find");
  assert.equal(await p.locator("#rows button").count(), 5);
  await p.selectOption("[data-key=version]", "v0.9.0");
  assert.equal(await p.locator("#rows button").count(), 3);
  await click('[data-tab="1"]');
  await click("#rows button");
  assert.equal(await p.locator("details").getAttribute("open"), null);
  assert.equal(await p.locator("dialog .text b").count(), 0);
  await shot("detail");
  await p.fill("[name=memo]", "已复核");
  await p.fill("[name=related]", refs[0]);
  await p.fill("[name=fix]", "v1.0.0");
  await click("#save");
  await p.locator("dialog").waitFor({ state: "hidden" });
  assert.equal((await read(refs[17])).related, refs[0]);
  assert.equal((await read(refs[17])).memo, "已复核");
  await click('[data-open="' + refs[16] + '"]');
  await p.getByText("用户未附带运行信息").waitFor();
  await click("#close");
  await click("#all");
  await click("#export");
  await click("#notes");
  await click("#prepare");
  await click("#checked");
  for (const ext of ["json", "md"]) {
    const dl = p.waitForEvent("download");
    await click("#" + ext);
    const text = fs.readFileSync(await (await dl).path(), "utf8");
    assert.ok(!text.includes("已复核") && text.includes("复现步骤"));
    if (ext === "json") assert.equal(JSON.parse(text).length, 15);
  }
  await shot("export");
  await click("#close");
  for (const [op, ok] of [
    ["删除", false],
    ["已解决", true],
    ["删除", true],
  ]) {
    await click("#batch");
    await p.selectOption("#op", op);
    p.once("dialog", (d) => (ok ? d.accept() : d.dismiss()));
    await click("#apply");
    if (!ok) {
      await click("#close");
      assert.ok(await read(refs[17]));
    } else {
      await p.waitForFunction(() =>
        document.querySelector("#message").textContent.includes("15 / 15"),
      );
      if (op === "已解决") {
        assert.equal((await read(refs[17])).status, "已解决");
        await click("#all");
      }
    }
  }
  assert.equal(await read(refs[17]), null);
  await click('[data-tab="5"]');
  await p.selectOption("#theme", "深色");
  await shot("statistics");
  await click('[data-tab="7"]');
  await shot("system");
  await click('[data-tab="0"]');
  for (const width of [768, 390, 320]) {
    await p.setViewportSize({ width, height: 844 });
    await click("#menu");
    await click('[data-tab="1"]');
    await shot("mobile" + width);
    await click("#rows button");
    await shot("drawer" + width);
    await click("#close");
  }
  console.log("center pass");
} finally {
  s.close();
  await b.close();
}
