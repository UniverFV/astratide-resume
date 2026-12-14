import { test } from "node:test";
import assert from "node:assert/strict";

import {
  create,
  applyTemplate,
  section,
  catalog,
} from "../src/core/catalog.ts";
import {
  current,
  migrate,
  project,
  track,
  bind,
  remove,
} from "../src/core/model.ts";
test("严格模板与引用", () => {
  const p = create();
  assert.throws(() =>
    project.parse({ ...p, templates: [{ ...current(p), name: "leak" }] }),
  );
  p.doc.sections.push(p.doc.sections[0]);
  assert.throws(() => project.parse(p));
});
test("旧版迁移与高版本保护", () => {
  const { templates, maps, ...p } = create();
  assert.deepEqual(migrate({ ...p, version: 1, template: templates[0] }), {
    ...p,
    templates,
    maps,
  });
  assert.throws(() => migrate({ ...p, version: 3 }));
});
test("模板回切、独立副本、未映射和头像", () => {
  const p = create();
  const a = section("custom", "SECRET");
  p.doc.sections.push(a);
  p.doc.profile.photo = "pic";
  p.assets.pic = "data:image/png;base64,AAAA";
  current(p).style.size = 12;
  const snap = structuredClone(p.doc);
  for (let i = 0; i < 10; i++)
    for (const k of ["modern", "minimal", "academic"]) {
      applyTemplate(p, k);
      assert.equal(track(p, a), "main");
      project.parse(p);
    }
  assert.deepEqual(p.doc, snap);
  assert.equal(current(p).style.size, 12);
  assert.notEqual(catalog[0].template.style.size, 12);
  assert.doesNotMatch(JSON.stringify(p.templates), /SECRET|昔涟|data:image/);
  bind(p, a.id, { track: "side" });
  remove(p, a.id);
  project.parse(p);
});
import { projectStyle, sample } from "../src/core/library.ts";
test("跨八款与隐藏自定义模块", () => {
  for (const id of ["classic", "minimal", "academic"]) {
    const p = create(id);
    const a = section("custom", "私密哨兵");
    a.hidden = true;
    p.doc.sections.push(a);
    p.doc.profile.photo = "img";
    p.assets.img = "data:image/png;base64,AAAA";
    const before = structuredClone(p.doc);
    for (const x of catalog) {
      applyTemplate(p, x.template.id);
      assert.deepEqual({ ...p.doc, templateId: id }, before);
      assert.equal(track(p, a), "main");
      assert.doesNotMatch(
        JSON.stringify(projectStyle(p, "匿名")),
        /私密哨兵|data:image|@example|Sunday|昔涟/,
      );
    }
  }
});
test("九份虚构履历隔离，空白创建与跨模板切换不注入示例", () => {
  const identities = new Set<string>();
  for (const {
    template: { id },
  } of catalog) {
    const blank = create(id, true).doc;
    assert.equal(blank.profile.name, "");
    assert.equal(blank.sections.length, 0);
    const p = create(id);
    identities.add(p.doc.profile.name);
    assert.match(p.doc.profile.contact, /example\.invalid/);
    assert.doesNotMatch(JSON.stringify(p), /清源大学|OOC/);
    if (id === "minimal")
      assert.doesNotMatch(JSON.stringify(p.doc.sections), /[一-龥]/);
    const original = structuredClone(p.doc);
    for (const r of catalog) {
      applyTemplate(p, r.template.id);
      assert.deepEqual(p.doc.profile, original.profile);
      assert.deepEqual(p.doc.sections, original.sections);
    }
    const preview = sample(projectStyle(p, "测试")).doc;
    assert.equal(preview.profile.name, "昔涟");
    assert.match(JSON.stringify(preview.sections), /数字人文/);
    identities.add(preview.profile.name);
  }
  assert.equal(identities.size, 9);
});

import { imageSize } from "../src/imageSize.ts";
test("图片解码前检查尺寸和格式", () => {
  const header = Uint8Array.from([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 1, 0, 0,
    0, 1, 0,
  ]);
  assert.deepEqual(imageSize(header, 65536), { width: 256, height: 256 });
  assert.throws(() => imageSize(header, 65535));
  assert.throws(() => imageSize(header.slice(0, 20), 65536));
  assert.throws(() =>
    imageSize(new Uint8Array([255, 216, 255, 225, 0, 0]), 65536),
  );
});
