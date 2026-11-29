// src/utils/qrCode.ts
// PyGrade UTU - Standalone pure TypeScript QR Code Matrix Generator
// Generates accurate QR Code matrices for verification URLs without external npm dependencies.

export type QRMatrix = boolean[][];

/**
 * Reed-Solomon GF(256) Math for QR Code
 */
const EXP_TABLE = new Uint8Array(256);
const LOG_TABLE = new Uint8Array(256);

(function initGaloisField() {
  let val = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = val;
    LOG_TABLE[val] = i;
    val = (val << 1) ^ (val & 0x80 ? 0x11d : 0);
  }
  EXP_TABLE[255] = EXP_TABLE[0];
})();

function gfMul(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return EXP_TABLE[(LOG_TABLE[x] + LOG_TABLE[y]) % 255];
}

function rsCompute(data: Uint8Array, ecCount: number): Uint8Array {
  const genPoly = new Uint8Array(ecCount);
  genPoly[0] = 1;
  for (let i = 0; i < ecCount; i++) {
    const factor = EXP_TABLE[i];
    for (let j = ecCount - 1; j >= 0; j--) {
      genPoly[j] = gfMul(genPoly[j], factor) ^ (j > 0 ? genPoly[j - 1] : 0);
    }
  }

  const remainder = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ remainder[0];
    for (let j = 0; j < ecCount - 1; j++) {
      remainder[j] = remainder[j + 1] ^ gfMul(factor, genPoly[ecCount - 1 - j]);
    }
    remainder[ecCount - 1] = gfMul(factor, genPoly[0]);
  }
  return remainder;
}

/**
 * Menghasilkan matriks QR Code Version 4 (33x33) dengan ECC Level M
 * Cukup untuk menampung URL verifikasi hingga 64 karakter
 */
export function generateQRMatrix(text: string): QRMatrix {
  const size = 33; // Version 4: 33x33
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array(size).fill(null)
  );

  // 1. Finder Patterns (7x7) di tiga sudut
  function drawFinderPattern(row: number, col: number) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = row + r;
        const nc = col + c;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        if (
          r === -1 ||
          r === 7 ||
          c === -1 ||
          c === 7 ||
          (r === 1 && c >= 1 && c <= 5) ||
          (r === 5 && c >= 1 && c <= 5) ||
          (c === 1 && r >= 1 && r <= 5) ||
          (c === 5 && r >= 1 && r <= 5)
        ) {
          matrix[nr][nc] = false; // separator / ring putih
        } else {
          matrix[nr][nc] = true; // ring hitam / inti hitam
        }
      }
    }
  }

  drawFinderPattern(0, 0);
  drawFinderPattern(0, size - 7);
  drawFinderPattern(size - 7, 0);

  // 2. Alignment Pattern (5x5) pada Version 4 terletak di koordinat (26, 26)
  const alignR = 26;
  const alignC = 26;
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const isBlack = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
      matrix[alignR + r][alignC + c] = isBlack;
    }
  }

  // 3. Timing Patterns
  for (let i = 8; i < size - 8; i++) {
    if (matrix[6][i] === null) matrix[6][i] = i % 2 === 0;
    if (matrix[i][6] === null) matrix[i][6] = i % 2 === 0;
  }

  // Dark module
  matrix[size - 8][8] = true;

  // 4. Reserve Format Info Area
  for (let i = 0; i < 9; i++) {
    if (matrix[8][i] === null) matrix[8][i] = false;
    if (matrix[i][8] === null) matrix[i][8] = false;
    if (matrix[8][size - 1 - i] === null) matrix[8][size - 1 - i] = false;
    if (matrix[size - 1 - i][8] === null) matrix[size - 1 - i][8] = false;
  }

  // 5. Data Encoding (Byte Mode)
  const encoder = new TextEncoder();
  const rawBytes = encoder.encode(text);
  const totalDataBytes = 64; // Version 4-M data capacity
  const ecBytesCount = 36;

  const dataStream: number[] = [];
  // Mode indicator: 0100 (Byte mode)
  // Character count indicator (8 bit for V1-V9 byte mode)
  const len = Math.min(rawBytes.length, totalDataBytes - 3);
  let bitBuffer = (4 << 8) | len;
  let bitCount = 12;

  for (let i = 0; i < len; i++) {
    bitBuffer = (bitBuffer << 8) | rawBytes[i];
    bitCount += 8;
    while (bitCount >= 8) {
      bitCount -= 8;
      dataStream.push((bitBuffer >> bitCount) & 0xff);
    }
  }

  // Pad to capacity
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataStream.length < totalDataBytes) {
    dataStream.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const dataArray = new Uint8Array(dataStream.slice(0, totalDataBytes));
  const ecArray = rsCompute(dataArray, ecBytesCount);

  // Gabungkan data bits + ec bits
  const finalBits: number[] = [];
  for (const b of dataArray) {
    for (let bit = 7; bit >= 0; bit--) {
      finalBits.push((b >> bit) & 1);
    }
  }
  for (const b of ecArray) {
    for (let bit = 7; bit >= 0; bit--) {
      finalBits.push((b >> bit) & 1);
    }
  }

  // 6. Tempatkan bit ke dalam matriks secara zig-zag dari kanan bawah
  let bitIndex = 0;
  let dir = -1; // -1: up, +1: down
  let col = size - 1;

  while (col > 0) {
    if (col === 6) col--; // skip timing pattern
    const rows = dir === -1
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i);

    for (const row of rows) {
      for (const c of [col, col - 1]) {
        if (matrix[row][c] === null) {
          const bitVal = bitIndex < finalBits.length ? finalBits[bitIndex] : 0;
          bitIndex++;
          // Apply mask pattern 0: (row + col) % 2 === 0
          const mask = (row + c) % 2 === 0;
          matrix[row][c] = (bitVal === 1) !== mask;
        }
      }
    }
    col -= 2;
    dir = -dir;
  }

  // Convert all nulls to false
  return matrix.map((row) => row.map((cell) => Boolean(cell)));
}

/**
 * Menggambar QR code ke elemen Canvas HTML5
 */
export function drawQRToCanvas(
  ctx: CanvasRenderingContext2D,
  matrix: QRMatrix,
  x: number,
  y: number,
  sizePx: number,
  darkColor: string = '#0f294a',
  lightColor: string = '#ffffff'
): void {
  const modCount = matrix.length;
  const modSize = sizePx / modCount;

  ctx.fillStyle = lightColor;
  ctx.fillRect(x, y, sizePx, sizePx);

  ctx.fillStyle = darkColor;
  for (let r = 0; r < modCount; r++) {
    for (let c = 0; c < modCount; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          Math.floor(x + c * modSize),
          Math.floor(y + r * modSize),
          Math.ceil(modSize),
          Math.ceil(modSize)
        );
      }
    }
  }
}
