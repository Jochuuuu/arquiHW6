import { useRef, useState, useCallback } from "react";
import type React from "react";

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  fontSize?: "sm" | "md" | "lg";
  isBinaryMode?: boolean;
}

const FONT_SIZE_MAP = {
  sm: { text: "11px", lineH: "20px" },
  md: { text: "13px", lineH: "24px" },
  lg: { text: "15px", lineH: "28px" },
};

export function CodeEditor({ code, onChange, fontSize = "md", isBinaryMode = false }: CodeEditorProps) {
  const lines = code.split("\n");
  const { text, lineH } = FONT_SIZE_MAP[fontSize];
  const [currentLine, setCurrentLine] = useState(1);
  const [currentCol, setCurrentCol] = useState(1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  const updateCursor = useCallback((target: HTMLTextAreaElement) => {
    const pos = target.selectionStart;
    const textBefore = target.value.substring(0, pos);
    const line = textBefore.split("\n").length;
    const col = pos - textBefore.lastIndexOf("\n");
    setCurrentLine(line);
    setCurrentCol(col);

    // Sincronizar scroll de números con textarea
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = target.scrollTop;
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const tabStr = "  ";
      const newCode = code.substring(0, start) + tabStr + code.substring(end);
      onChange(newCode);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + tabStr.length;
        updateCursor(target);
      }, 0);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  return (
    <section className="editor-panel">
      <div className="editor-tabbar">
        <div className="editor-file-label">
          <span className="editor-file-icon">description</span>
          <span className="editor-file-name">MAIN.S</span>
        </div>
        <span className="editor-line-count">
          Ln {currentLine}, Col {currentCol} &nbsp;|&nbsp; {lines.length} lines
        </span>
      </div>

      <div
        className="editor-body"
        style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: text }}
      >
        <div
          ref={lineNumbersRef}
          className="editor-line-numbers"
          style={{ lineHeight: lineH, overflowY: "hidden" }}
          aria-hidden="true"
        >
          {lines.map((_, i) => (
            <div
              key={i}
              style={{
                color: i + 1 === currentLine ? "var(--color-primary, #89b4fa)" : undefined,
                fontWeight: i + 1 === currentLine ? "600" : undefined,
              }}
            >
              {i + 1}
            </div>
          ))}
        </div>

        {isBinaryMode ? (
          <div className="editor-binary-state">
            <span className="editor-binary-icon">memory</span>
            <p className="editor-binary-text">
              Archivo binario cargado en memoria.
              <br/>
              <span className="editor-binary-hint">Haz clic en Reset para volver al editor de texto.</span>
            </p>
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => { onChange(e.target.value); updateCursor(e.target); }}
            onClick={(e) => updateCursor(e.currentTarget)}
            onKeyUp={(e) => updateCursor(e.currentTarget)}
            onScroll={handleScroll}
            className="editor-textarea"
            style={{ lineHeight: lineH, fontSize: text }}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            wrap="off"
            onKeyDown={handleKeyDown}
            aria-label="RISC-V assembler code editor"
          />
        )}
      </div>
    </section>
  );
}
