# riscvtest.s
# Prueba: add, sub, and, or, slt, addi, lw, sw, beq, jal
# Resultado esperado: escribe 25 (0x19) en la direccion 100 (0x64)

.section .text
.globl main
main:
    addi x1, x0, 5       # x1 = 5
    addi x2, x0, 10      # x2 = 10
    add  x3, x1, x2      # x3 = 15
    addi x4, x0, 10      # x4 = 10
    sub  x5, x3, x4      # x5 = 15 - 10 = 5
    and  x6, x1, x2      # x6 = 5 & 10 = 0
    ori  x6, x6, 3       # x6 = 3
    or   x7, x1, x2      # x7 = 5 | 10 = 15
    slt  x8, x1, x2      # x8 = 1 (5 < 10)
    add  x9, x3, x5      # x9 = 15 + 5 = 20
    add  x9, x9, x8      # x9 = 21
    add  x9, x9, x6      # x9 = 24
    addi x9, x9, 1       # x9 = 25

    # Guardar 25 en direccion 100
    addi x10, x0, 100    # x10 = 100 (direccion destino)
    sw   x9, 0(x10)      # mem[100] = 25

    # Verificar con lw
    lw   x11, 0(x10)     # x11 = mem[100] = 25

    # Probar beq: si x11 == x9, salta a done
    beq  x11, x9, done
    addi x12, x0, -1     # solo llega aqui si falla

done:
    addi x0, x0, 0       # nop - fin
