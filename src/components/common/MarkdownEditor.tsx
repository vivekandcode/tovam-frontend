import { useEffect, useId, useRef, useState } from 'react';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  CheckSquare,
  Code,
  Code2,
  Eye,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Strikethrough,
} from 'lucide-react';
import { Markdown, type MarkdownStorage } from 'tiptap-markdown';
import { Button } from './Button';
import { FormField } from './FormField';
import { Input } from './Input';
import { Modal } from './Modal';

export interface MarkdownEditorProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  maxLength?: number;
  rows?: number;
  id?: string;
}

type EditorMode = 'visual' | 'raw';

function getEditorMarkdown(editor: { storage: unknown }): string {
  const storage = editor.storage as { markdown?: MarkdownStorage };
  return storage.markdown?.getMarkdown() ?? '';
}

export function MarkdownEditor({
  label,
  value,
  onChange,
  onBlur,
  placeholder = 'Write your description here... (use # for headings, - [ ] for checkboxes)',
  error,
  hint,
  required,
  maxLength,
  rows = 10,
  id,
}: MarkdownEditorProps) {
  const generatedId = useId();
  const editorId = id ?? generatedId;
  const rawTextareaRef = useRef<HTMLTextAreaElement>(null);
  const lastEmittedRef = useRef<string>(value);
  const [mode, setMode] = useState<EditorMode>('visual');
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');
  const [linkUrlError, setLinkUrlError] = useState<string | undefined>(undefined);
  const savedSelectionRef = useRef<{ from: number; to: number; selectedText: string }>({
    from: 0,
    to: 0,
    selectedText: '',
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
      }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder }),
      Markdown.configure({
        html: false,
        tightLists: true,
        breaks: true,
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content: value || '',
    onUpdate: ({ editor: currentEditor }) => {
      const md = getEditorMarkdown(currentEditor);
      const clamped =
        typeof maxLength === 'number' && md.length > maxLength
          ? md.slice(0, maxLength)
          : md;
      lastEmittedRef.current = clamped;
      onChange(clamped);
    },
    onBlur: () => {
      onBlur?.();
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmittedRef.current) return;
    const currentMd = getEditorMarkdown(editor);
    if (value !== currentMd) {
      lastEmittedRef.current = value;
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [editor, value]);

  function applyRawChange(
    nextValue: string,
    selectionStart: number,
    selectionEnd: number,
  ) {
    const clamped =
      typeof maxLength === 'number' ? nextValue.slice(0, maxLength) : nextValue;
    onChange(clamped);
    requestAnimationFrame(() => {
      const el = rawTextareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(
        Math.min(selectionStart, clamped.length),
        Math.min(selectionEnd, clamped.length),
      );
    });
  }

  function wrapRawSelection(prefix: string, suffix: string, fallbackText: string) {
    const el = rawTextareaRef.current;
    if (!el) {
      applyRawChange(
        `${value}${prefix}${fallbackText}${suffix}`,
        value.length + prefix.length,
        value.length + prefix.length + fallbackText.length,
      );
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const inner = selected || fallbackText;
    const nextValue = `${value.slice(0, start)}${prefix}${inner}${suffix}${value.slice(end)}`;
    applyRawChange(
      nextValue,
      start + prefix.length,
      start + prefix.length + inner.length,
    );
  }

  function prefixRawLine(prefix: string, fallbackText: string) {
    const el = rawTextareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const nextNewline = value.indexOf('\n', end);
    const lineEnd = nextNewline === -1 ? value.length : nextNewline;
    const block = value.slice(lineStart, lineEnd);

    if (!block) {
      const inserted = `${prefix}${fallbackText}`;
      const nextValue = `${value.slice(0, lineStart)}${inserted}${value.slice(lineEnd)}`;
      applyRawChange(
        nextValue,
        lineStart + prefix.length,
        lineStart + inserted.length,
      );
      return;
    }

    const lines = block.split('\n');
    const allHavePrefix = lines.every((line) => line.startsWith(prefix));
    const updatedBlock = lines
      .map((line) =>
        allHavePrefix ? line.slice(prefix.length) : `${prefix}${line}`,
      )
      .join('\n');
    const nextValue = `${value.slice(0, lineStart)}${updatedBlock}${value.slice(lineEnd)}`;
    applyRawChange(nextValue, lineStart, lineStart + updatedBlock.length);
  }

  function handleLinkClick() {
    setLinkUrlError(undefined);
    if (mode === 'raw') {
      const el = rawTextareaRef.current;
      const start = el?.selectionStart ?? value.length;
      const end = el?.selectionEnd ?? value.length;
      const selected = value.slice(start, end);
      savedSelectionRef.current = { from: start, to: end, selectedText: selected };
      setLinkText(selected);
      setLinkUrl('https://');
      setLinkModalOpen(true);
      return;
    }
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, ' ');
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    savedSelectionRef.current = { from, to, selectedText: selected };
    setLinkText(selected);
    setLinkUrl(previousUrl ?? 'https://');
    setLinkModalOpen(true);
  }

  function handleLinkSubmit() {
    const trimmedUrl = linkUrl.trim();
    if (!trimmedUrl) {
      setLinkUrlError('Please enter a URL');
      return;
    }

    const { from, to, selectedText } = savedSelectionRef.current;
    const resolvedText = linkText.trim() || trimmedUrl;

    if (mode === 'raw') {
      const snippet = `[${resolvedText}](${trimmedUrl})`;
      const nextValue = `${value.slice(0, from)}${snippet}${value.slice(to)}`;
      setLinkModalOpen(false);
      applyRawChange(nextValue, from + snippet.length, from + snippet.length);
      return;
    }

    if (!editor) return;
    setLinkModalOpen(false);

    requestAnimationFrame(() => {
      const docSize = editor.state.doc.content.size;
      const safeFrom = Math.max(0, Math.min(from, docSize));
      const safeTo = Math.max(safeFrom, Math.min(to, docSize));

      if (selectedText && resolvedText === selectedText && safeTo > safeFrom) {
        editor
          .chain()
          .focus()
          .setTextSelection({ from: safeFrom, to: safeTo })
          .setLink({ href: trimmedUrl })
          .run();
      } else {
        const linkNode = {
          type: 'text',
          text: resolvedText,
          marks: [{ type: 'link', attrs: { href: trimmedUrl } }],
        };
        if (safeFrom >= 1) {
          editor
            .chain()
            .focus()
            .insertContentAt({ from: safeFrom, to: safeTo }, linkNode)
            .run();
        } else {
          editor.chain().focus('end').insertContent(linkNode).run();
        }
      }
    });
  }

  function handleRemoveLink() {
    const { from, to } = savedSelectionRef.current;
    setLinkModalOpen(false);
    if (mode === 'visual' && editor) {
      editor.chain().focus().setTextSelection({ from, to }).extendMarkRange('link').unsetLink().run();
    }
  }

  const toolbarButtons = [
    {
      label: 'Heading 1',
      icon: <Heading1 size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('heading', { level: 1 })),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleHeading({ level: 1 }).run()
          : prefixRawLine('# ', 'Heading 1'),
    },
    {
      label: 'Heading 2',
      icon: <Heading2 size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('heading', { level: 2 })),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleHeading({ level: 2 }).run()
          : prefixRawLine('## ', 'Heading 2'),
    },
    {
      label: 'Heading 3',
      icon: <Heading3 size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('heading', { level: 3 })),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleHeading({ level: 3 }).run()
          : prefixRawLine('### ', 'Heading 3'),
    },
    {
      label: 'Bold',
      icon: <Bold size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('bold')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleBold().run()
          : wrapRawSelection('**', '**', 'bold text'),
    },
    {
      label: 'Italic',
      icon: <Italic size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('italic')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleItalic().run()
          : wrapRawSelection('*', '*', 'italic text'),
    },
    {
      label: 'Strikethrough',
      icon: <Strikethrough size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('strike')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleStrike().run()
          : wrapRawSelection('~~', '~~', 'strikethrough'),
    },
    {
      label: 'Inline code',
      icon: <Code size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('code')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleCode().run()
          : wrapRawSelection('`', '`', 'code'),
    },
    {
      label: 'Bullet list',
      icon: <List size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('bulletList')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleBulletList().run()
          : prefixRawLine('- ', 'List item'),
    },
    {
      label: 'Numbered list',
      icon: <ListOrdered size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('orderedList')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleOrderedList().run()
          : prefixRawLine('1. ', 'List item'),
    },
    {
      label: 'Task checkbox',
      icon: <CheckSquare size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('taskList')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleTaskList().run()
          : prefixRawLine('- [ ] ', 'Todo item'),
    },
    {
      label: 'Blockquote',
      icon: <Quote size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('blockquote')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleBlockquote().run()
          : prefixRawLine('> ', 'Quote'),
    },
    {
      label: 'Code block',
      icon: <FileCode2 size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('codeBlock')),
      onClick: () =>
        mode === 'visual'
          ? editor?.chain().focus().toggleCodeBlock().run()
          : wrapRawSelection('\n```\n', '\n```\n', 'code'),
    },
    {
      label: 'Link',
      icon: <LinkIcon size={15} />,
      active: mode === 'visual' && Boolean(editor?.isActive('link')),
      onClick: handleLinkClick,
    },
  ];

  return (
    <FormField
      label={label}
      id={editorId}
      error={error}
      helperText={hint}
      required={required}
    >
      <div
        className={`overflow-hidden rounded-xl border bg-surface-input transition focus-within:ring-2 ${
          error
            ? 'border-rose-400/60 focus-within:border-rose-400 focus-within:ring-rose-400/20'
            : 'border-border focus-within:border-primary/60 focus-within:ring-primary/20'
        }`}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-hover/70 px-2.5 py-2">
          <div
            className="flex flex-wrap items-center gap-1"
            role="toolbar"
            aria-label="Rich text formatting"
          >
            {toolbarButtons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                aria-pressed={btn.active}
                onClick={btn.onClick}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  btn.active
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:bg-surface-card hover:text-text'
                }`}
              >
                {btn.icon}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-card p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('visual')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                mode === 'visual'
                  ? 'bg-primary text-white'
                  : 'text-text-secondary hover:text-text'
              }`}
            >
              <Eye size={12} />
              Visual
            </button>
            <button
              type="button"
              onClick={() => setMode('raw')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                mode === 'raw'
                  ? 'bg-primary text-white'
                  : 'text-text-secondary hover:text-text'
              }`}
            >
              <Code2 size={12} />
              Raw
            </button>
          </div>
        </div>

        {/* Visual (Default) or Raw Markdown Pane */}
        {mode === 'visual' ? (
          <div
            className="tiptap-editor cursor-text px-3.5 py-3"
            onClick={() => editor?.commands.focus()}
          >
            <EditorContent id={editorId} editor={editor} />
          </div>
        ) : (
          <textarea
            ref={rawTextareaRef}
            id={editorId}
            rows={rows}
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
            className="w-full resize-y bg-transparent px-3.5 py-2.5 font-mono text-sm leading-relaxed text-text placeholder:text-text-muted focus:outline-none"
          />
        )}

        <div className="flex items-center justify-between border-t border-border bg-surface-hover/40 px-3 py-1.5 text-[11px] text-text-muted">
          <span>
            {mode === 'visual'
              ? 'Visual Markdown editor — click checkboxes directly or type #, **, - [ ]'
              : 'Raw Markdown mode — synced with Visual editor'}
          </span>
          {typeof maxLength === 'number' && (
            <span>
              {value.length}/{maxLength}
            </span>
          )}
        </div>
      </div>

      <Modal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title="Insert link"
        description="Add a hyperlink to your description."
        size="md"
      >
        <div
          className="space-y-4"
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.stopPropagation();
              handleLinkSubmit();
            }
          }}
        >
          <Input
            label="Link text"
            placeholder="Text to display (optional)"
            value={linkText}
            onChange={(event) => setLinkText(event.target.value)}
          />
          <Input
            label="URL"
            required
            autoFocus
            placeholder="https://example.com"
            value={linkUrl}
            error={linkUrlError}
            onChange={(event) => {
              setLinkUrl(event.target.value);
              if (linkUrlError) setLinkUrlError(undefined);
            }}
          />
          <div className="flex items-center justify-between gap-2 pt-2">
            {mode === 'visual' && editor?.isActive('link') ? (
              <Button type="button" variant="ghost" size="sm" onClick={handleRemoveLink}>
                Remove link
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setLinkModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={handleLinkSubmit}>
                Apply link
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </FormField>
  );
}
