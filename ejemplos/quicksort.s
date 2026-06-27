# quicksort.s
# Ordena {6, 4, 3, 2, 1, 8, 9} en 0x1000
# Resultado: {1, 2, 3, 4, 6, 8, 9} en 0x1000

.section .text
.globl main
main:
    lui  sp, 64          # sp = 0x40000
    lui  a0, 1           # a0 = 0x1000

    addi t0, x0, 6
    sw   t0, 0(a0)
    addi t0, x0, 4
    sw   t0, 4(a0)
    addi t0, x0, 3
    sw   t0, 8(a0)
    addi t0, x0, 2
    sw   t0, 12(a0)
    addi t0, x0, 1
    sw   t0, 16(a0)
    addi t0, x0, 8
    sw   t0, 20(a0)
    addi t0, x0, 9
    sw   t0, 24(a0)

    addi a1, x0, 0
    addi a2, x0, 6
    jal  ra, quicksort

done:
    addi x0, x0, 0

# quicksort(a0=base, a1=low, a2=high)
# frame: [sp+0]=ra [sp+4]=base [sp+8]=low [sp+12]=high [sp+16]=pivot
quicksort:
    addi sp, sp, -20
    sw   ra,   0(sp)
    sw   a0,   4(sp)
    sw   a1,   8(sp)
    sw   a2,  12(sp)

    bge  a1, a2, qs_ret  # low >= high -> no hacer nada

    jal  ra, partition   # devuelve pivot en a3
    sw   a3,  16(sp)     # guardar pivot

    # left: quicksort(base, low, pivot-1)
    lw   a0,   4(sp)
    lw   a1,   8(sp)
    lw   a2,  16(sp)
    addi a2, a2, -1
    jal  ra, quicksort

    # right: quicksort(base, pivot+1, high)
    lw   a0,   4(sp)
    lw   a1,  16(sp)
    addi a1, a1, 1
    lw   a2,  12(sp)
    jal  ra, quicksort

qs_ret:
    lw   ra,   0(sp)
    addi sp, sp, 20
    ret

# partition(a0=base, a1=low, a2=high) -> a3=pivot_idx
# frame: [sp+0]=ra
partition:
    addi sp, sp, -4
    sw   ra, 0(sp)

    # pivot = arr[high]
    slli t0, a2, 2
    add  t0, a0, t0
    lw   t2, 0(t0)       # t2 = pivot value

    addi t3, a1, -1      # i = low - 1
    addi t4, a1, 0       # j = low

part_loop:
    bge  t4, a2, part_done   # j >= high -> fin

    slli t0, t4, 2
    add  t0, a0, t0
    lw   t1, 0(t0)       # t1 = arr[j]

    blt  t2, t1, part_next   # arr[j] > pivot -> saltar

    # i++ y swap arr[i], arr[j]
    addi t3, t3, 1
    slli t5, t3, 2
    add  t5, a0, t5      # t5 = &arr[i]
    lw   t6, 0(t5)       # t6 = arr[i]
    sw   t1, 0(t5)       # arr[i] = arr[j]
    sw   t6, 0(t0)       # arr[j] = old arr[i]

part_next:
    addi t4, t4, 1
    beq  x0, x0, part_loop

part_done:
    # swap arr[i+1] con arr[high] (colocar pivot)
    addi t3, t3, 1
    slli t5, t3, 2
    add  t5, a0, t5      # &arr[i+1]
    lw   t6, 0(t5)       # arr[i+1]

    slli t0, a2, 2
    add  t0, a0, t0      # &arr[high]
    lw   t1, 0(t0)       # arr[high] = pivot

    sw   t1, 0(t5)       # arr[i+1] = pivot
    sw   t6, 0(t0)       # arr[high] = old arr[i+1]

    addi a3, t3, 0       # retornar i+1

    lw   ra, 0(sp)
    addi sp, sp, 4
    ret
