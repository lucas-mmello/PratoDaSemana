import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function chunk(type, data) {
  const name = Buffer.from(type); const body = Buffer.concat([name, data]); let crc = 0xffffffff
  for (const byte of body) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8)
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4); checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
  return Buffer.concat([length, body, checksum])
}
function icon(size, maskable = false) {
  const scale = 2; const width = size * scale; const pixels = Buffer.alloc(width * width * 4)
  const paint = (x, y, color) => { if (x < 0 || y < 0 || x >= width || y >= width) return; const i = (y * width + x) * 4; pixels.set(color, i) }
  const green = [62, 115, 98, 255]; const white = [255, 255, 255, 255]; const gold = [226, 166, 74, 255]
  const radius = maskable ? 0 : width * 0.27
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const dx = Math.max(radius - x, 0, x - (width - radius - 1)); const dy = Math.max(radius - y, 0, y - (width - radius - 1))
    if (dx * dx + dy * dy <= radius * radius) paint(x, y, green)
  }
  const factor = width / 64 * (maskable ? 0.76 : 1); const offset = (width - 64 * factor) / 2
  function dot(x, y, r, color) {
    const cx = offset + x * factor; const cy = offset + y * factor; const rad = r * factor
    for (let py = Math.floor(cy - rad); py <= cy + rad; py++) for (let px = Math.floor(cx - rad); px <= cx + rad; px++) if ((px - cx) ** 2 + (py - cy) ** 2 <= rad ** 2) paint(px, py, color)
  }
  function curve(points, radius, color) {
    for (let i = 0; i <= 200; i++) {
      const t = i / 200; const u = 1 - t
      const coord = (axis) => u ** 3 * points[0][axis] + 3 * u ** 2 * t * points[1][axis] + 3 * u * t ** 2 * points[2][axis] + t ** 3 * points[3][axis]
      dot(coord(0), coord(1), radius, color)
    }
  }
  curve([[18,39],[20,25],[33,20],[47,18]], 1.5, white)
  curve([[47,18],[46,34],[40,45],[26,46]], 1.5, white)
  curve([[26,46],[21,47],[18,44],[18,39]], 1.5, white)
  curve([[20,45],[25,38],[34,32],[43,26]], 1.25, gold)
  const raw = Buffer.alloc(size * (1 + size * 4))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let c = 0; c < 4; c++) {
    let sum = 0
    for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) sum += pixels[((y * scale + sy) * width + x * scale + sx) * 4 + c]
    raw[y * (1 + size * 4) + 1 + x * 4 + c] = Math.round(sum / (scale * scale))
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
for (const [file, size, maskable] of [['icon-192.png',192,false], ['icon-512.png',512,false], ['icon-maskable-512.png',512,true], ['apple-touch-icon.png',180,true]]) writeFileSync(`public/${file}`, icon(size, maskable))
