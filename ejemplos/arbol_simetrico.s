# arbol_simetrico.s
# Evalua si el arbol completo aplanado {6, 4, 4, 1, 2, 2, 1} en 0x1000
# es simetrico. Resultado esperado: a0 = 1 (true)
#
# Arbol aplanado (indices 0..6):
#        6         <- nodo 0
#      4   4       <- nodos 1, 2
#    1  2  2  1   <- nodos 3, 4, 5, 6
#
# is_symmetric: compara espejo. Para nodo i en nivel:
#   Hijo izquierdo de i = 2*i+1
#   Hijo derecho de i   = 2*i+2
# Un arbol es simetrico si el subarbol izquierdo es espejo del derecho.
# Comparamos pares: (1,2), (3,6), (4,5)

.section .text
.globl main
main:
    addi sp, x0, 2016     # sp = 0x07E0 (visible en memory map 0x0000-0x1FFF)
    lui  a0, 1            # a0 = 0x1000

    addi t0, x0, 6
    sw   t0, 0(a0)        # arr[0] = 6  (raiz)
    addi t0, x0, 4
    sw   t0, 4(a0)        # arr[1] = 4
    addi t0, x0, 4
    sw   t0, 8(a0)        # arr[2] = 4
    addi t0, x0, 1
    sw   t0, 12(a0)       # arr[3] = 1
    addi t0, x0, 2
    sw   t0, 16(a0)       # arr[4] = 2
    addi t0, x0, 2
    sw   t0, 20(a0)       # arr[5] = 2
    addi t0, x0, 1
    sw   t0, 24(a0)       # arr[6] = 1

    # Llamar is_symmetric(base=a0, size=7)
    addi a1, x0, 7
    jal  ra, is_symmetric
    # a0 = 1 si es simetrico, 0 si no

done:
    addi x0, x0, 0        # fin

# -------------------------------------------------
# is_symmetric(a0=base, a1=size) -> a0 = 1/0
# Compara pares espejo para un arbol completo de 7 nodos
# -------------------------------------------------
is_symmetric:
    addi sp, sp, -4
    sw   ra, 0(sp)

    # Comparar par (1, 2)
    lw   t0, 4(a0)        # arr[1]
    lw   t1, 8(a0)        # arr[2]
    bne  t0, t1, not_sym

    # Comparar par (3, 6)
    lw   t0, 12(a0)       # arr[3]
    lw   t1, 24(a0)       # arr[6]
    bne  t0, t1, not_sym

    # Comparar par (4, 5)
    lw   t0, 16(a0)       # arr[4]
    lw   t1, 20(a0)       # arr[5]
    bne  t0, t1, not_sym

    # Es simetrico
    addi a0, x0, 1
    beq  x0, x0, sym_ret

not_sym:
    addi a0, x0, 0

sym_ret:
    lw   ra, 0(sp)
    addi sp, sp, 4
    ret
