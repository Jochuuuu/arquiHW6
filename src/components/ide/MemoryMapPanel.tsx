import { useState } from "react";
import { RiscvModel } from "@/domain/riscv/model";

interface MemoryMapPanelProps {
  simulationModel: RiscvModel | null;
}

const BYTES_PER_ROW = 16;
const PAGE_SIZE = 64; // filas por página = 1024 bytes

export function MemoryMapPanel({ simulationModel }: MemoryMapPanelProps) {
  const [page, setPage] = useState(0);
  const [showOnlyProgram, setShowOnlyProgram] = useState(false);
  const [byteFormat, setByteFormat] = useState<"hex" | "dec">("hex");
  const [gotoInput, setGotoInput] = useState("");

  if (!simulationModel) {
    return (
      <div className="ide-empty-state">
        <span className="ide-empty-icon">memory</span>
        <p className="ide-empty-text">
          Ejecuta un programa para inspeccionar la memoria
        </p>
      </div>
    );
  }

  const { start: progStart, end: progEnd } = simulationModel.getProgramRange();

  // Determinar rango a mostrar
  const startAddr = showOnlyProgram ? 0 : page * PAGE_SIZE * BYTES_PER_ROW;
  const length    = showOnlyProgram
    ? Math.max(progEnd + BYTES_PER_ROW, BYTES_PER_ROW)
    : PAGE_SIZE * BYTES_PER_ROW;

  const rows = simulationModel.getMemoryRows(startAddr, length, BYTES_PER_ROW);
  const totalPages = Math.ceil(simulationModel.memory.length / (PAGE_SIZE * BYTES_PER_ROW));

  const isInProgram = (addr: number) => addr >= progStart && addr < progEnd;

  return (
    <div className="memory-panel">
      {/* Controls */}
      <div className="memory-toolbar">
        <div className="memory-toolbar-group">
          <span className="ide-section-label">
            {simulationModel.memory.length / 1024} KB MEMORIA
          </span>
          <span className="memory-range">
            .text: 0x{progStart.toString(16).padStart(8, "0").toUpperCase()}–0x{progEnd.toString(16).padStart(8, "0").toUpperCase()}
          </span>
        </div>
        <div className="memory-toolbar-group">
          <input
            type="text"
            placeholder="Ir a 0x1000"
            value={gotoInput}
            onChange={(e) => setGotoInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                try {
                  const addr = parseInt(gotoInput, 16);
                  if (!isNaN(addr)) {
                    const targetPage = Math.floor(addr / (PAGE_SIZE * BYTES_PER_ROW));
                    setPage(targetPage);
                    setShowOnlyProgram(false);
                  }
                } catch {}
              }
            }}
            className="memory-goto-input"
          />
          <button
            onClick={() => setByteFormat(f => f === "hex" ? "dec" : "hex")}
            className="memory-page-button"
            title="Cambiar formato hex/decimal"
          >
            {byteFormat.toUpperCase()}
          </button>
          <label className="memory-filter">
            <input
              type="checkbox"
              checked={showOnlyProgram}
              onChange={(e) => { setShowOnlyProgram(e.target.checked); setPage(0); }}
              className="memory-checkbox"
            />
            Solo programa
          </label>
        </div>
      </div>

      {/* Hex dump table */}
      <div className="memory-table-scroll">
        <table className="memory-table">
          <thead>
            <tr className="memory-table-head">
              <th className="memory-address-head">ADDRESS</th>
              {Array.from({ length: BYTES_PER_ROW }, (_, i) => (
                <th key={i} className="memory-byte-head">
                  {i.toString(16).toUpperCase().padStart(2, "0")}
                </th>
              ))}
              <th className="memory-ascii-head">ASCII</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ address, bytes, ascii }) => {
              const inProg = isInProgram(address);
              return (
                <tr
                  key={address}
                  className={`memory-row ${inProg ? "memory-row--program" : ""}`}
                >
                  <td className="memory-address-cell">
                    0x{address.toString(16).padStart(8, "0").toUpperCase()}
                  </td>

                  {bytes.map((byte, j) => {
                    const byteAddr = address + j;
                    const isCode = byteAddr >= progStart && byteAddr < progEnd;
                    return (
                      <td
                        key={j}
                        className={`memory-byte-cell ${
                          byte === 0
                            ? "memory-byte-cell--zero"
                            : isCode
                            ? "memory-byte-cell--code"
                            : "memory-byte-cell--data"
                        }`}
                      >
                        {byteFormat === "hex"
                          ? byte.toString(16).toUpperCase().padStart(2, "0")
                          : byte.toString(10).padStart(3, " ")}
                      </td>
                    );
                  })}

                  <td className="memory-ascii-cell">
                    {ascii}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination — solo si no está en modo "solo programa" */}
      {!showOnlyProgram && (
        <div className="memory-pagination">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="memory-page-button"
          >
            <span className="memory-page-icon">chevron_left</span>
            Anterior
          </button>
          <span className="memory-page-label">
            Página {page + 1} / {totalPages} · 0x{(page * PAGE_SIZE * BYTES_PER_ROW).toString(16).toUpperCase().padStart(6, "0")}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="memory-page-button"
          >
            Siguiente
            <span className="memory-page-icon">chevron_right</span>
          </button>
        </div>
      )}
    </div>
  );
}
