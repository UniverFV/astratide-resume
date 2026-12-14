import { pageExtension } from "./Pages";
import { useEffect, useLayoutEffect, useRef } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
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
const active = create<{ editor: Editor | null }>(() => ({ editor: null }));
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
      onFocus={() => active.setState({ editor: null })}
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
      FontSize,
      TextAlign.configure({ types: ["paragraph"] }),
    ],
    content: clean(value),
    editorProps: {
      transformPastedHTML: clean,
      attributes: { "aria-label": "正文" },
    },
    onFocus: ({ editor }) => active.setState({ editor }),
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
  const e = active((s) => s.editor);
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
    [
      "清除格式",
      Eraser,
      (e) => e.chain().focus().unsetAllMarks().clearNodes().run(),
    ],
  ];
  return (
    <fieldset
      className="tools"
      disabled={!e || e.isDestroyed}
      title="点击经历正文后设置局部格式"
    >
      {actions.map(([title, I, fn]) => (
        <button
          key={title}
          title={title}
          onMouseDown={(ev) => ev.preventDefault()}
          onClick={() => e && fn(e)}
        >
          <I />
        </button>
      ))}
      <input
        type="color"
        title="文字颜色"
        onChange={(ev) => e?.chain().focus().setColor(ev.target.value).run()}
      />
      <select
        title="局部字号"
        value=""
        onChange={(ev) =>
          e
            ?.chain()
            .focus()
            .setFontSize(ev.target.value + "pt")
            .run()
        }
      >
        <option value="" disabled>
          字号
        </option>
        {[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32].map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </fieldset>
  );
}
