import re

from riscv_core import decoder
from riscv_core import encoder


class CompiladorRISCV:
    def decode_instruction(self, hexa: str):
        return decoder.decode_instruction(hexa)

    def encode_instruction(self, asm: str):
        return encoder.encode_instruction(asm)

    def compile_program(self, code: str) -> list[str]:
        """
        Ensamblador de 2 pasadas:
        - Pasada 1: resuelve etiquetas y calcula el PC de cada instruccion.
        - Pasada 2: reemplaza etiquetas por offsets relativos y codifica.
        """
        lines = code.split("\n")
        symbols = {}
        valid_instructions = []
        current_pc = 0

        for i, line in enumerate(lines):
            clean_line = line.split("#")[0].split("//")[0].strip()

            if not clean_line or clean_line.startswith("."):
                continue

            if clean_line.endswith(":"):
                label_name = clean_line[:-1].strip()
                symbols[label_name] = current_pc
                continue

            if ":" in clean_line:
                parts = clean_line.split(":", 1)
                label_name = parts[0].strip()
                symbols[label_name] = current_pc
                clean_line = parts[1].strip()
                if not clean_line:
                    continue

            valid_instructions.append((i + 1, current_pc, clean_line))
            current_pc += 4

        hex_instructions = []
        for orig_line_num, instr_pc, instr_text in valid_instructions:
            self._validate_labels_exist(instr_text, symbols, orig_line_num)
            texto_modificado = self._replace_labels_with_offsets(instr_text, instr_pc, symbols)

            try:
                hex_str = self.encode_instruction(texto_modificado)
            except Exception as e:
                raise Exception(
                    f"Error en la linea {orig_line_num}: {e} -> '{instr_text}' "
                    f"(expandida como '{texto_modificado}')"
                )

            if hex_str.startswith("Error"):
                raise Exception(f"Error en la linea {orig_line_num}: {hex_str} -> '{instr_text}'")

            hex_instructions.append(hex_str)

        return hex_instructions

    def _validate_labels_exist(self, instr_text: str, symbols: dict[str, int], line_num: int):
        texto_limpio = instr_text.replace(",", " ").replace("(", " ").replace(")", " ")
        partes = texto_limpio.split()
        if not partes:
            return

        mnemonico = partes[0]
        if mnemonico not in {"beq", "bne", "blt", "bge", "bltu", "bgeu", "jal", "j"}:
            return

        posible_label = partes[-1]
        try:
            int(posible_label, 0)
            return
        except ValueError:
            pass

        if posible_label not in symbols:
            raise Exception(
                f"Error en la linea {line_num}: etiqueta no definida '{posible_label}' -> '{instr_text}'"
            )

    def _replace_labels_with_offsets(self, instr_text: str, instr_pc: int, symbols: dict[str, int]) -> str:
        texto_modificado = instr_text

        for label, label_pc in sorted(symbols.items(), key=lambda item: len(item[0]), reverse=True):
            if label not in texto_modificado:
                continue

            offset = str(label_pc - instr_pc)
            pattern = r"(?<![A-Za-z0-9_])" + re.escape(label) + r"(?![A-Za-z0-9_])"
            texto_modificado = re.sub(pattern, offset, texto_modificado)

        return texto_modificado
