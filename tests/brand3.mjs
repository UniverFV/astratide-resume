import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage(),
  out = process.argv[3] || "artifacts/release-b3/brand";
mkdirSync(out, { recursive: true });
const repo = "https://github.com/UniverFV/astratide-resume";
try {
  await p.goto(process.argv[2] || "http://127.0.0.1:5173/");
  await p.locator(".wordmark").waitFor({ timeout: 12000 });
  for (const [width, height] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1200, 800],
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await p.setViewportSize({ width, height });
    const data = await p.evaluate(() => {
      const nav = document.querySelector(".home nav"),
        en = nav.querySelector(".wordmark small"),
        cn = en.parentNode;
      const box = (n) => {
        let r = document.createRange();
        r.selectNodeContents(n);
        return [...r.getClientRects()].map((x) => [
          x.left,
          x.top,
          x.right,
          x.bottom,
        ]);
      };
      return [
        document.body.scrollWidth,
        nav.scrollWidth,
        cn.firstChild.textContent,
        en.innerText,
        box(cn.firstChild),
        box(en),
        nav.offsetHeight,
      ];
    });
    console.log(width, data[0], data[1], data[6]);
    assert.ok(Math.max(...data.slice(0, 2)) <= width);
    assert.equal(data[2], "星汐简历制作器");
    assert.equal(data[3], "Astratide Resume");
    assert.equal(data[4].length + data[5].length, 2);
    assert.equal(data[4][0][0], data[5][0][0]);
    if ([320, 390, 768, 1366].includes(width)) {
      await p.screenshot({ path: out + "/" + width + ".png" });
      await p
        .locator(".home nav")
        .screenshot({ path: out + "/nav" + width + ".png" });
    }
  }
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.locator(".supportProject").screenshot({ path: out + "/footer.png" });
  await p.locator(".getApp").click();
  await p.locator(".editions summary").click();
  await p.locator(".editions").screenshot({ path: out + "/downloads.png" });
  const links = await p
    .locator(".repoStar,.repoPlain")
    .evaluateAll((es) => es.map((e) => [e.href, e.target, e.rel]));
  assert.equal(links.length, 3);
  for (const [href, t, r] of links) {
    assert.equal(href, repo);
    assert.equal(t, "_blank");
    assert.ok(r.includes("noopener"));
  }
  assert.equal(
    await p
      .locator(".editionLinks a:has-text('全部发行版本')")
      .getAttribute("href"),
    repo + "/releases",
  );
  assert.equal(
    await p.locator('.editions a[href*="/download/v0.9.0-beta.3/"]').count(),
    4,
  );
  console.log("passed");
} finally {
  await b.close();
}
