import encodeQR, { type ErrorCorrection } from "qr";

export interface QrCodeLogo {
  offset: number;
  size: number;
}

export interface QrCode {
  size: number;
  path: string;
  logo?: QrCodeLogo;
}

const margin = 4;
const logoShare = 1 / 4;
const logoPadding = 0.5;

const strongestFit = (
  value: string,
  [correction, ...weaker]: readonly [ErrorCorrection, ...ErrorCorrection[]],
): { correction: ErrorCorrection; modules: boolean[][] } => {
  try {
    return {
      correction,
      modules: encodeQR(value, "raw", { ecc: correction, border: margin }),
    };
  } catch (error) {
    const [next, ...rest] = weaker;
    if (next === undefined) throw error;
    return strongestFit(value, [next, ...rest]);
  }
};

const oddAtMost = (value: number) => Math.floor((value - 1) / 2) * 2 + 1;

export function qrCode(value: string, { logo = false } = {}): QrCode {
  const { correction, modules } = strongestFit(
    value,
    logo ? ["high", "medium", "low"] : ["medium", "low"],
  );
  const size = modules.length;
  const cleared = logo && correction === "high" ? oddAtMost((size - 2 * margin) * logoShare) : 0;
  const start = (size - cleared) / 2;
  const isCleared = (index: number) => index >= start && index < start + cleared;
  if (value === "") return { size, path: "" };
  let path = "";
  for (const [y, row] of modules.entries()) {
    const isDark = (x: number) => row[x] === true && !(isCleared(x) && isCleared(y));
    for (let x = 0; x < size; x++) {
      if (!isDark(x)) continue;
      const from = x;
      while (isDark(x + 1)) x++;
      path += `M${from} ${y}h${x + 1 - from}v1H${from}z`;
    }
  }
  return {
    size,
    path,
    ...(cleared > 0 && {
      logo: { offset: start + logoPadding, size: cleared - 2 * logoPadding },
    }),
  };
}
