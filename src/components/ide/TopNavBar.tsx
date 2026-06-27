import React from "react";
import { RiscvModel } from "@/domain/riscv/model";

interface TopNavBarProps {
  isLoading: boolean;
  simulationModel: RiscvModel | null;
  onRun: () => void;
  onReset: () => void;
  isDebugging: boolean;
  onDebugStart: () => void;
  onStep: () => void;
  onStop: () => void;
  onUploadBin: (file: File, mode: "run" | "debug") => void;
  onDownloadBin: () => void;
  onStepN: (n: number) => void;
}

export function TopNavBar({
  isLoading,
  simulationModel,
  onRun,
  onReset,
  isDebugging,
  onDebugStart,
  onStep,
  onStop,
  onUploadBin,
  onDownloadBin,
  onStepN,
}: TopNavBarProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const fileDebugRef = React.useRef<HTMLInputElement>(null);
  const [stepCount, setStepCount] = React.useState("50");

  const handleFileChange = (mode: "run" | "debug") => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      onUploadBin(e.target.files[0], mode);
      e.target.value = "";
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-actions">
        <span className="topbar-status">
          {simulationModel?.isFinished ? "Stopped" : isLoading ? "Running" : "Stopped"}
        </span>

        <button
          onClick={isDebugging ? onStep : onDebugStart}
          disabled={isLoading || (simulationModel?.isFinished && isDebugging)}
          className="topbar-button"
          title={isDebugging ? "Paso a paso (Step)" : "Start Debug Session"}
        >
          <span className="material-symbols-outlined">step_into</span>
          <span>{isDebugging ? "Step Into" : "Debug"}</span>
        </button>

        {isDebugging && (
          <>
            <input
              type="number"
              min="1"
              max="10000"
              value={stepCount}
              onChange={(e) => setStepCount(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const n = Math.max(1, Math.min(10000, parseInt(stepCount) || 1));
                  onStepN(n);
                }
              }}
              disabled={isLoading || (simulationModel?.isFinished ?? false)}
              className="topbar-step-input"
              title="Cantidad de pasos"
            />
            <button
              onClick={() => {
                const n = Math.max(1, Math.min(10000, parseInt(stepCount) || 1));
                onStepN(n);
              }}
              disabled={isLoading || (simulationModel?.isFinished ?? false)}
              className="topbar-button"
              title="Avanzar N pasos"
            >
              <span className="material-symbols-outlined">fast_forward</span>
              <span>Run Steps</span>
            </button>
          </>
        )}

        <button
          id="btn-run"
          onClick={onRun}
          disabled={isLoading}
          className="topbar-button"
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
            {isLoading ? "hourglass_empty" : "play_arrow"}
          </span>
          <span>{isLoading ? "Running..." : "Compile and Run"}</span>
        </button>

        <button
          onClick={onStop}
          disabled={!isDebugging}
          className="topbar-button"
          title="Terminar sesion de debug"
        >
          <span className="material-symbols-outlined">stop</span>
          <span>Stop</span>
        </button>

        <button onClick={onReset} className="topbar-button" title="Resetear estado">
          <span className="material-symbols-outlined">replay</span>
          <span>Restart</span>
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
          className="topbar-button"
          title="Cargar .bin y ejecutar completo"
        >
          <span className="material-symbols-outlined">upload_file</span>
          <span>Run .bin</span>
        </button>
        <button
          onClick={() => fileDebugRef.current?.click()}
          disabled={isLoading}
          className="topbar-button"
          title="Cargar .bin y abrir en debug"
        >
          <span className="material-symbols-outlined">bug_report</span>
          <span>Debug .bin</span>
        </button>
        <input type="file" accept=".bin" className="topbar-file-input" ref={fileInputRef} onChange={handleFileChange("run")} />
        <input type="file" accept=".bin" className="topbar-file-input" ref={fileDebugRef} onChange={handleFileChange("debug")} />

        <button
          onClick={onDownloadBin}
          disabled={isLoading}
          className="topbar-menu-button"
          title="Compilar y descargar binario .bin"
        >
          <span>Download .bin</span>
          <span className="material-symbols-outlined">download</span>
        </button>
      </div>

      <div className="topbar-brand-group">
        <a href="/" className="topbar-brand">
          uteclator
        </a>
      </div>
    </header>
  );
}
