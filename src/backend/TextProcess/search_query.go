package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"errors"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
)

type matchItem struct {
    ID         string  `json:"id"`
    Similarity float64 `json:"similarity"`
}

func escapeJSON(s string) string {
    s = strings.ReplaceAll(s, "\\", "\\\\")
    s = strings.ReplaceAll(s, "\"", "\\\"")
    s = strings.ReplaceAll(s, "\n", "\\n")
    s = strings.ReplaceAll(s, "\r", "\\r")
    return s
}

func loadStringList(path string) ([]string, error) {
    f, err := os.Open(path)
    if err != nil {
        return nil, err
    }
    defer f.Close()
    var out []string
    sc := bufio.NewScanner(f)
    for sc.Scan() {
        line := strings.TrimSpace(sc.Text())
        if line != "" {
            out = append(out, line)
        }
    }
    return out, sc.Err()
}

func loadFloatArray(path string) ([]float64, error) {
    b, err := os.ReadFile(path)
    if err != nil {
        return nil, err
    }
    if len(b)%8 != 0 {
        return nil, errors.New("invalid float array length")
    }
    n := len(b) / 8
    arr := make([]float64, n)
    for i := 0; i < n; i++ {
        bits := binary.LittleEndian.Uint64(b[i*8 : (i+1)*8])
        arr[i] = math.Float64frombits(bits)
    }
    return arr, nil
}

func loadMatrix(path string) ([][]float64, error) {
    f, err := os.Open(path)
    if err != nil {
        return nil, err
    }
    defer f.Close()
    rd := bufio.NewReader(f)
    header, err := rd.ReadString('\n')
    if err != nil {
        return nil, err
    }
    header = strings.TrimSpace(header)
    parts := strings.Fields(header)
    if len(parts) < 2 {
        return nil, errors.New("invalid matrix header")
    }
    rows, _ := strconv.Atoi(parts[0])
    cols, _ := strconv.Atoi(parts[1])
    // Read remaining as binary little-endian float64
    data, err := os.ReadFile(path)
    if err != nil {
        return nil, err
    }
    // Skip header bytes
    // Re-open to get exact header length in bytes already read by rd
    // Simpler: reopen and discard first line with Scanner to know exact offset
    f2, _ := os.Open(path)
    defer f2.Close()
    sc := bufio.NewScanner(f2)
    sc.Scan()
    off := len(sc.Bytes()) + 1 // +1 for newline
    bin := data[off:]
    if len(bin) != rows*cols*8 {
        return nil, errors.New("invalid matrix binary length")
    }
    mat := make([][]float64, rows)
    for r := 0; r < rows; r++ {
        row := make([]float64, cols)
        for c := 0; c < cols; c++ {
            idx := (r*cols + c) * 8
            bits := binary.LittleEndian.Uint64(bin[idx : idx+8])
            row[c] = math.Float64frombits(bits)
        }
        mat[r] = row
    }
    return mat, nil
}

func cosine(a, b []float64) float64 {
    var dot, na, nb float64
    for i := 0; i < len(a) && i < len(b); i++ {
        dot += a[i] * b[i]
        na += a[i] * a[i]
        nb += b[i] * b[i]
    }
    if na == 0 || nb == 0 {
        return 0
    }
    return dot / (math.Sqrt(na) * math.Sqrt(nb))
}

func runSearchFile(txtPath string, topK int) error {
    // Locate baseDir relative to executable
    exePath, err := os.Executable()
    if err != nil { return err }
    exeDir := filepath.Dir(exePath)
    baseDir := filepath.Join(exeDir, "..", "..", "..")
    baseDir, _ = filepath.Abs(baseDir)
    preproc := filepath.Join(baseDir, "data", "preproc")

    // Load resources
    termList, err := loadStringList(filepath.Join(preproc, "listKata.npy"))
    if err != nil { return err }
    idf, err := loadFloatArray(filepath.Join(preproc, "matIDF_database.npy"))
    if err != nil { return err }
    U, err := loadMatrix(filepath.Join(preproc, "U_database.npy"))
    if err != nil { return err }
    sigma, err := loadFloatArray(filepath.Join(preproc, "sigma_database.npy"))
    if err != nil { return err }
    Dmat, err := loadMatrix(filepath.Join(preproc, "D_database.npy"))
    if err != nil { return err }
    metaBytes, err := os.ReadFile(filepath.Join(preproc, "txt_metadata.json"))
    if err != nil { return err }
    var metadata []map[string]string
    if err := json.Unmarshal(metaBytes, &metadata); err != nil { return err }

    // Build term index
    termIndex := make(map[string]int, len(termList))
    for i, t := range termList { termIndex[t] = i }

    // Read and preprocess query text (same as PreprocessText)
    rawBytes, err := os.ReadFile(txtPath)
    if err != nil { return err }
    tokens := PreprocessText(string(rawBytes))

    // Count terms and build TF vector
    counts := make(map[int]float64)
    var total float64
    for _, tok := range tokens {
        if idx, ok := termIndex[tok]; ok {
            counts[idx]++
            total++
        }
    }

    M := len(termList)
    qTFIDF := make([]float64, M)
    if total > 0 {
        for idx, c := range counts {
            tf := c / total
            if idx >= 0 && idx < len(idf) {
                qTFIDF[idx] = tf * idf[idx]
            }
        }
    }

    // Project: q^T @ U (M x k) -> (k), then divide by sigma
    k := len(U[0])
    qk := make([]float64, k)
    for m := 0; m < M; m++ {
        v := qTFIDF[m]
        if v == 0 { continue }
        row := U[m]
        for j := 0; j < k; j++ {
            qk[j] += v * row[j]
        }
    }
    for j := 0; j < k; j++ {
        s := sigma[j]
        if s == 0 { s = 1e-12 }
        qk[j] /= s
    }

    // Compute cosine similarity against each document row in Dmat
    type pair struct { idx int; score float64 }
    arr := make([]pair, 0, len(Dmat))
    for i := 0; i < len(Dmat); i++ {
        score := cosine(Dmat[i], qk)
        arr = append(arr, pair{idx: i, score: score})
    }
    sort.Slice(arr, func(i, j int) bool { return arr[i].score > arr[j].score })
    if topK > len(arr) { topK = len(arr) }

    // Map to IDs using metadata order
    matches := make([]matchItem, 0, topK)
    for i := 0; i < topK; i++ {
        idx := arr[i].idx
        id := ""
        if idx >= 0 && idx < len(metadata) {
            id = metadata[idx]["id"]
        } else {
            id = strconv.Itoa(idx)
        }
        matches = append(matches, matchItem{ID: id, Similarity: arr[i].score})
    }

    out := map[string]any{"matches": matches}
    enc := json.NewEncoder(os.Stdout)
    if err := enc.Encode(out); err != nil { return err }
    return nil
}
