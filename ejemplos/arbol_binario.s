# arbol_binario.s
# BST completo de 15 nodos con valores aleatorios (valido como BST)
# Busca el valor 13 y guarda el camino en 0x0900
#
# Arbol BST (4 niveles, completo):
#
#                   50
#               /        \
#            25              75
#          /    \          /    \
#        12      37      62      88
#       / \     / \     / \     / \
#      7  18  30  44  55  70  80  95
#
# Array en 0x0800 (BFS level-order):
# idx:  0   1   2   3   4   5   6   7   8   9  10  11  12  13  14
# val: 50  25  75  12  37  62  88   7  18  30  44  55  70  80  95
#
# Buscar 30 -> camino: 50 -> 25 -> 37 -> 30
# Camino guardado en 0x0900: [50, 25, 37, 30, 0, 0, ...]  (0 = fin)

.section .text
.globl main
main:
    lui  x5, 1
    addi x5, x5, -2048      # x5 = 0x0800 (base del arbol)

    # --- Cargar BST en 0x0800 ---
    addi x6, x0, 50
    sw   x6,  0(x5)         # arr[0]  = 50 (raiz)
    addi x6, x0, 25
    sw   x6,  4(x5)         # arr[1]  = 25
    addi x6, x0, 75
    sw   x6,  8(x5)         # arr[2]  = 75
    addi x6, x0, 12
    sw   x6, 12(x5)         # arr[3]  = 12
    addi x6, x0, 37
    sw   x6, 16(x5)         # arr[4]  = 37
    addi x6, x0, 62
    sw   x6, 20(x5)         # arr[5]  = 62
    addi x6, x0, 88
    sw   x6, 24(x5)         # arr[6]  = 88
    addi x6, x0, 7
    sw   x6, 28(x5)         # arr[7]  = 7
    addi x6, x0, 18
    sw   x6, 32(x5)         # arr[8]  = 18
    addi x6, x0, 30
    sw   x6, 36(x5)         # arr[9]  = 30
    addi x6, x0, 44
    sw   x6, 40(x5)         # arr[10] = 44
    addi x6, x0, 55
    sw   x6, 44(x5)         # arr[11] = 55
    addi x6, x0, 70
    sw   x6, 48(x5)         # arr[12] = 70
    addi x6, x0, 80
    sw   x6, 52(x5)         # arr[13] = 80
    addi x6, x0, 95
    sw   x6, 56(x5)         # arr[14] = 95

    # --- Buscar valor 30, guardar camino en 0x0900 ---
    # x7 = target
    # x8 = idx actual
    # x9 = nodo leido
    # x10 = puntero al camino (0x0900)
    addi x7, x0, 30         # target = 30
    addi x8, x0, 0          # idx = 0 (raiz)
    lui  x10, 1
    addi x10, x10, -1792    # x10 = 0x0900 (base del camino)

search_loop:
    addi x6, x0, 15
    bge  x8, x6, not_found  # idx >= 15 -> no encontrado

    slli x6, x8, 2
    add  x6, x5, x6
    lw   x9, 0(x6)          # x9 = arr[idx]

    beq  x9, x0, not_found  # nodo vacio

    # guardar nodo actual en el camino
    sw   x9, 0(x10)
    addi x10, x10, 4        # avanzar puntero del camino

    beq  x9, x7, found      # encontrado

    blt  x7, x9, go_left    # target < nodo -> izquierda

    # hijo derecho: idx = idx*2 + 2
    add  x8, x8, x8
    addi x8, x8, 2
    beq  x0, x0, search_loop

go_left:
    # hijo izquierdo: idx = idx*2 + 1
    add  x8, x8, x8
    addi x8, x8, 1
    beq  x0, x0, search_loop

found:
    # marcar fin del camino con 0
    sw   x0, 0(x10)
    beq  x0, x0, done

not_found:
    # guardar -1 para indicar no encontrado
    addi x9, x0, -1
    sw   x9, 0(x10)

done:
    addi x0, x0, 0

# Resultado esperado en memoria desde 0x0900:
# [50, 25, 37, 30, 0]  -> camino de la raiz al nodo 30
