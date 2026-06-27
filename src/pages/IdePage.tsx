import { useEffect, useState } from "react";
import type { DragEvent, PointerEvent as ReactPointerEvent } from "react";

import { RiscvService } from "@/domain/riscv/service";
import { RiscvModel } from "@/domain/riscv/model";
import { TopNavBar } from "@/components/ide/TopNavBar";
import { CodeEditor } from "@/components/ide/CodeEditor";
import { RegisterPanel } from "@/components/ide/RegisterPanel";
import { MemoryMapPanel } from "@/components/ide/MemoryMapPanel";
import { ConsolePanel } from "@/components/ide/ConsolePanel";
import { SettingsModal } from "@/components/ide/SettingsModal";
import { DEFAULT_SETTINGS, IdeSettings, LogEntry } from "@/components/ide/types";

const SETTINGS_STORAGE_KEY = "uteclator_settings";
const LEGACY_SETTINGS_STORAGE_KEY = "riscv_ide_settings";
const MEMORY_MAP_DRAG_TYPE = "uteclator/memory-map";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function IdePage() {
  const [code, setCode] = useState(
    `# Ejemplo: suma de array en memoria\n# Guarda {10, 20, 30, 40, 50} en 0x100\n# Suma todos los elementos -> x5 = 150\n.section .text\n.globl main\nmain:\n    addi x1, x0, 10\n    sw   x1, 256(x0)     # mem[0x100] = 10\n    addi x1, x0, 20\n    sw   x1, 260(x0)     # mem[0x104] = 20\n    addi x1, x0, 30\n    sw   x1, 264(x0)     # mem[0x108] = 30\n    addi x1, x0, 40\n    sw   x1, 268(x0)     # mem[0x10C] = 40\n    addi x1, x0, 50\n    sw   x1, 272(x0)     # mem[0x110] = 50\n\n    addi x2, x0, 256     # x2 = base = 0x100\n    addi x3, x0, 5       # x3 = contador\n    addi x5, x0, 0       # x5 = suma = 0\nloop:\n    beq  x3, x0, done\n    lw   x4, 0(x2)       # x4 = mem[x2]\n    add  x5, x5, x4      # suma += x4\n    addi x2, x2, 4       # x2 += 4\n    addi x3, x3, -1      # contador--\n    beq  x0, x0, loop\ndone:\n    sw   x5, 276(x0)     # guardar resultado en mem[0x114]`
  );
  const [simulationModel, setSimulationModel] = useState<RiscvModel | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDebugging, setIsDebugging] = useState(false);
  const [isBinaryMode, setIsBinaryMode] = useState(false);
  const [consoleEntries, setConsoleEntries] = useState<LogEntry[]>([]);
  const [activeSidePanel, setActiveSidePanel] = useState<"registers" | "memoryMap">("registers");
  const [isMemoryMapDetached, setIsMemoryMapDetached] = useState(false);
  const [registerPanelWidth, setRegisterPanelWidth] = useState(40);
  const [memoryPanelWidth, setMemoryPanelWidth] = useState(28);
  const [ideSettings, setIdeSettings] = useState<IdeSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    setConsoleEntries([
      {
        type: "info",
        message: "uteclator listo. Backend conectado.",
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  }, []);

  useEffect(() => {
    const savedSettings =
      localStorage.getItem(SETTINGS_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);

    if (savedSettings) {
      try {
        setIdeSettings(JSON.parse(savedSettings));
      } catch {
        localStorage.removeItem(SETTINGS_STORAGE_KEY);
        localStorage.removeItem(LEGACY_SETTINGS_STORAGE_KEY);
      }
    }
  }, []);

  const handleSaveSettings = (newSettings: IdeSettings) => {
    setIdeSettings(newSettings);
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(newSettings));
  };

  const addConsoleEntry = (entry: Omit<LogEntry, "timestamp">) => {
    setConsoleEntries((previousEntries) => [
      ...previousEntries,
      { ...entry, timestamp: new Date().toLocaleTimeString() },
    ]);
  };

  const handleRun = async () => {
    setIsLoading(true);
    addConsoleEntry({ type: "info", message: `Compiling and running (max steps: ${ideSettings.maxSteps})...` });

    try {
      const startTime = performance.now();
      const result = await RiscvService.runCode(code, ideSettings.maxSteps);
      const endTime = performance.now();

      setSimulationModel(result);
      addConsoleEntry({
        type: "success",
        message: `Compilation finished in ${(endTime - startTime).toFixed(0)}ms. 0 errors.`,
      });

      if (result.hitLimit) {
        addConsoleEntry({
          type: "warn",
          message: `Execution reached limit of ${ideSettings.maxSteps} steps. (Possible infinite loop)`,
        });
      } else {
        addConsoleEntry({
          type: "info",
          message: `Execution completed naturally in ${result.stepsExecuted} steps.`,
        });
      }
    } catch (error) {
      addConsoleEntry({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDebugStart = async () => {
    setIsLoading(true);
    addConsoleEntry({ type: "info", message: "Iniciando sesion de debug interactivo..." });
    try {
      const result = await RiscvService.startDebugSession(code);
      setSimulationModel(result);
      setIsDebugging(true);
      addConsoleEntry({ type: "success", message: `Sesion de debug iniciada (ID: ${result.sessionId}).` });
    } catch (error) {
      addConsoleEntry({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStep = async () => {
    if (!simulationModel?.sessionId) return;
    try {
      const result = await RiscvService.stepSession(simulationModel.sessionId);
      setSimulationModel(result);
      if (result.isFinished) {
        addConsoleEntry({ type: "info", message: `Programa finalizado en el paso ${result.stepsExecuted}.` });
      }
    } catch (error) {
      addConsoleEntry({ type: "error", message: error instanceof Error ? error.message : String(error) });
      setIsDebugging(false);
    }
  };

  const handleStepN = async (n: number) => {
    if (!simulationModel?.sessionId) return;
    try {
      const result = await RiscvService.stepsSession(simulationModel.sessionId, n);
      setSimulationModel(result);
      if (result.isFinished) {
        addConsoleEntry({ type: "info", message: `Programa finalizado en el paso ${result.stepsExecuted}.` });
      }
    } catch (error) {
      addConsoleEntry({ type: "error", message: error instanceof Error ? error.message : String(error) });
      setIsDebugging(false);
    }
  };

  const handleStop = async () => {
    if (simulationModel?.sessionId) {
      await RiscvService.stopSession(simulationModel.sessionId);
    }
    setIsDebugging(false);
    addConsoleEntry({ type: "info", message: "Sesion de debug terminada." });
  };

  const handleUploadBin = async (file: File, mode: "run" | "debug" = "run") => {
    setIsLoading(true);
    addConsoleEntry({ type: "info", message: `Cargando binario: ${file.name}...` });
    try {
      if (mode === "debug") {
        const result = await RiscvService.uploadBinFile(file);
        setSimulationModel(result);
        setIsBinaryMode(true);
        setIsDebugging(true);
        addConsoleEntry({ type: "success", message: "Binario cargado. Listo para debug." });
      } else {
        const result = await RiscvService.runBinFile(file, ideSettings.maxSteps);
        setSimulationModel(result);
        setIsBinaryMode(true);
        setIsDebugging(false);
        if (result.hitLimit) {
          addConsoleEntry({ type: "warn", message: `Limite de ${ideSettings.maxSteps} pasos alcanzado.` });
        } else {
          addConsoleEntry({ type: "success", message: `Ejecutado en ${result.stepsExecuted} pasos.` });
        }
      }
    } catch (error) {
      addConsoleEntry({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadBin = async () => {
    setIsLoading(true);
    addConsoleEntry({ type: "info", message: "Compilando y generando binario..." });
    try {
      await RiscvService.downloadBin(code);
      addConsoleEntry({ type: "success", message: "program.bin descargado correctamente." });
    } catch (error) {
      addConsoleEntry({ type: "error", message: error instanceof Error ? error.message : String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    if (simulationModel?.sessionId) {
      await RiscvService.stopSession(simulationModel.sessionId);
    }
    setSimulationModel(null);
    setIsDebugging(false);
    setIsBinaryMode(false);
    addConsoleEntry({ type: "info", message: "CPU state reset. Memory and registers cleared." });
  };

  const startColumnResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    column: "registers" | "memory"
  ) => {
    event.preventDefault();
    const startX = event.clientX;
    const rowWidth = event.currentTarget.parentElement?.getBoundingClientRect().width ?? window.innerWidth;
    const startRegisterWidth = registerPanelWidth;
    const startMemoryWidth = memoryPanelWidth;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaPercent = ((moveEvent.clientX - startX) / rowWidth) * 100;

      if (column === "registers") {
        const maxRegisterWidth = isMemoryMapDetached ? 48 : 70;
        setRegisterPanelWidth(clamp(startRegisterWidth + deltaPercent, 22, maxRegisterWidth));
      } else {
        setMemoryPanelWidth(clamp(startMemoryWidth + deltaPercent, 18, 45));
      }
    };

    const stopResize = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResize);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResize);
  };

  const handleMemoryMapDragStart = (event: DragEvent<HTMLButtonElement>) => {
    event.dataTransfer.setData("text/plain", MEMORY_MAP_DRAG_TYPE);
    event.dataTransfer.effectAllowed = "move";
  };

  const handlePanelDrop = (event: DragEvent<HTMLDivElement>) => {
    if (event.dataTransfer.getData("text/plain") !== MEMORY_MAP_DRAG_TYPE) return;
    event.preventDefault();
    setIsMemoryMapDetached(true);
    setActiveSidePanel("registers");
  };

  return (
    <>
      <TopNavBar
        isLoading={isLoading}
        simulationModel={simulationModel}
        onRun={handleRun}
        onReset={handleReset}
        isDebugging={isDebugging}
        onDebugStart={handleDebugStart}
        onStep={handleStep}
        onStop={handleStop}
        onUploadBin={handleUploadBin}
        onDownloadBin={handleDownloadBin}
        onStepN={handleStepN}
      />

      <main className="ide-main">
        <div className="ide-workspace">
          <div
            className="ide-panel-row"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handlePanelDrop}
          >
            <section
              className="ide-left-panel"
              style={{ flexBasis: `${registerPanelWidth}%` }}
            >
              <div className="ide-tab-bar">
                <button
                  onClick={() => setActiveSidePanel("registers")}
                  className={`ide-tab ${
                    activeSidePanel === "registers"
                      ? "ide-tab--active"
                      : "ide-tab--inactive"
                  }`}
                >
                  <span className="ide-label">REGISTERS</span>
                </button>
                <button
                  onClick={() => setActiveSidePanel("memoryMap")}
                  draggable
                  onDragStart={handleMemoryMapDragStart}
                  className={`ide-tab ${
                    activeSidePanel === "memoryMap"
                      ? "ide-tab--active"
                      : "ide-tab--inactive"
                  }`}
                  disabled={isMemoryMapDetached}
                  title="Arrastra esta pestana para separarla en otra columna"
                >
                  <span className="ide-label">MEMORY MAP</span>
                </button>
                <button
                  className="ide-tab-action"
                  onClick={() => {
                    setIsMemoryMapDetached((current) => !current);
                    setActiveSidePanel("registers");
                  }}
                  title={isMemoryMapDetached ? "Volver a pestanas" : "Separar Memory Map"}
                >
                  {isMemoryMapDetached ? "JOIN" : "SPLIT"}
                </button>
              </div>

              {isMemoryMapDetached || activeSidePanel === "registers" ? (
                <RegisterPanel
                  simulationModel={simulationModel}
                  displayFormat={ideSettings.displayFormat}
                  showZeroRegisters={ideSettings.showZeroRegisters}
                />
              ) : (
                <MemoryMapPanel simulationModel={simulationModel} />
              )}
            </section>

            <div
              className="ide-resizer"
              role="separator"
              aria-label="Redimensionar panel izquierdo"
              onPointerDown={(event) => startColumnResize(event, "registers")}
            />

            {isMemoryMapDetached && (
              <>
                <section
                  className="ide-detached-panel"
                  style={{ flexBasis: `${memoryPanelWidth}%` }}
                >
                  <div className="ide-detached-header">
                    <span className="ide-label">MEMORY MAP</span>
                    <button
                      className="ide-panel-command"
                      onClick={() => setIsMemoryMapDetached(false)}
                    >
                      Volver
                    </button>
                  </div>
                  <MemoryMapPanel simulationModel={simulationModel} />
                </section>

                <div
                  className="ide-resizer"
                  role="separator"
                  aria-label="Redimensionar mapa de memoria"
                  onPointerDown={(event) => startColumnResize(event, "memory")}
                />
              </>
            )}

            <CodeEditor code={code} onChange={setCode} fontSize={ideSettings.fontSize} isBinaryMode={isBinaryMode} />
          </div>

          <ConsolePanel entries={consoleEntries} />
        </div>
      </main>

      <footer className="ide-status-bar">
        <div className="ide-status-group">
          <span className="flex items-center gap-1">
            <span className={`ide-status-dot ${isLoading ? "ide-status-dot--running" : "ide-status-dot--ready"}`} />
            {isLoading ? "Running..." : "Ready"}
          </span>
          <span className="ide-separator">|</span>
          <span>RV32I Toolchain v2.0</span>
          {simulationModel && (
            <>
              <span className="ide-separator">|</span>
              <span className={`ide-status-steps ${simulationModel.hitLimit ? "ide-status-steps--limit" : "ide-status-steps--ok"}`}>
                {simulationModel.stepsExecuted} steps {simulationModel.hitLimit && " (limit)"}
              </span>
            </>
          )}
        </div>
        <div className="ide-footer-links">
          <a className="ide-footer-link" href="#">
            Docs
          </a>
          <a className="ide-footer-link" href="#">
            Report Bug
          </a>
        </div>
      </footer>

      {isSettingsOpen && (
        <SettingsModal
          initialSettings={ideSettings}
          onSave={handleSaveSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </>
  );
}

export default IdePage;
