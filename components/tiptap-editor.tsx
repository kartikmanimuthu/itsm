"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List, ListOrdered, Code } from "lucide-react";
import { cn } from "@/lib/utils";

interface TipTapEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function TipTapEditor({ value, onChange, placeholder }: TipTapEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit],
    content: value || `<p></p>`,
    onUpdate({ editor }) {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "min-h-[120px] px-3 py-2 text-sm focus:outline-none",
      },
    },
  });

  if (!editor) return null;

  return (
    <div className="rounded-md border focus-within:ring-1 focus-within:ring-ring">
      <div className="flex items-center gap-1 border-b px-2 py-1">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={cn("rounded p-1 hover:bg-muted", editor.isActive("bold") && "bg-muted")}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={cn("rounded p-1 hover:bg-muted", editor.isActive("italic") && "bg-muted")}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={cn("rounded p-1 hover:bg-muted", editor.isActive("bulletList") && "bg-muted")}
          title="Bullet list"
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={cn("rounded p-1 hover:bg-muted", editor.isActive("orderedList") && "bg-muted")}
          title="Ordered list"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={cn("rounded p-1 hover:bg-muted", editor.isActive("code") && "bg-muted")}
          title="Code"
        >
          <Code className="w-3.5 h-3.5" />
        </button>
      </div>
      <EditorContent editor={editor} />
      {!value && (
        <p className="pointer-events-none absolute px-3 py-2 text-sm text-muted-foreground">
          {placeholder}
        </p>
      )}
    </div>
  );
}
