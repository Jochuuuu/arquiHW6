# Informe - HW#6: Simulador de RISC-V

**Proyecto:** uteclator

---

## Descripcion general

Se implemento un simulador del ISA RISC-V de 32 bits (RV32I) con interfaz web. El simulador permite cargar programas compilados en formato binario crudo (.bin), ejecutarlos paso a paso e inspeccionar el estado de la CPU en cualquier momento: registros, PC y memoria.

El nombre "uteclator" combina las siglas de la universidad con la idea de una calculadora/simulador.

---

## Lenguaje e implementacion

El proyecto esta dividido en dos partes:

**Backend (Python + Flask)**  
El nucleo del simulador esta escrito en Python. Incluye:
- `simulator.py`: mantiene el estado arquitectural de la CPU (PC, 32 registros, memoria de 1 MB) e implementa el ciclo fetch-decode-execute.
- `decoder.py`: decodifica instrucciones en binario a su representacion en ensamblador.
- `encoder.py`: convierte instrucciones en texto a su representacion hexadecimal.
- `compiler.py`: ensamblador de 2 pasadas que resuelve etiquetas y genera el binario.

La API REST esta hecha con Flask y expone endpoints para compilar, ejecutar, hacer debug paso a paso y subir/descargar binarios.

**Frontend (React + TypeScript + Vite)**  
Interfaz web inspirada en CPUlator. Permite escribir codigo assembly directamente en el navegador, visualizar los 32 registros con sus nombres ABI, ver el mapa de memoria en formato hexadecimal, y controlar la ejecucion.

---

## Instrucciones implementadas

Se implementaron todas las instrucciones del ISA base RV32I requeridas:

- **Tipo R:** add, sub, sll, slt, sltu, xor, srl, sra, or, and
- **Tipo I (ALU):** addi, slti, sltiu, xori, ori, andi, slli, srli, srai
- **Tipo I (Loads):** lb, lh, lw, lbu, lhu
- **Tipo S (Stores):** sb, sh, sw
- **Tipo B (Branches):** beq, bne, blt, bge, bltu, bgeu
- **Tipo U:** lui, auipc
- **Tipo J:** jal, jalr

La memoria sigue el formato little-endian de RISC-V. Los programas se cargan en la direccion `0x00000000`. El registro `x0` esta protegido y siempre retorna 0.

---

## Features

- Ejecucion completa y ejecucion paso a paso (debug interactivo con sesiones)
- Carga de binarios crudos (.bin) desde el navegador
- Descarga del programa ensamblado como .bin para usarlo en otros simuladores
- Inspeccion de los 32 registros (con nombres ABI: zero, ra, sp, gp, etc.)
- Visor de memoria en hex con representacion ASCII
- Consola de ejecucion con mensajes de error explicitos ante instrucciones invalidas
- Deteccion de posibles loops infinitos (limite configurable de pasos)
- Contenedorizacion completa con Docker y Docker Compose

---

## Como se usa

1. Se escribe el programa en el editor de codigo (assembly RISC-V)
2. Se hace click en **Compile and Run** para ver el resultado final, o en **Debug** para ir paso a paso
3. Con **Step Into** se avanza instruccion por instruccion viendo como cambian registros y memoria
4. Con **File** se puede cargar un .bin ya compilado externamente (ej. desde CPUlator)
5. Con **Download .bin** se descarga el binario del programa actual
