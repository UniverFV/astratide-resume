import { chromium } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage({ viewport: { width: 1800, height: 1500 } });
try {
  await p.goto("http://127.0.0.1:5173/");
  const keys = await p.evaluate(async () =>
    (await import("/src/core/catalog.ts")).catalog.map((x) => x.template.id),
  );
  mkdirSync("public/previews", { recursive: true });
  for (const [i, id] of keys.entries()) {
    await p.locator(".card").nth(i).click();
    const paper = p.locator(".workspace .paper").first();
    await paper.waitFor();
    await p.locator(".dock button").getByText("预览").count();
    await p.getByText("预览", { exact: true }).first().click();
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    const box = await paper.boundingBox();
    console.log(id, box.width, box.height);
    const im = await loadImage(await paper.screenshot()),
      c = createCanvas(794, 1123);
    c.getContext("2d").drawImage(im, 0, 0, 794, 1123);
    writeFileSync(
      "public/previews/" + id + ".webp",
      c.toBuffer("image/webp", 85),
    );
    await p.getByTitle("我的简历").click();
  }
} finally {
  await b.close();
}
