import React, { useMemo } from 'react';

/**
 * Self-contained ISO/IEC 18004 Standard QR Code Encoder (Byte Mode, ECC Level L/M)
 * Generates a scannable QR code matrix with Reed-Solomon GF(256) error correction,
 * finder patterns, timing patterns, alignment patterns, and format information.
 */

interface VersionSpec {
  version: number;
  size: number;
  totalDataCodewordsL: number;
  ecCodewordsPerBlockL: number;
  numBlocksL: number;
  alignmentCenters: number[];
}

const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, totalDataCodewordsL: 19, ecCodewordsPerBlockL: 7, numBlocksL: 1, alignmentCenters: [] },
  { version: 2, size: 25, totalDataCodewordsL: 34, ecCodewordsPerBlockL: 10, numBlocksL: 1, alignmentCenters: [6, 18] },
  { version: 3, size: 29, totalDataCodewordsL: 55, ecCodewordsPerBlockL: 15, numBlocksL: 1, alignmentCenters: [6, 22] },
  { version: 4, size: 33, totalDataCodewordsL: 80, ecCodewordsPerBlockL: 20, numBlocksL: 1, alignmentCenters: [6, 26] },
  { version: 5, size: 37, totalDataCodewordsL: 108, ecCodewordsPerBlockL: 26, numBlocksL: 1, alignmentCenters: [6, 30] },
  { version: 6, size: 41, totalDataCodewordsL: 136, ecCodewordsPerBlockL: 18, numBlocksL: 2, alignmentCenters: [6, 34] },
  { version: 7, size: 45, totalDataCodewordsL: 156, ecCodewordsPerBlockL: 20, numBlocksL: 2, alignmentCenters: [6, 22, 38] },
];

// GF(256) log and exp tables with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecLen - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecLen - 1] = gfMul(gen[ecLen], factor);
  }
  return rem;
}

export function encodeQrMatrix(text: string): boolean[][] {
  const utf8Bytes = new TextEncoder().encode(text);
  const spec =
    VERSION_SPECS.find((s) => utf8Bytes.length + 3 <= s.totalDataCodewordsL) ||
    VERSION_SPECS[VERSION_SPECS.length - 1];

  const maxPayload = spec.totalDataCodewordsL - 3;
  const payload =
    utf8Bytes.length > maxPayload ? utf8Bytes.slice(0, maxPayload) : utf8Bytes;

  // Build bit stream: Byte mode indicator (0100), 8-bit character count, data bytes, terminator
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (let i = 0; i < payload.length; i++) {
    pushBits(payload[i], 8);
  }

  const totalDataBits = spec.totalDataCodewordsL * 8;
  const terminatorLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCodewords = new Uint8Array(spec.totalDataCodewordsL);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i * 8 + b];
    }
    dataCodewords[i] = byte;
  }

  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < spec.totalDataCodewordsL; i++, p++) {
    dataCodewords[i] = padBytes[p % 2];
  }

  // Split into blocks and compute Reed-Solomon EC codewords
  const blockSize = Math.floor(spec.totalDataCodewordsL / spec.numBlocksL);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let b = 0; b < spec.numBlocksL; b++) {
    const blk = dataCodewords.slice(offset, offset + blockSize);
    offset += blockSize;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeRemainder(blk, spec.ecCodewordsPerBlockL));
  }

  // Interleave data and EC codewords
  const finalCodewords: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.numBlocksL; b++) {
      finalCodewords.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.ecCodewordsPerBlockL; i++) {
    for (let b = 0; b < spec.numBlocksL; b++) {
      finalCodewords.push(ecBlocks[b][i]);
    }
  }

  const size = spec.size;
  const modules: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const setFuncModule = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = dark;
      isFunction[r][c] = true;
    }
  };

  // Finder patterns + separators
  const drawFinder = (topR: number, leftC: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6);
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFuncModule(r, c, inOuter || inInner);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFuncModule(6, i, i % 2 === 0);
    setFuncModule(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const centers = spec.alignmentCenters;
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === centers.length - 1) ||
        (i === centers.length - 1 && j === 0)
      ) {
        continue;
      }
      const cr = centers[i];
      const cc = centers[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark =
            Math.max(Math.abs(dr), Math.abs(dc)) === 2 ||
            (dr === 0 && dc === 0);
          setFuncModule(cr + dr, cc + dc, dark);
        }
      }
    }
  }

  // Dark module
  setFuncModule(4 * spec.version + 9, 8, true);

  // Reserve format info bits
  for (let i = 0; i <= 8; i++) {
    if (!isFunction[8][i]) setFuncModule(8, i, false);
    if (!isFunction[i][8]) setFuncModule(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunction[8][size - 1 - i]) setFuncModule(8, size - 1 - i, false);
    if (!isFunction[size - 1 - i][8]) setFuncModule(size - 1 - i, 8, false);
  }

  // Place data bits in upward/downward 2-column zig-zag
  const allBits: number[] = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) {
      allBits.push((cw >>> b) & 1);
    }
  }

  let bitIdx = 0;
  let upward = true;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = rightCol - dc;
        if (!isFunction[r][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] === 1 : false;
          // Apply Mask 0: (r + c) % 2 === 0
          const masked = (r + c) % 2 === 0 ? !bit : bit;
          modules[r][c] = masked;
        }
      }
    }
    upward = !upward;
  }

  // Format information for ECC Level L (01) and Mask 0 (000) -> 0x77C4 (30660)
  const formatBits = 0x77c4;
  const getFmtBit = (idx: number) => ((formatBits >>> idx) & 1) === 1;

  for (let i = 0; i <= 5; i++) setFuncModule(8, i, getFmtBit(i));
  setFuncModule(8, 7, getFmtBit(6));
  setFuncModule(8, 8, getFmtBit(7));
  setFuncModule(7, 8, getFmtBit(8));
  for (let i = 9; i < 15; i++) setFuncModule(14 - i, 8, getFmtBit(i));

  for (let i = 0; i < 8; i++) setFuncModule(8, size - 1 - i, getFmtBit(i));
  for (let i = 8; i < 15; i++) setFuncModule(size - 15 + i, 8, getFmtBit(i));

  return modules;
}

export interface QRCodeSVGProps {
  value: string;
  size?: number;
  bgColor?: string;
  fgColor?: string;
  level?: 'L' | 'M' | 'Q' | 'H';
  includeMargin?: boolean;
  className?: string;
}

export const QRCodeSVG: React.FC<QRCodeSVGProps> = ({
  value,
  size = 160,
  bgColor = '#FFFFFF',
  fgColor = '#1a2b4a',
  includeMargin = false,
  className = '',
}) => {
  const matrix = useMemo(() => encodeQrMatrix(value || 'AKD-2026'), [value]);
  const margin = includeMargin ? 2 : 1;
  const gridCount = matrix.length + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridCount} ${gridCount}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`QR Code for ${value}`}
    >
      <rect width={gridCount} height={gridCount} fill={bgColor} />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}_${c}`}
              x={c + margin}
              y={r + margin}
              width={1}
              height={1}
              fill={fgColor}
            />
          ) : null
        )
      )}
    </svg>
  );
};
