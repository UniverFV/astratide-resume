import test from "node:test";
import assert from "node:assert/strict";
import {
  classify,
  date,
  partition,
  type Evidence,
  type Row,
} from "../src/import/structure.ts";
test("dates remain anchored to the entire text run", () => {
  for (const s of [
    "2026.06.10",
    "2026-06-10",
    "2026/06/10",
    "2026年6月10日",
    "2025.03.02 - 2026.06.10",
    "2025.03.02 至今",
    "May 2022 – June 2024",
    "Jan. 2023 to Present",
    "10 June 2026",
  ])
    assert.ok(date.test(s), s);
  for (const s of [
    "2025年度奖学金",
    "参与 2026.06.10 测试",
    "2026.06.10 — 项目",
    "2024-2025 学年",
  ])
    assert.ok(!date.test(s), s);
});
const line = (
  id: string,
  text: string,
  x: number,
  baseline: number,
  w: number,
  bold = false,
): Row => ({
  id,
  text,
  page: 0,
  baseline,
  box: [x, baseline - 10, w, 10],
  size: 10,
  bold,
});
const data = (elements: Row[]): Evidence => ({
  elements,
  format: "pdf",
  pages: [{ size: [600, 840] }],
  issues: [],
});
test("split day ranges across font baselines do not vote for a sidebar", () => {
  const items = [
    { ...line("name", "示例", 252, 40, 50), size: 20 },
    line("title", "项目经历", 40, 96, 50, true),
  ];
  for (let i = 0; i < 6; i++) {
    const y = 120 + 30 * i;
    items.push(
      line("a" + i, "设计项目" + i, 40, y, 100, true),
      line("b" + i, "2024.02.10", 445, y - 1, 50),
      line("c" + i, "-", 498, y, 4),
      line("d" + i, "2025.03.01", 505, y - 1, 50),
    );
  }
  const r = partition(data(items), items, 10, 600);
  assert.deepEqual(r.columns, [1]);
  assert.equal(r.rows[0].align, "center");
  assert.equal(
    r.rows.filter(
      (x) =>
        x.date?.replaceAll(" ", "") === "2024.02.10-2025.03.01" &&
        x.refs.length === 4,
    ).length,
    6,
  );
});
test("partial emphasis and nested bullet markers stay separate", () => {
  const rows = [
    line("a", "专业技能", 40, 40, 60, true),
    line("b", "语言：Python", 54, 64, 88, true),
    line("c", "◦ 自动化测试", 71, 78, 90),
    line("d", "• 项目管理", 54, 92, 80),
  ];
  rows[1].runs = [
    { text: "语言：", bold: true },
    { text: "Python", bold: false },
  ];
  const r = partition(data(rows), rows, 10, 600);
  const result = classify(r.rows, 10, data(rows));
  assert.equal(result.length, 4);
  assert.ok(result.slice(1).every((x) => !x.heading && x.role !== "entry"));
});
