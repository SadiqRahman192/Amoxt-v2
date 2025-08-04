import React from "react";
import mermaid from "mermaid";
import { Maximize, X, Edit, Eye } from "lucide-react";

export const MermaidPreview: React.FC<{ code: string }> = ({ code }) => {
  const inlineRef = React.useRef<HTMLDivElement>(null);
  const fullscreenRef = React.useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  // Render in inline view
  React.useEffect(() => {
    if (!isFullscreen && inlineRef.current) {
      inlineRef.current.innerHTML = `<div class=\"mermaid\">${code}</div>`;
      mermaid.contentLoaded();
    }
  }, [code, isFullscreen]);

  // Render in fullscreen view
  React.useEffect(() => {
    if (isFullscreen && fullscreenRef.current) {
      fullscreenRef.current.innerHTML = `<div class=\"mermaid\">${code}</div>`;
      mermaid.contentLoaded();
    }
  }, [code, isFullscreen]);

  return (
    <>
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          aria-label="Maximize Mermaid Graph"
          onClick={() => setIsFullscreen(true)}
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 2,
            background: 'rgba(255,255,255,0.7)',
            borderRadius: 8,
            padding: 4,
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Maximize size={18} />
        </button>
        <div ref={inlineRef} style={{ minHeight: 120, overflowX: 'auto' }} />
      </div>
      {isFullscreen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100vh',
            background: 'rgba(0,0,0,0.8)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={() => setIsFullscreen(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              padding: 24,
              maxWidth: '90vw',
              maxHeight: '90vh',
              overflow: 'auto',
              position: 'relative',
            }}
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close Fullscreen"
              onClick={() => setIsFullscreen(false)}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                zIndex: 2,
                background: 'rgba(0,0,0,0.1)',
                borderRadius: 8,
                padding: 4,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} />
            </button>
            <div ref={fullscreenRef} style={{ minHeight: 400, minWidth: 750 }} />
          </div>
        </div>
      )}
    </>
  );
};

import { useCodeBlockEditorContext, CodeBlockEditorDescriptor } from "@mdxeditor/editor";

export const MermaidCodeEditorDescriptor: CodeBlockEditorDescriptor = {
  match: (language) => language === 'mermaid' || language === 'mmd',
  priority: 0,
  Editor: (props) => {
    const cb = useCodeBlockEditorContext();
    const [code, setCode] = React.useState(props.code);
    const [isEditing, setIsEditing] = React.useState(false);

    const handleCodeChange = (newCode: string) => {
      setCode(newCode);
      cb.setCode(newCode);
    };

    return (
      <div onKeyDown={(e) => e.nativeEvent.stopImmediatePropagation()}>
        <div style={{ position: 'relative' }}>
          {/* Toggle button */}
          <button
            type="button"
            aria-label={isEditing ? "Preview Mermaid" : "Edit Mermaid"}
            onClick={() => setIsEditing(!isEditing)}
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 2,
              background: 'rgba(255,255,255,0.9)',
              borderRadius: 8,
              padding: 6,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            {isEditing ? <Eye size={16} /> : <Edit size={16} />}
          </button>

          {/* Content area */}
          <div style={{ paddingTop: 40 }}>
            {isEditing ? (
              // Text area for editing
              <textarea
                style={{
                  width: '100%',
                  minHeight: 200,
                  padding: 12,
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  fontFamily: 'monospace',
                  fontSize: 14,
                  resize: 'vertical',
                }}
                rows={10}
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="Enter your Mermaid diagram code here..."
              />
            ) : (
              // Graphical preview
              <MermaidPreview code={code} />
            )}
          </div>
        </div>
      </div>
    );
  }
};

export function initMermaid() {
  mermaid.initialize({
    startOnLoad: true,
    theme: "default",
    securityLevel: "loose",
    themeCSS: `
      g.classGroup rect {
        fill: #282a36;
        stroke: #6272a4;
      } 
      g.classGroup text {
        fill: #f8f8f2;
      }
      g.classGroup line {
        stroke: #f8f8f2;
        stroke-width: 0.5;
      }
      .classLabel .box {
        stroke: #21222c;
        stroke-width: 3;
        fill: #21222c;
        opacity: 1;
      }
      .classLabel .label {
        fill: #f1fa8c;
      }
      .relation {
        stroke: #ff79c6;
        stroke-width: 1;
      }
      #compositionStart, #compositionEnd {
        fill: #bd93f9;
        stroke: #bd93f9;
        stroke-width: 1;
      }
      #aggregationEnd, #aggregationStart {
        fill: #21222c;
        stroke: #50fa7b;
        stroke-width: 1;
      }
      #dependencyStart, #dependencyEnd {
        fill: #00bcd4;
        stroke: #00bcd4;
        stroke-width: 1;
      } 
      #extensionStart, #extensionEnd {
        fill: #f8f8f2;
        stroke: #f8f8f2;
        stroke-width: 1;
      }`,
    fontFamily: "Fira Code"
  });
} 