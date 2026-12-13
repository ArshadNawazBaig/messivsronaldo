"use client";
import { useState } from "react";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState, type NodeViewProps } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { Bold, Italic, Underline, Strikethrough, List, ListOrdered, Quote, Link2, ImagePlus, Undo2, Redo2, Table2, Minus, Code, X } from "lucide-react";
import { safeImage, safeLink, type RichNode } from "@/lib/blog/model";
import { ArticleImage } from "../blog/article-image";
import { ImageLinkForm } from "./blog-image-form";
import styles from "./blog.module.css";

function EditorImageView({ node }: NodeViewProps) {
  const { src, alt, title } = node.attrs;
  return <NodeViewWrapper data-drag-handle="">
    <ArticleImage src={typeof src === "string" && safeImage(src) ? src : ""} alt={alt ?? ""} title={title ?? undefined} />
  </NodeViewWrapper>;
}

// Keep original links in the document even when a preview shows the fallback.
const EditorImage = Image.extend({
  addNodeView: () => ReactNodeViewRenderer(EditorImageView),
});

export function BlogRichEditor({ initial, onChange, disabled }: { initial: RichNode; onChange: (body: RichNode) => void; disabled: boolean }) {
  const [panel, setPanel] = useState<"link" | "image" | "edit-image" | null>(null); const [href, setHref] = useState(""); const [error, setError] = useState("");
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, defaultProtocol: "https" } }), EditorImage.configure({ allowBase64: false, HTMLAttributes: { referrerpolicy: "no-referrer" } }), TableKit.configure({ table: { resizable: false } })],
    content: initial, immediatelyRender: false,
    editorProps: { attributes: { role: "textbox", "aria-label": "Article body", "aria-multiline": "true", spellcheck: "true" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichNode),
  });
  const observedSelection = useEditorState({ editor, selector: ({ editor }) => editor ? ({ bold: editor.isActive("bold"), italic: editor.isActive("italic"), underline: editor.isActive("underline"), strike: editor.isActive("strike"), bulletList: editor.isActive("bulletList"), orderedList: editor.isActive("orderedList"), blockquote: editor.isActive("blockquote"), codeBlock: editor.isActive("codeBlock"), link: editor.isActive("link"), image: editor.isActive("image"), table: editor.isActive("table"), heading: editor.isActive("heading") ? String(editor.getAttributes("heading").level) : "paragraph", undo: editor.can().undo(), redo: editor.can().redo() }) : null });
  const selection = observedSelection ?? { bold: false, italic: false, underline: false, strike: false, bulletList: false, orderedList: false, blockquote: false, codeBlock: false, link: false, image: false, table: false, heading: "paragraph", undo: false, redo: false };
  if (!editor) return <p role="status">Loading editor…</p>;
  const image = panel === "edit-image" ? editor.getAttributes("image") : null;
  const buttons = [
    { label: "Bold", Icon: Bold, active: selection.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", Icon: Italic, active: selection.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Underline", Icon: Underline, active: selection.underline, run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "Strikethrough", Icon: Strikethrough, active: selection.strike, run: () => editor.chain().focus().toggleStrike().run() },
    { label: "Bullet list", Icon: List, active: selection.bulletList, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", Icon: ListOrdered, active: selection.orderedList, run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Quote", Icon: Quote, active: selection.blockquote, run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "Code block", Icon: Code, active: selection.codeBlock, run: () => editor.chain().focus().toggleCodeBlock().run() },
    { label: "Add or edit link", Icon: Link2, active: selection.link, run: () => { setHref(editor.getAttributes("link").href ?? "https://"); setError(""); setPanel("link"); } },
    { label: "Insert image", Icon: ImagePlus, active: false, run: () => setPanel("image") },
    { label: "Insert table", Icon: Table2, active: selection.table, run: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { label: "Divider", Icon: Minus, active: false, run: () => editor.chain().focus().setHorizontalRule().run() },
  ];
  return <div className={styles.editor}>
    <fieldset disabled={disabled} className={styles.editorControls}>
      <div className={styles.toolbar} role="group" aria-label="Text formatting">
        <select aria-label="Text style" value={selection.heading} onChange={event => event.target.value === "paragraph" ? editor.chain().focus().setParagraph().run() : editor.chain().focus().toggleHeading({ level: Number(event.target.value) as 2 | 3 | 4 }).run()}><option value="paragraph">Paragraph</option><option value="2">Heading 2</option><option value="3">Heading 3</option><option value="4">Heading 4</option></select>
        {buttons.map(({ label, Icon, active, run }) => <button key={label} type="button" aria-label={label} title={label} aria-pressed={active} onClick={run}><Icon size={17}/></button>)}
        <button type="button" aria-label="Undo" title="Undo" disabled={!selection.undo} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={17}/></button>
        <button type="button" aria-label="Redo" title="Redo" disabled={!selection.redo} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={17}/></button>
      </div>
      {selection.table && <div className={styles.tableTools} role="group" aria-label="Table editing"><button type="button" onClick={() => editor.chain().focus().addRowAfter().run()}>Add row</button><button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()}>Add column</button><button type="button" onClick={() => editor.chain().focus().deleteRow().run()}>Delete row</button><button type="button" onClick={() => editor.chain().focus().deleteColumn().run()}>Delete column</button><button type="button" onClick={() => editor.chain().focus().deleteTable().run()}>Remove table</button></div>}
      {selection.image && <div className={styles.tableTools}><button type="button" onClick={() => setPanel("edit-image")}>Edit image link, description or caption</button><button type="button" onClick={() => editor.chain().focus().deleteSelection().run()}>Remove selected image</button></div>}
    </fieldset>
    {panel === "link" && <form className={styles.insertPanel} onSubmit={event => { event.preventDefault(); if (!safeLink(href.trim())) { setError("Enter a valid https://, http://, mailto: or /site link."); return; } editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run(); setPanel(null); }}><label className="admin-field">Link URL<input autoFocus value={href} onChange={event => setHref(event.target.value)} maxLength={2000}/></label>{error && <p role="alert">{error}</p>}<div className={styles.actions}><button className="admin-button primary" type="submit">Apply link</button><button className="admin-button" type="button" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setPanel(null); }}>Remove link</button><button className="admin-button" type="button" onClick={() => setPanel(null)}><X size={15}/> Cancel</button></div></form>}
    {(panel === "image" || panel === "edit-image") && <ImageLinkForm
      key={panel}
      disabled={disabled}
      initial={image && { path: image.src, alt: image.alt, caption: image.title }}
      onCancel={() => setPanel(null)}
      onInsert={({ path: src, alt, caption: title }) => {
        const chain = editor.chain().focus();
        if (image) chain.updateAttributes("image", { src, alt, title }).run();
        else chain.setImage({ src, alt, title }).run();
        setPanel(null);
      }}
    />}
    <div inert={disabled || undefined}><EditorContent editor={editor}/></div>
  </div>;
}
