import React, { useRef, useEffect } from "react";
import { ForwardRefEditor } from "./ForwardRefEditor";
import type { MDXEditorMethods } from "@mdxeditor/editor";

interface MarkdownMdxEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

const MarkdownEditor: React.FC<MarkdownMdxEditorProps> = ({ value, onChange, className }) => {
  const editorRef = useRef<MDXEditorMethods>(null);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.setMarkdown(value);
    }
  }, [value, editorRef]);

  return (
    <ForwardRefEditor
      ref={editorRef}
      markdown={value}
      onChange={onChange}
      placeholder="Write in Markdown or use the toolbar..."
      className={`h-full blog-markdown ${className || ''}`}
    />
  );
};

export default MarkdownEditor; 