// QR rendering for the terminal (Unicode half blocks) and for HTML (SVG).
import qrcode from '../vendor/qrcode.mjs';

// Encode text as UTF-8 bytes (the EPC payload declares character set 1 = UTF-8).
qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

/** Build a QR code with error correction level M, as the EPC guideline asks. */
export function makeQr(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return { size: n, dark: (r, c) => r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c) };
}

/**
 * Render with half blocks: one text row holds two module rows.
 * Black on a forced white background, so it scans in light and dark terminals.
 */
export function toTerminal(qr, { quiet = 4, color = true } = {}) {
  const start = -quiet;
  const end = qr.size + quiet;
  const on = color ? '\x1b[30;47m' : '';
  const off = color ? '\x1b[0m' : '';
  const rows = [];
  for (let r = start; r < end; r += 2) {
    let line = '';
    for (let c = start; c < end; c += 1) {
      const top = qr.dark(r, c);
      const bottom = r + 1 < end && qr.dark(r + 1, c);
      line += top && bottom ? '█' : top ? '▀' : bottom ? '▄' : ' ';
    }
    rows.push(on + line + off);
  }
  return rows.join('\n');
}

/** A crisp, scalable SVG with a 4-module quiet zone. */
export function toSvg(qr, { quiet = 4, label = 'QR code' } = {}) {
  const dim = qr.size + quiet * 2;
  let d = '';
  for (let r = 0; r < qr.size; r += 1) {
    for (let c = 0; c < qr.size; c += 1) {
      if (qr.dark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${dim}" height="${dim}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
