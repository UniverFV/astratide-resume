// node scripts/downloads.mjs <release-api.json> <notes-output.md>
// Read a published GitHub release, never /latest. Does not publish anything.
import { readFileSync as read, writeFileSync as write } from "node:fs";
import assert from "node:assert/strict";
const [input, output] = process.argv.slice(2);
const release = JSON.parse(read(input, "utf8"));
const version = release.tag_name,
  repo = "https://github.com/UniverFV/astratide-resume",
  online = "https://univerfv.github.io/astratide-resume/";
assert(!release.draft && /^v\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version));
assert.equal(release.prerelease, version.includes("-"));
assert.equal(release.html_url, repo + "/releases/tag/" + version);
function asset(kind) {
  const name =
    kind === "sha"
      ? "SHA256SUMS.txt"
      : "astratide-resume-" + version + "-" + kind + ".zip";
  const a = release.assets.find((a) => a.name === name);
  assert(a?.state === "uploaded" && a.size > 0);
  assert.equal(
    a.browser_download_url,
    repo + "/releases/download/" + version + "/" + name,
  );
  return {
    url: a.browser_download_url,
    size: (a.size / 1048576).toFixed(2) + " MiB",
  };
}
const channel = release.prerelease
  ? /-beta\b/i.test(version)
    ? "Beta"
    : "Pre-release"
  : "Stable";
const win = asset("windows-x64"),
  src = asset("source"),
  web = asset("web"),
  sha = asset("sha");
const all = repo + "/releases";
write(
  "src/downloads.json",
  JSON.stringify(
    { version, channel, online, repo, all, win, src, web, sha: sha.url },
    null,
    2,
  ) + "\n",
);
const link = (name, url) => "[" + name + "](" + url + ")";
function block(en, notes = false) {
  const t = (zh, eng) => (en ? eng : zh);
  const badge = (label, color, url) =>
    link(
      "![" +
        label +
        "](https://img.shields.io/badge/" +
        encodeURIComponent(label) +
        "-" +
        color +
        "?style=for-the-badge)",
      url,
    );
  const rows = [
    [
      t("**在线网页版 · 推荐**", "**Web · Recommended**"),
      t("日常使用", "Most users"),
      t("浏览器打开，无需安装", "Open in a browser, no installation"),
      "—",
      link(t("立即使用", "Open app"), online),
    ],
    [
      "Windows x64",
      t("离线使用", "Offline use"),
      t("解压后双击 Astratide.exe", "Extract and double-click Astratide.exe"),
      win.size,
      link(t("下载便携版 ZIP", "Portable ZIP"), win.url),
    ],
    [
      t("开发者源码", "Source code"),
      t("二次开发", "Developers"),
      "Node 26 · `npm ci` → `npm run dev`",
      src.size,
      link(t("下载源码 ZIP", "Source ZIP"), src.url),
    ],
  ];
  if (notes)
    rows.push([
      "静态网页",
      "自行部署",
      "解压后托管于 HTTP 服务",
      web.size,
      link("网页 ZIP", web.url),
    ]);
  return [
    "## " +
      t("开始使用", "Get Started") +
      " · " +
      version +
      " (" +
      channel +
      ")",
    notes
      ? ""
      : [
          badge(t("在线使用", "Open app"), "315FB0", online),
          badge(t("Windows 便携版", "Windows x64"), "1B2A57", win.url),
          badge(t("开发者源码", "Source code"), "6554AE", src.url),
        ].join(" "),
    [
      t(
        "|版本|适合人群|使用方式|大小|入口|",
        "|Edition|Best for|How to start|Size|Link|",
      ),
      "|---|---|---|---|---|",
      ...rows.map((r) => "|" + r.join("|") + "|"),
    ].join("\n"),
    [
      notes
        ? ""
        : link(
            t("静态网页部署包", "Static web ZIP") + " (" + web.size + ")",
            web.url,
          ),
      link(t("全部历史版本", "All releases"), all),
      link(t("SHA-256 校验文件", "SHA-256 checksums"), sha.url),
    ]
      .filter(Boolean)
      .join(" · "),
  ]
    .filter(Boolean)
    .join("\n\n");
}
const start = "<!-- downloads -->",
  end = "<!-- /downloads -->";
for (const en of [false, true]) {
  const file = en ? "README.en.md" : "README.md";
  let text = read(file, "utf8").replaceAll("\r\n", "\n");
  assert(text.includes(start) && text.includes(end));
  write(
    file,
    text.slice(0, text.indexOf(start)) +
      start +
      "\n" +
      block(en) +
      "\n" +
      text.slice(text.indexOf(end)),
  );
}
const body = release.body.replaceAll("\r\n", "\n");
write(
  output,
  start +
    "\n" +
    block(false, true) +
    "\n" +
    end +
    "\n\n" +
    (body.startsWith(start) ? body.split(end)[1].trimStart() : body),
);
