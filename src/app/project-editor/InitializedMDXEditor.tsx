"use client";
import type { ForwardedRef } from "react";
import {
  MDXEditor,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  markdownShortcutPlugin,
  toolbarPlugin,
  UndoRedo,
  BoldItalicUnderlineToggles,
  BlockTypeSelect,
  ListsToggle,
  InsertThematicBreak,
  InsertTable,
  CreateLink,
  type MDXEditorMethods,
  type MDXEditorProps,
  codeBlockPlugin
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import "./markdown.css";
import { initMermaid, MermaidCodeEditorDescriptor } from "./mermaid";
import React from "react";
// import "./mdxeditor-dark.css";

initMermaid();

export default function InitializedMDXEditor({
  editorRef,
  ...props
}: { editorRef: ForwardedRef<MDXEditorMethods> | null } & MDXEditorProps) {
  return (
    <MDXEditor
      plugins={[
        headingsPlugin(),
        listsPlugin(),
        quotePlugin(),
        thematicBreakPlugin(),
        markdownShortcutPlugin(),
        toolbarPlugin({
          toolbarContents: () => (
            <>
              <UndoRedo />
              <BoldItalicUnderlineToggles />
              <BlockTypeSelect />
              <ListsToggle />
              <InsertThematicBreak />
              <InsertTable />
              <CreateLink />
            </>
          ),
        }),
        codeBlockPlugin({ codeBlockEditorDescriptors: [MermaidCodeEditorDescriptor] })
      ]}
      {...props}
      ref={editorRef}
    />
  );
} 