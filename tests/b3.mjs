import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, existsSync } from "node:fs";
const url = process.argv[2] || "http://127.0.0.1:5173/";
const b = await chromium.launch({ channel: "chrome" }),
  out = process.argv[3] || "artifacts/b3/",
  p = await b.newPage({ viewport: { width: 1366, height: 768 } });
mkdirSync(out, { recursive: true });
p.setDefaultTimeout(15000);
const click = (s) => p.getByText(s, { exact: true }).first().click(),
  l = (s) => p.locator(s).first(),
  shot = (s) => p.screenshot({ path: out + s + ".png" });
p.on("pageerror", (e) => console.log(e.message));
try {
  await p.goto(url);
  await l(".card").waitFor();
  await l('button:has-text("资源管理")').click();
  await p.waitForFunction(
    () =>
      [...document.querySelectorAll(".resourceRow small")].every(
        (e) => e.innerText === "已就绪",
      ),
    undefined,
    { timeout: 12000 },
  );
  await l(".panel3 input").uncheck();
  await click("加载全部资源");
  await p.waitForFunction(
    () =>
      document.querySelectorAll(".resourceRow small").length === 6 &&
      [...document.querySelectorAll(".resourceRow small")].every(
        (e) => e.innerText === "已就绪",
      ),
  );
  await shot("resources");
  await p.reload();
  await l('button:has-text("资源管理")').click();
  assert.equal(await l(".panel3 input").isChecked(), false);
  await l(".panel3 input").check();
  await click("关闭资源管理");
  await l(".card").click();
  await l(".workspace .paper").waitFor();
  console.log("resources passed");
  const tools = l(".tools"),
    field = l("[data-role=title] [contenteditable]"),
    date = l("[data-role=date] [contenteditable]");
  for (const [el, size] of [
    [l("[data-info=name] [contenteditable]"), "24"],
    [l(".paper h2 [contenteditable]"), "16"],
    [field, "14"],
    [date, "12"],
  ]) {
    await el.click();
    await tools.locator("[title=局部字号]").selectOption(size);
    await p.waitForFunction(
      ([el, n]) =>
        Math.abs(parseFloat(getComputedStyle(el).fontSize) - (n * 4) / 3) < 0.1,
      [await el.elementHandle(), +size],
    );
  }
  await tools.locator("[title=斜体]").click();
  assert.equal(
    await date.evaluate((e) => getComputedStyle(e).fontStyle),
    "italic",
  );
  await shot("desktop");
  await tools.locator("[title=清除格式]").click();
  assert.equal(
    await date.evaluate((e) => getComputedStyle(e).fontStyle),
    "normal",
  );
  const body = l(".stage .tiptap");
  await body.click();
  await p.keyboard.press("Control+Home");
  await p.keyboard.press("Shift+ArrowRight");
  await tools.locator("[title=局部字号]").selectOption("18");
  await p.waitForFunction(() =>
    document.querySelector(".stage .tiptap span[style*='18pt']"),
  );
  assert.equal(
    (await l(".stage .tiptap span[style*='18pt']").innerText()).length,
    1,
  );
  await p.getByText("本地已保存").first().waitFor();
  const dl = p.waitForEvent("download");
  await p.getByTitle("下载 JSON 备份").first().click();
  const path = await (await dl).path();
  const q = await b.newPage();
  q.setDefaultTimeout(5000);
  q.on("dialog", (d) => d.accept());
  await q.goto(url);
  await q.locator('input[accept=".json"]').first().setInputFiles(path);

  await q.locator(".paper span[style*='18pt']").first().waitFor();
  assert.ok(
    Math.abs(
      (await q
        .locator("[data-role=title] [contenteditable]")
        .first()
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize))) - 18.667,
    ) < 0.1,
  );
  await q.close();
  await field.click();
  await tools.locator("[title=局部中文字体]").selectOption("SimSun");
  const family = (el) => el.evaluate((n) => getComputedStyle(n).fontFamily);
  await l(".settings details:has(summary:text-is('全局样式'))").evaluate(
    (e) => (e.open = true),
  );
  await p.getByLabel("中文字体", { exact: true }).first().selectOption("KaiTi");
  assert.match(await family(field), /SimSun/);
  assert.match(await family(date), /KaiTi/);
  await l(".settings div:has(> b:text-is('正文默认')) select").selectOption(
    "SimHei",
  );
  assert.match(await family(date), /SimHei/);
  assert.match(await family(field), /SimSun/);
  await field.click();
  await tools.locator("[title=清除格式]").click();
  assert.match(await family(field), /SimHei/);
  await date.click();
  await tools.locator("[title=下划线]").click();
  assert.equal(
    await tools.locator("[title=下划线]").getAttribute("aria-pressed"),
    "true",
  );
  await tools.locator("[title=下划线]").click();
  console.log("styles passed");
  const sizes = [
    [320, 568],
    [360, 800],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
  ];
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(170);
    console.log(
      width,
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.querySelector(".scale").getBoundingClientRect().width,
      ]),
    );
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (width === 390 || width === 768) await shot("editor" + width);
    if (width === 390) {
      for (const [x, c] of [
        ["模块", "sections"],
        ["样式", "settings"],
      ]) {
        await l(".dock").getByText(x, { exact: true }).click();
        await l(".desk>." + c).waitFor();
        await shot(c);
      }
      await l(".dock").getByText("编辑").click();
    }
  }
  await p.getByText("本地已保存").first().waitFor();
  await p.getByTitle("我的简历").click();
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await l(".card").waitFor();
    assert.ok(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      String(width),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("home");
  const fixture =
    process.env.B3_SYNTHETIC_PDF || "artifacts/phase50/frozen/split.pdf";
  if (existsSync(fixture)) {
    await click("导入 Word / PDF");
    await p.getByLabel("选择导入文件").first().setInputFiles(fixture);
    await l(".compare").waitFor();
    for (const [i, x] of ["原始文档", "重建初稿", "校对操作"].entries()) {
      await l(".tabs3").getByText(x).click();
      await shot("import" + i);
    }
    await click("← 返回");
  } else
    console.log("SKIP import tabs: set B3_SYNTHETIC_PDF to an anonymized PDF");
  await click("新建空白简历");
  await l(".guide3").waitFor();
  await shot("blank");
  await click("＋ 添加教育经历");
  await l(".paper section").waitFor();
  await p.getByText("本地已保存").first().waitFor();
  await p.getByTitle("我的简历").click();
  for (const [i, name] of [
    "求职",
    "实习",
    "保研",
    "学术",
    "自定义",
  ].entries()) {
    await click("＋ 引导式创建");
    await click(name);
    if (i === 2) await shot("wizard");
    if (i === 4) await p.getByLabel("补充模块").selectOption("教育背景");
    await click("创建简历");
    await l(".workspace .paper").waitFor();
    assert.equal(await p.locator(".paper section").count(), [4, 5, 5, 5, 1][i]);
    assert.equal(await l("[data-info=name]").innerText(), "");
    if (i === 0) {
      await shot("guided");
      await l("[data-info=name] [contenteditable]").fill("GuideTest");
      await l(".dock").getByText("预览").click();
      await p.waitForTimeout(250);
      const bytes = await p.pdf({
        path: out + "guided.pdf",
        preferCSSPageSize: true,
      });
      const doc = await (
        await import("pdfjs-dist/legacy/build/pdf.mjs")
      ).getDocument({ data: new Uint8Array(bytes) }).promise;
      const text = (await (await doc.getPage(1)).getTextContent()).items
        .map((x) => x.str)
        .join("");
      assert.match(text, /GuideTest/);
      assert.doesNotMatch(text, /点击|起止时间|添加教育|联系电|GPA|关闭引导/);
      await doc.destroy();
    }
    await p.getByText("本地已保存").first().waitFor();
    await p.getByTitle("我的简历").click();
  }
  console.log("guide passed");
} finally {
  await b.close();
}
