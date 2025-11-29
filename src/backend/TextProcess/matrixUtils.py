import math
import random
import numpy as np

def transposeMatrix (matrix) :
    rowAwal = len(matrix)
    colAwal = len(matrix[0])

    hasil = [[0 for j in range(rowAwal)] for i in range(colAwal)]

    for i in range(rowAwal) :
        for j in range(colAwal) :
            hasil[j][i] = matrix[i][j]

    return hasil

def normalisasiKolom (matrix) : 
    newMatrix = matrix[:]

    row = len(newMatrix)
    col = len(newMatrix[0])

    sumCol = [0 for j in range (col)]

    # hitung sum tiap kolomnya
    for i in range (row) :
        for j in range (col) :
            sumCol[j] += newMatrix[i][j]

    for i in range (row) :
        for j in range (col) :
            if (sumCol[j] != 0) :
                newMatrix[i][j] /= sumCol[j]

    return newMatrix

def normalisasiBaris (matrix) : 
    newMatrix = matrix[:]

    row = len(newMatrix)
    col = len(newMatrix[0])

    sumRow = [0 for i in range (row)]

    # hitung sum tiap kolomnya
    for i in range (row) :
        for j in range (col) :
            sumRow[i] += newMatrix[i][j]

    for i in range (row) :
        for j in range (col) :
            if sumRow[i] != 0:
                newMatrix[i][j] /= sumRow[i]

    return newMatrix

def normalisasiVector (vector) : 
    newVector = vector[:]

    size = len(newVector)

    norm = normaVektor(newVector) # norma itu panjang

    if norm == 0 :
        return newVector

    for i in range (size) :
        newVector[i][0] /= norm

    return newVector

def buatVectorRandom (size) :
    res = [[0 for j in range(1)] for i in range(size)]

    for i in range(size) :
        res[i][0] = random.random()
    
    return res

def kaliMatrix (mat1, mat2) : # ini fungsi buat kali matriks yang biasa, asumsi ukuran selalu udah bener
    colMat1 = len(mat1[0]) # sama dengan juga rowMat2
    rowHasil = len(mat1)
    colHasil = len(mat2[0])

    hasil = [[0 for j in range(colHasil)] for i in range(rowHasil)]

    for i in range (rowHasil) :
        for j in range(colHasil) :
            val = 0
            for k in range(colMat1) :
                val += mat1[i][k] * mat2[k][j]
            hasil[i][j] = val
        
    return hasil
    
    # return mat1 @ mat2

def kaliMatrixVector (matrix, vector) :
    row = len(matrix)
    col = len(matrix[0])
    hasil = [[0 for j in range(col)] for i in range(row)]

    for i in range (row) :
        for j in range(col) :
            hasil[i][j] = matrix[i][j] * vector[i][0]
    
    return hasil

def kaliSkalarMatrix (matrix, k) :
    row = len(matrix)
    col = len(matrix[0])
    hasil = [[0 for j in range(col)] for i in range(row)]

    for i in range (row) :
        for j in range(col) :
            hasil[i][j] = matrix[i][j] * k
    
    return hasil

def kurangMatrix (mat1, mat2) :
    row = len(mat1)
    col = len(mat1[0])
    hasil = [[0 for j in range(col)] for i in range(row)]

    for i in range (row) :
        for j in range(col) :
            hasil[i][j] = mat1[i][j] - mat2[i][j]
    
    return hasil

def normaVektor (vector) :
    hasil = 0
    dimensi = len(vector)

    for i in range (dimensi) :
        hasil += vector[i][0]**2
    
    hasil = math.sqrt(hasil)
    return hasil

def normaVektor2 (vector) :
    hasil = 0
    dimensi = len(vector[0])

    for i in range (dimensi) :
        hasil += vector[0][i]**2
    
    hasil = math.sqrt(hasil)
    return hasil

def normaVektorBaris (vector) :
    hasil = 0
    dimensi = len(vector)

    for i in range (dimensi) :
        hasil += vector[i]**2
    
    return math.sqrt(hasil)

def printMatrix (matrix) :
    row = len(matrix)
    col = len(matrix[0])

    for i in range (row) :
        for j in range(col) :    
            print(matrix[i][j], end = " ")
        print()

def MatKeVektor (matrix) :
    vector = [0 for i in range(len(matrix))]

    for i in range(len(matrix)) :
        vector[i] = matrix[i][0]
    
    return vector

