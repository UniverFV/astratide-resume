import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readdirSync, writeFileSync } from "node:fs";
for (const name of readdirSync("public/previews").filter((x) =>
  /^[a-z]+\.webp$/.test(x),
)) {
  const path = "public/previews/" + name,
    im = await loadImage(path);
  for (const w of [320, 480, 560]) {
    const h = Math.round((w * 297) / 210),
      c = createCanvas(w, h),
      ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(im, 0, 0, w, h);
    writeFileSync(
      path.replace(".webp", "-" + w + ".webp"),
      c.toBuffer("image/webp", 85),
    );
  }
}
