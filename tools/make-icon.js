/* Generates electron/assets/{icon.png,icon.ico} — pure Node, no dependencies.
 * Teal rounded square + white medical cross. Run: node tools/make-icon.js */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const SIZE = 256;

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function toPng(rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([header, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

// Colors: deep teal → bright teal gradient, white cross
function lerp(a, b, t) { return Math.round(a + (b - a) * t); }

function paint() {
  const px = new Uint8ClampedArray(SIZE * SIZE * 4);
  const top = [13, 148, 136];    // #0d9488
  const bot = [6, 110, 105];
  const R = 56; // corner radius
  const cx = SIZE / 2, cy = SIZE / 2;
  // cross geometry (centered, rounded arms)
  const armW = 52, armL = 168; // arm width, total length
  const inCross = (x, y) => {
    const dx = Math.abs(x - cx), dy = Math.abs(y - cy);
    return (dx <= armW / 2 && dy <= armL / 2) || (dy <= armW / 2 && dx <= armL / 2);
  };
  const inRoundRect = (x, y) => {
    if (x >= R && x < SIZE - R) return true;
    if (y >= R && y < SIZE - R) return true;
    const corners = [[R, R], [SIZE - R, R], [R, SIZE - R], [SIZE - R, SIZE - R]];
    return corners.some(([qx, qy]) => (x - qx) ** 2 + (y - qy) ** 2 <= R * R);
  };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      if (!inRoundRect(x + 0.5, y + 0.5)) continue; // transparent
      const t = y / (SIZE - 1);
      let r = lerp(top[0], bot[0], t), g = lerp(top[1], bot[1], t), b = lerp(top[2], bot[2], t);
      if (inCross(x + 0.5, y + 0.5)) { r = 255; g = 255; b = 255; }
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
    }
  }
  return px;
}

function toIco(png) {
  // PNG-compressed ICO (Vista+): header + 1 dir entry + PNG blob
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // count
  const entry = Buffer.alloc(16);
  entry[0] = 0; // 256 → 0
  entry[1] = 0;
  entry[2] = 0; // palette
  entry[3] = 0;
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(6 + 16, 12); // offset
  return Buffer.concat([header, entry, png]);
}

const dir = path.join(__dirname, "..", "electron", "assets");
fs.mkdirSync(dir, { recursive: true });
const png = toPng(paint(), SIZE, SIZE);
fs.writeFileSync(path.join(dir, "icon.png"), png);
fs.writeFileSync(path.join(dir, "icon.ico"), toIco(png));
console.log("icon.png + icon.ico written to electron/assets");
