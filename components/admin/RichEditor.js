'use client';
// The visual editor for article text. Reads and writes Markdown, which is how posts are stored.
import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown } from 'tiptap-markdown';
import { Icon, useUI } from './ui';

export default function RichEditor({ value, onChange, onPhoto, placeholder = 'Start writing…', minimal = false }) {
  const { toast } = useUI();
  const fileRef = useRef(null);
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener', target: null } }, codeBlock: false, code: false, strike: false, underline: false }),
      Image.configure({ allowBase64: true, inline: false }),
      Placeholder.configure({ placeholder }),
      Markdown.configure({ html: false, tightLists: true, linkify: true, breaks: false, transformPastedText: true, transformCopiedText: true }),
    ],
    content: value || '',
    onUpdate: ({ editor: e }) => onChange(e.storage.markdown.getMarkdown()),
  });

  useEffect(() => () => editor?.destroy(), [editor]);
  if (!editor) return <div className="pa-rte"><div className="pa-rte-content"><div className="pa-skel" style={{ height: 300 }} /></div></div>;

  const btn = (label, icon, active, run, disabled) => (
    <button type="button" title={label} aria-label={label} aria-pressed={active ? 'true' : 'false'} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={run}>{icon}</button>
  );
  const setLink = () => {
    const prev = editor.getAttributes('link').href || '';
    const url = window.prompt('Link address (leave empty to remove the link)', prev || 'https://');
    if (url === null) return;
    if (!url.trim() || url.trim() === 'https://') { editor.chain().focus().extendMarkRange('link').unsetLink().run(); return; }
    const href = /^(https?:|mailto:|tel:|\/|#)/.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    if (editor.state.selection.empty && !editor.isActive('link')) {
      editor.chain().focus().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
  };
  const pickPhoto = async (file) => {
    if (!file) return;
    try {
      const { src } = await onPhoto(file);
      const alt = window.prompt('Describe this photo for people using screen readers (optional)', '') || '';
      editor.chain().focus().setImage({ src, alt }).run();
    } catch (e) { toast(e.message, 'bad'); }
  };
  const editAlt = () => {
    const cur = editor.getAttributes('image').alt || '';
    const alt = window.prompt('Photo description', cur);
    if (alt !== null) editor.chain().focus().updateAttributes('image', { alt }).run();
  };

  return (
    <div className="pa-rte">
      <div className="pa-rte-bar" role="toolbar" aria-label="Formatting">
        {btn('Heading', <span style={{ fontSize: 13 }}>H2</span>, editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
        {btn('Subheading', <span style={{ fontSize: 13 }}>H3</span>, editor.isActive('heading', { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run())}
        <span className="sep" />
        {btn('Bold', <Icon name="bold" />, editor.isActive('bold'), () => editor.chain().focus().toggleBold().run())}
        {btn('Italic', <Icon name="italic" />, editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run())}
        {btn('Link', <Icon name="link" />, editor.isActive('link'), setLink)}
        <span className="sep" />
        {btn('Bulleted list', <Icon name="ul" />, editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run())}
        {btn('Numbered list', <Icon name="ol" />, editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run())}
        {minimal ? null : btn('Quote', <Icon name="quote" />, editor.isActive('blockquote'), () => editor.chain().focus().toggleBlockquote().run())}
        {minimal ? null : <>
          <span className="sep" />
          {btn('Add a photo', <Icon name="image" />, false, () => fileRef.current?.click())}
          {editor.isActive('image') ? btn('Photo description', <span style={{ fontSize: 12 }}>Alt</span>, false, editAlt) : null}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
        </>}
        <span className="sep" />
        {btn('Undo', <Icon name="undo" />, false, () => editor.chain().focus().undo().run(), !editor.can().undo())}
        {btn('Redo', <Icon name="redo" />, false, () => editor.chain().focus().redo().run(), !editor.can().redo())}
      </div>
      <div className="pa-rte-content"
        onDragOver={(e) => { if (!minimal && e.dataTransfer?.types?.includes('Files')) e.preventDefault(); }}
        onDrop={(e) => { if (minimal) return; const f = e.dataTransfer?.files?.[0]; if (f && f.type.startsWith('image/')) { e.preventDefault(); pickPhoto(f); } }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
