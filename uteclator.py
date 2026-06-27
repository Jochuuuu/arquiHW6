import sys
from riscv_core.simulator import SimuladorRISCV

HELP = """Comandos disponibles:
  step              Ejecuta una instruccion
  pc                Muestra el valor del PC
  regs              Muestra todos los registros
  regs x1 x5 ...   Muestra registros especificos
  mem 0x1000 0x100F Muestra memoria en rango [start, end]
  exit              Sale del simulador
  help              Muestra este mensaje"""

ABI = [
    "zero","ra","sp","gp","tp","t0","t1","t2",
    "s0","s1","a0","a1","a2","a3","a4","a5",
    "a6","a7","s2","s3","s4","s5","s6","s7",
    "s8","s9","s10","s11","t3","t4","t5","t6",
]

def reg_index(name: str) -> int | None:
    name = name.strip().lower()
    if name.startswith("x"):
        try:
            return int(name[1:])
        except ValueError:
            return None
    if name in ABI:
        return ABI.index(name)
    return None

def fmt_reg(idx: int, val: int) -> str:
    return f"x{idx} ({ABI[idx]}) = 0x{val & 0xFFFFFFFF:08X}  ({val & 0xFFFFFFFF})"

def main():
    if len(sys.argv) < 2:
        print("Uso: python uteclator.py <programa.bin>")
        sys.exit(1)

    path = sys.argv[1]
    sim = SimuladorRISCV()

    try:
        with open(path, "rb") as f:
            data = f.read()
        sim.memoria[0:len(data)] = data
        print(f'"{path}" cargado a memoria. ({len(data)} bytes)')
    except FileNotFoundError:
        print(f'Error: no se encontro el archivo "{path}"')
        sys.exit(1)

    print('Escribe "help" para ver los comandos disponibles.\n')

    while True:
        try:
            line = input("> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nSee you next time...")
            break

        if not line:
            continue

        parts = line.split()
        cmd = parts[0].lower()

        if cmd == "exit":
            print("See you next time...")
            print("Program exited with code 0.")
            break

        elif cmd == "help":
            print(HELP)

        elif cmd == "pc":
            print(f"pc = 0x{sim.pc:08X}")

        elif cmd == "step":
            try:
                # Detectar instruccion cero = fin de programa
                b0 = sim.memoria[sim.pc]
                b1 = sim.memoria[sim.pc + 1]
                b2 = sim.memoria[sim.pc + 2]
                b3 = sim.memoria[sim.pc + 3]
                instr = (b3 << 24) | (b2 << 16) | (b1 << 8) | b0
                if instr == 0:
                    print("Programa finalizado.")
                    continue
                sim.step()
                print(f"Ejecutando instruccion. PC -> 0x{sim.pc:08X}")
            except Exception as e:
                print(f"Error: {e}")

        elif cmd == "regs":
            if len(parts) == 1:
                print(f"pc = 0x{sim.pc:08X}")
                for i in range(32):
                    val = sim.leer_registro(i)
                    print(fmt_reg(i, val))
            else:
                for name in parts[1:]:
                    idx = reg_index(name)
                    if idx is None:
                        print(f"Registro desconocido: {name}")
                    else:
                        val = sim.leer_registro(idx)
                        print(fmt_reg(idx, val))

        elif cmd == "mem":
            if len(parts) < 3:
                print("Uso: mem <start> <end>   ejemplo: mem 0x1000 0x100F")
                continue
            try:
                start = int(parts[1], 0)
                end   = int(parts[2], 0)
                if start > end:
                    print("Error: start debe ser <= end")
                    continue
                if end >= len(sim.memoria):
                    print(f"Error: direccion fuera de rango (max 0x{len(sim.memoria)-1:08X})")
                    continue
                bytes_data = sim.memoria[start:end+1]
                hex_str = " ".join(f"{b:02X}" for b in bytes_data)
                print(f"Memoria (0x{start:04X}-0x{end:04X}): {hex_str}")
            except ValueError:
                print("Error: direcciones invalidas. Usa formato 0x1000 o decimal.")

        else:
            print(f'Comando desconocido: "{cmd}". Escribe "help" para ver los comandos.')

if __name__ == "__main__":
    main()
