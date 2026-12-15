import { pageExtension } from "./Pages";
import { useEffect, useLayoutEffect, useRef } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { edit, useFile } from "./store";
import { cn, en, type Local } from "./core/model";
import { target } from "./format";
import { useState } from "react";
import {
  FontFamily,
  Color,
  FontSize,
  TextStyle,
} from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import { clean, url } from "./safety";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Link2,
  Eraser,
} from "lucide-react";
import { create } from "zustand";
const active = create<{ editor: Editor | null; node?: HTMLElement }>(() => ({
  editor: null,
}));
export function activate(node: HTMLElement) {
  active.setState({ editor: null, node });
}
type Props = { value: string; change: (v: string, separate?: boolean) => void };
export function Plain({ value, change, hint }: { hint: string } & Props) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (el.textContent !== value) el.textContent = value;
  }, [value]);
  return (
    <div
      ref={ref}
      onFocus={(ev) =>
        active.setState({ editor: null, node: ev.currentTarget })
      }
      role="textbox"
      aria-label={hint}
      data-hint={hint}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      onInput={(e) => change(e.currentTarget.textContent ?? "")}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) e.preventDefault();
      }}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand(
          "insertText",
          false,
          e.clipboardData.getData("text/plain").replace(/\r?\n/g, " "),
        );
      }}
    />
  );
}
export function Rich({ value, change }: Props) {
  const fn = useRef(change);
  fn.current = change;
  const previous = useRef(value);
  const editor = useEditor({
    extensions: [
      pageExtension,
      StarterKit.configure({
        undoRedo: false,
        heading: false,
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        link: {
          openOnClick: false,
          autolink: false,
          linkOnPaste: false,
          isAllowedUri: (href) => url.test(href),
        },
      }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      TextAlign.configure({ types: ["paragraph"] }),
    ],
    content: clean(value),
    editorProps: {
      transformPastedHTML: clean,
      attributes: { "aria-label": "正文" },
    },
    onFocus: ({ editor }) => active.setState({ editor, node: editor.view.dom }),
    onUpdate: ({ editor, transaction }) => {
      previous.current = editor.getHTML();
      const delta =
        transaction.doc.content.size - transaction.before.content.size;
      fn.current(
        previous.current,
        Math.abs(delta) > 4 || delta === 0 || !!transaction.getMeta("paste"),
      );
    },
    shouldRerenderOnTransaction: false,
  });
  useLayoutEffect(() => {
    if (editor && value !== previous.current) {
      previous.current = value;
      const pos = editor.state.selection.from;
      editor.commands.setContent(clean(value), { emitUpdate: false });
      editor.commands.setTextSelection(
        Math.min(pos, editor.state.doc.content.size - 1),
      );
    }
  }, [value, editor]);
  useEffect(
    () => () => {
      if (active.getState().editor === editor)
        active.setState({ editor: null });
    },
    [editor],
  );
  return <EditorContent editor={editor} />;
}
export function Tools() {
  const { editor: e, node } = active(),
    { p, selected } = useFile();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!e || e.isDestroyed) return;
    const update = () => {
      if (!e.view.composing) tick((i) => i + 1);
    };
    e.on("selectionUpdate", update);
    e.on("transaction", update);
    return () => {
      e.off("selectionUpdate", update);
      e.off("transaction", update);
    };
  }, [e]);
  const section =
    node?.closest<HTMLElement>("[data-mobile-section]")?.dataset
      .mobileSection ??
    node?.closest<HTMLElement>("[data-section]")?.dataset.section;
  const valid =
    node?.isConnected &&
    p &&
    (section
      ? section === selected
      : selected ===
        "profile:" + node.closest<HTMLElement>("[data-info]")?.dataset.info);
  const local = valid ? target(p, node) : undefined;
  const rich = !!local && e && !e.isDestroyed ? e : null;
  const range = rich && !rich.state.selection.empty ? rich : null;
  const [css, setCss] = useState<CSSStyleDeclaration>();
  useLayoutEffect(() => {
    setCss(
      valid
        ? getComputedStyle(
            node.dataset.mobileField
              ? (document.querySelector(
                  '[data-field="' + CSS.escape(node.dataset.mobileField) + '"]',
                ) ?? node)
              : node,
          )
        : undefined,
    );
  }, [node, p, valid]);
  function set(patch: Local) {
    if (local && node)
      edit((q) => {
        const obj = target(q, node, true);
        if (obj) Object.assign(obj, patch);
      });
  }
  const name = range
    ? "正文选区"
    : (node?.getAttribute("aria-label") ?? "字段");
  const marks = ["bold", "italic", "underline", "strike"] as const;
  const flags = [
    Number(css?.fontWeight) >= 600,
    css?.fontStyle === "italic",
    local?.underline ?? css?.textDecorationLine.includes("underline"),
    local?.strike ?? css?.textDecorationLine.includes("line-through"),
  ];
  const attrs = range?.getAttributes("textStyle");
  const family = String(attrs?.fontFamily || css?.fontFamily || "").replaceAll(
    '"',
    "",
  );
  const selectedFonts = {
    cn: cn.find((x) => family.includes(x)),
    en: en.find((x) => family.includes(x)),
  };
  const rgb = String(attrs?.color || css?.color || "").match(/\d+/g);
  const ink = /^#[a-f0-9]{6}$/i.test(attrs?.color)
    ? attrs?.color
    : rgb?.length === 3
      ? "#" + rgb.map((v) => Number(v).toString(16).padStart(2, "0")).join("")
      : (local?.ink ?? "#000000");
  const pt =
    parseFloat(attrs?.fontSize) *
      (String(attrs?.fontSize).endsWith("px") ? 0.75 : 1) ||
    Math.round(parseFloat(css?.fontSize || "0") * 0.75 * 10) / 10;
  let mixed = false;
  if (range) {
    const styles = new Set<string>();
    range.state.doc.nodesBetween(
      range.state.selection.from,
      range.state.selection.to,
      (n) => {
        if (n.isText) styles.add(JSON.stringify(n.marks));
      },
    );
    mixed = styles.size > 1;
  }

  const actions: [string, typeof Bold, (e: Editor) => unknown][] = [
    ["加粗", Bold, (e) => e.chain().focus().toggleBold().run()],
    ["斜体", Italic, (e) => e.chain().focus().toggleItalic().run()],
    ["下划线", Underline, (e) => e.chain().focus().toggleUnderline().run()],
    ["删除线", Strikethrough, (e) => e.chain().focus().toggleStrike().run()],
    ["靠左", AlignLeft, (e) => e.chain().focus().setTextAlign("left").run()],
    [
      "居中",
      AlignCenter,
      (e) => e.chain().focus().setTextAlign("center").run(),
    ],
    ["靠右", AlignRight, (e) => e.chain().focus().setTextAlign("right").run()],
    ["项目符号", List, (e) => e.chain().focus().toggleBulletList().run()],
    ["编号", ListOrdered, (e) => e.chain().focus().toggleOrderedList().run()],
    [
      "链接",
      Link2,
      (e) => {
        const v = prompt(
          "输入 https://、mailto: 或 tel: 链接，留空取消链接",
          e.getAttributes("link").href ?? "",
        );
        if (v === null) return;
        if (!v)
          return e.chain().focus().extendMarkRange("link").unsetLink().run();
        if (url.test(v)) return e.chain().focus().setLink({ href: v }).run();
        alert("链接格式不支持");
      },
    ],
    ["清除格式", Eraser, (e) => e.chain().focus().unsetAllMarks().run()],
  ];
  return (
    <fieldset className="tools" disabled={!local}>
      <small>
        {!local
          ? "请选择需要调整的字段或文字。"
          : name +
            " · " +
            (mixed
              ? "混合"
              : range
                ? "选区"
                : Object.keys(local).some(
                      (k) =>
                        [
                          "cn",
                          "en",
                          "size",
                          "ink",
                          "bold",
                          "italic",
                          "strike",
                          "underline",
                          "align",
                        ].includes(k) && local[k as keyof Local] != null,
                    )
                  ? "局部"
                  : "继承")}
      </small>
      {(["cn", "en"] as const).map((lang) => (
        <select
          key={lang}
          title={lang === "cn" ? "局部中文字体" : "局部西文字体"}
          value={mixed ? "" : (selectedFonts[lang] ?? "")}
          onChange={(ev) => {
            const v = ev.target.value;
            if (!range) set({ [lang]: v || undefined });
            else {
              const f = {
                en: "var(--en)",
                cn: "var(--cn)",
                ...Object.fromEntries(
                  String(attrs?.fontFamily ?? "")
                    .split(",")
                    .map((x) => x.trim())
                    .map((x) => [
                      x === "var(--cn)" ||
                      cn.some((n) => n === x.replaceAll('"', ""))
                        ? "cn"
                        : "en",
                      x || "var(--en)",
                    ]),
                ),
                [lang]: v || "var(--" + lang + ")",
              };
              range
                .chain()
                .focus()
                .setFontFamily(f.en + ", " + f.cn)
                .run();
            }
          }}
        >
          <option value="">
            {mixed ? "混合" : lang === "cn" ? "中文" : "西文"}
          </option>
          {(lang === "cn" ? cn : en).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ))}
      <select
        title="局部字号"
        value={mixed ? "" : pt || ""}
        onChange={(ev) =>
          range
            ? range
                .chain()
                .focus()
                .setFontSize(ev.target.value + "pt")
                .run()
            : set({ size: +ev.target.value })
        }
      >
        <option value="" disabled>
          {mixed ? "混合" : "字号"}
        </option>
        {[
          ...new Set([
            8,
            9,
            10,
            11,
            12,
            14,
            16,
            18,
            20,
            24,
            28,
            32,
            36,
            ...(pt ? [pt] : []),
          ]),
        ]
          .sort((a, b) => a - b)
          .map((n) => (
            <option
              key={n}
              value={n}
              disabled={n < 8 || n > 36 || !Number.isInteger(n)}
            >
              {n}
            </option>
          ))}
      </select>
      <input
        type="color"
        title="文字颜色"
        value={ink}
        onChange={(ev) =>
          range
            ? range.chain().focus().setColor(ev.target.value).run()
            : set({ ink: ev.target.value })
        }
      />
      {actions.map(([title, I, fn], i) => {
        const align = (["left", "center", "right"] as const)[i - 4];
        const on =
          i < 4
            ? range
              ? range.isActive(marks[i])
              : flags[i]
            : align
              ? (rich?.getAttributes("paragraph").textAlign ||
                  css?.textAlign) === align
              : false;
        return (
          <button
            key={title}
            title={title}
            disabled={!rich && i >= 7 && i <= 9}
            aria-pressed={mixed && i < 4 ? "mixed" : !!on}
            onMouseDown={(ev) => ev.preventDefault()}
            onClick={() => {
              if (rich && (range || (i >= 4 && i <= 9))) {
                fn(rich);
                return;
              }
              if (i < 4) set({ [marks[i]]: !on });
              else if (align) set({ align });
              else
                set({
                  bold: undefined,
                  italic: undefined,
                  underline: undefined,
                  strike: undefined,
                  align: undefined,
                  size: undefined,
                  ink: undefined,
                  cn: undefined,
                  en: undefined,
                });
            }}
          >
            <I />
          </button>
        );
      })}
    </fieldset>
  );
}
