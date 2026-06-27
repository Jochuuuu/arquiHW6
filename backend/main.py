import os
import sys
import uuid
from dataclasses import dataclass
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from riscv_core.compiler import CompiladorRISCV
from riscv_core.simulator import SimuladorRISCV

DEFAULT_MAX_STEPS = 100_000
HARD_MAX_STEPS = 100_000
MEMORY_SNAPSHOT_BYTES = 8 * 1024


@dataclass
class DebugSession:
    machine: SimuladorRISCV
    program_size: int
    steps_executed: int = 0
    is_finished: bool = False

debug_sessions: dict[str, DebugSession] = {}

app = Flask(__name__)
CORS(app, origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")])


def assemble_source(source: str) -> bytearray:
    compiler = CompiladorRISCV()
    program_bytes = bytearray()
    for instruction_hex in compiler.compile_program(source):
        program_bytes.extend(bytes.fromhex(instruction_hex[2:])[::-1])
    return program_bytes


def create_machine(program_bytes: bytes) -> SimuladorRISCV:
    machine = SimuladorRISCV()
    if len(program_bytes) > len(machine.memoria):
        raise ValueError("El programa excede la memoria disponible.")
    machine.memoria[0 : len(program_bytes)] = program_bytes
    machine.pc = 0
    return machine


def read_current_instruction(machine: SimuladorRISCV) -> int:
    b0 = machine.memoria[machine.pc]
    b1 = machine.memoria[machine.pc + 1]
    b2 = machine.memoria[machine.pc + 2]
    b3 = machine.memoria[machine.pc + 3]
    return (b3 << 24) | (b2 << 16) | (b1 << 8) | b0


def export_state(session: DebugSession, session_id: str | None = None, hit_limit: bool = False):
    state = {
        "status": "success",
        "steps_executed": session.steps_executed,
        "hit_limit": hit_limit,
        "is_finished": session.is_finished,
        "pc": session.machine.pc,
        "registers": [session.machine.leer_registro(i) for i in range(32)],
        "memory": list(session.machine.memoria[:MEMORY_SNAPSHOT_BYTES]),
        "program_size": session.program_size,
    }
    if session_id:
        state["session_id"] = session_id
    return state


def api_error(message: str, status_code: int = 400):
    return jsonify({"detail": message}), status_code


@app.errorhandler(Exception)
def handle_unexpected_error(error):
    return api_error(str(error), 400)


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "uteclator-api", "engine": "flask-python"})


@app.post("/api/run")
def run_program():
    payload = request.get_json(silent=True) or {}
    source = payload.get("codigo")
    if not isinstance(source, str):
        return api_error("El campo codigo es obligatorio.")

    max_steps = int(payload.get("max_steps") or DEFAULT_MAX_STEPS)
    if max_steps < 1 or max_steps > HARD_MAX_STEPS:
        return api_error(f"max_steps debe estar entre 1 y {HARD_MAX_STEPS}.")

    program_bytes = assemble_source(source)
    session = DebugSession(create_machine(program_bytes), len(program_bytes))

    while session.steps_executed < max_steps:
        if read_current_instruction(session.machine) == 0:
            break
        session.machine.step()
        session.steps_executed += 1

    return jsonify(export_state(session, hit_limit=session.steps_executed == max_steps))


@app.post("/api/debug/start")
def start_debug():
    payload = request.get_json(silent=True) or {}
    source = payload.get("codigo")
    if not isinstance(source, str):
        return api_error("El campo codigo es obligatorio.")

    program_bytes = assemble_source(source)
    session_id = str(uuid.uuid4())
    debug_sessions[session_id] = DebugSession(create_machine(program_bytes), len(program_bytes))
    return jsonify(export_state(debug_sessions[session_id], session_id))


@app.post("/api/debug/step/<session_id>")
def step_debug(session_id: str):
    session = debug_sessions.get(session_id)
    if not session:
        return api_error("Sesion no encontrada o expirada.", 404)

    if not session.is_finished:
        if read_current_instruction(session.machine) == 0:
            session.is_finished = True
        else:
            session.machine.step()
            session.steps_executed += 1

    return jsonify(export_state(session, session_id))


@app.post("/api/debug/steps/<session_id>")
def steps_debug(session_id: str):
    session = debug_sessions.get(session_id)
    if not session:
        return api_error("Sesion no encontrada o expirada.", 404)

    payload = request.get_json(silent=True) or {}
    n = min(int(payload.get("n", 50)), 10_000)

    for _ in range(n):
        if session.is_finished:
            break
        if read_current_instruction(session.machine) == 0:
            session.is_finished = True
            break
        session.machine.step()
        session.steps_executed += 1

    return jsonify(export_state(session, session_id))


@app.delete("/api/debug/<session_id>")
def stop_debug(session_id: str):
    debug_sessions.pop(session_id, None)
    return jsonify({"status": "success", "message": "Sesion terminada."})


@app.post("/api/download_bin")
def download_bin():
    payload = request.get_json(silent=True) or {}
    source = payload.get("codigo")
    if not isinstance(source, str):
        return api_error("El campo codigo es obligatorio.")

    program_bytes = assemble_source(source)
    from flask import send_file
    import io
    return send_file(
        io.BytesIO(bytes(program_bytes)),
        mimetype="application/octet-stream",
        as_attachment=True,
        download_name="program.bin",
    )


@app.post("/api/run_bin")
def run_binary():
    file = request.files.get("file")
    if file is None:
        return api_error("Debes subir un archivo .bin.")
    if not file.filename.lower().endswith(".bin"):
        return api_error("El archivo debe tener extension .bin.")

    program_bytes = file.read()
    if len(program_bytes) == 0:
        return api_error("El archivo esta vacio.")

    max_steps = int(request.form.get("max_steps", DEFAULT_MAX_STEPS))
    session = DebugSession(create_machine(program_bytes), len(program_bytes))

    while session.steps_executed < max_steps:
        if read_current_instruction(session.machine) == 0:
            break
        session.machine.step()
        session.steps_executed += 1

    return jsonify(export_state(session, hit_limit=session.steps_executed == max_steps))


@app.post("/api/upload_bin")
def upload_binary():
    file = request.files.get("file")
    if file is None:
        return api_error("Debes subir un archivo .bin.")
    if not file.filename.lower().endswith(".bin"):
        return api_error("El archivo debe tener extension .bin.")

    program_bytes = file.read()
    if len(program_bytes) == 0:
        return api_error("El archivo esta vacio.")

    session_id = str(uuid.uuid4())
    debug_sessions[session_id] = DebugSession(create_machine(program_bytes), len(program_bytes))
    return jsonify(export_state(debug_sessions[session_id], session_id))


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    app.run(host="0.0.0.0", port=port, debug=True)
