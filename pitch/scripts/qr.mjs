// Writes the website QR code for the closing slide as a crisp SVG.
// Usage: node pitch/scripts/qr.mjs <url> <out.svg>
import { writeFileSync } from 'node:fs';
import qrcode from '../../plugins/attention/scripts/vendor/qrcode.mjs';

const [url = 'https://home.cit.tum.de/~wilk/hack26/', out = 'pitch/assets/art/site-qr.svg'] = process.argv.slice(2);
const qr = qrcode(0, 'M');
qr.addData(url);
qr.make();

const n = qr.getModuleCount();
let path = '';
for (let y = 0; y < n; y++) {
  for (let x = 0; x < n; x++) {
    if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  }
}
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path fill="#1c3023" d="${path}"/></svg>\n`);
console.log(`${out}: ${n}x${n} modules for ${url}`);
