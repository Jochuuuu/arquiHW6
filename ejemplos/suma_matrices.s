# suma_matrices.s
# Suma dos matrices 3x3 y guarda el resultado en una tercera
#
# A en 0x1000:        B en 0x1024:        C = A+B en 0x1048:
#   1  2  3             9  8  7             10 10 10
#   4  5  6             6  5  4             10 10 10
#   7  8  9             3  2  1             10 10 10

.section .text
.globl main
main:
    lui  sp, 64          # sp = 0x40000
    lui  a0, 1           # a0 = 0x1000 (matriz A)
    lui  a1, 1
    addi a1, a1, 36      # a1 = 0x1024 (matriz B)
    lui  a2, 1
    addi a2, a2, 72      # a2 = 0x1048 (matriz C resultado)

    # Cargar matriz A en 0x1000
    addi t0, x0, 1
    sw   t0, 0(a0)
    addi t0, x0, 2
    sw   t0, 4(a0)
    addi t0, x0, 3
    sw   t0, 8(a0)
    addi t0, x0, 4
    sw   t0, 12(a0)
    addi t0, x0, 5
    sw   t0, 16(a0)
    addi t0, x0, 6
    sw   t0, 20(a0)
    addi t0, x0, 7
    sw   t0, 24(a0)
    addi t0, x0, 8
    sw   t0, 28(a0)
    addi t0, x0, 9
    sw   t0, 32(a0)

    # Cargar matriz B en 0x1024
    addi t0, x0, 9
    sw   t0, 0(a1)
    addi t0, x0, 8
    sw   t0, 4(a1)
    addi t0, x0, 7
    sw   t0, 8(a1)
    addi t0, x0, 6
    sw   t0, 12(a1)
    addi t0, x0, 5
    sw   t0, 16(a1)
    addi t0, x0, 4
    sw   t0, 20(a1)
    addi t0, x0, 3
    sw   t0, 24(a1)
    addi t0, x0, 2
    sw   t0, 28(a1)
    addi t0, x0, 1
    sw   t0, 32(a1)

    # Sumar A + B -> C usando loop
    addi t3, x0, 9       # contador = 9 elementos
    addi t4, x0, 0       # offset = 0

loop:
    beq  t3, x0, done

    add  t5, a0, t4      # &A[i]
    lw   t0, 0(t5)       # t0 = A[i]

    add  t5, a1, t4      # &B[i]
    lw   t1, 0(t5)       # t1 = B[i]

    add  t2, t0, t1      # t2 = A[i] + B[i]

    add  t5, a2, t4      # &C[i]
    sw   t2, 0(t5)       # C[i] = t2

    addi t4, t4, 4       # offset += 4
    addi t3, t3, -1      # contador--
    beq  x0, x0, loop

done:
    addi x0, x0, 0
