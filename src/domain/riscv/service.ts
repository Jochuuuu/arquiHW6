import { https } from "../https";
import { RiscvModel } from "./model";
import { RiscvRunRequest, RiscvRunResponse } from "./type";

export class RiscvService {
  /**
   * Compila y ejecuta código ensamblador en el servidor Python.
   * @param codigo  Código fuente RISC-V ensamblador
   * @param maxSteps Límite de pasos de simulación (1–100_000, default 10_000)
   * @returns RiscvModel con registros, memoria y stats de ejecución
   */
  static async runCode(codigo: string, maxSteps = 10_000): Promise<RiscvModel> {
    try {
      const payload: RiscvRunRequest = { codigo, max_steps: maxSteps };
      const response = await https.post<RiscvRunResponse>("/run", payload);
      return new RiscvModel(response.data);
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw error;
    }
  }
  /**
   * Inicia una sesión interactiva de debug con el código ASM.
   */
  static async startDebugSession(codigo: string): Promise<RiscvModel> {
    try {
      const response = await https.post<RiscvRunResponse>("/debug/start", { codigo });
      return new RiscvModel(response.data);
    } catch (error: any) {
      if (error.response?.data?.detail) throw new Error(error.response.data.detail);
      throw error;
    }
  }

  /**
   * Avanza 1 paso en la sesión interactiva.
   */
  static async stepSession(sessionId: string): Promise<RiscvModel> {
    try {
      const response = await https.post<RiscvRunResponse>(`/debug/step/${sessionId}`, {});
      return new RiscvModel(response.data);
    } catch (error: any) {
      if (error.response?.data?.detail) throw new Error(error.response.data.detail);
      throw error;
    }
  }

  /**
   * Avanza N pasos en una sola llamada.
   */
  static async stepsSession(sessionId: string, n: number): Promise<RiscvModel> {
    try {
      const response = await https.post<RiscvRunResponse>(`/debug/steps/${sessionId}`, { n });
      return new RiscvModel(response.data);
    } catch (error: any) {
      if (error.response?.data?.detail) throw new Error(error.response.data.detail);
      throw error;
    }
  }

  /**
   * Termina la sesión y libera memoria en el backend.
   */
  static async stopSession(sessionId: string): Promise<void> {
    try {
      await https.delete(`/debug/${sessionId}`);
    } catch (error: any) {
      console.error("Error stopping session:", error);
    }
  }

  /**
   * Compila el código ASM y descarga el binario como program.bin.
   */
  static async downloadBin(codigo: string): Promise<void> {
    try {
      const response = await https.post("/download_bin", { codigo }, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([response.data], { type: "application/octet-stream" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "program.bin";
      a.click();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      if (error.response?.data) {
        const text = await error.response.data.text();
        try {
          const json = JSON.parse(text);
          throw new Error(json.detail ?? text);
        } catch {
          throw new Error(text);
        }
      }
      throw error;
    }
  }

  /**
   * Sube un archivo .bin y lo ejecuta completo (equivalente a Compile and Run).
   */
  static async runBinFile(file: File, maxSteps = 100_000): Promise<RiscvModel> {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("max_steps", String(maxSteps));
      const response = await https.post<RiscvRunResponse>("/run_bin", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return new RiscvModel(response.data);
    } catch (error: any) {
      if (error.response?.data?.detail) throw new Error(error.response.data.detail);
      throw error;
    }
  }

  /**
   * Sube un archivo .bin y comienza una sesión interactiva.
   */
  static async uploadBinFile(file: File): Promise<RiscvModel> {
    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await https.post<RiscvRunResponse>("/upload_bin", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return new RiscvModel(response.data);
    } catch (error: any) {
      if (error.response?.data?.detail) throw new Error(error.response.data.detail);
      throw error;
    }
  }
}
