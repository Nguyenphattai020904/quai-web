// Từ ảnh gốc Pexels (anh/goc, không vào Git) ra ảnh dùng trên web (src/anh).
// Chạy: node anh/xu-ly.mjs
// 1. Vá dấu dập nổi của hãng thật trên túi  2. Đưa nền studio về cùng một tông  3. Cắt 4:5
import sharp from "sharp";

const W = 1600;
const H = 2263;
const GROUND = [244, 245, 249]; // trùng --ground trong src/styles.css

/** Dấu cần vá: [tâm x, tâm y, nửa rộng, nửa cao, lấy vân cách bao xa theo x, theo y] */
const MARKS = {
  22432980: [[855, 1650, 32, 46, -70, 0]],
  22432981: [[921, 731, 40, 42, -88, 0], [818, 1247, 34, 40, -74, -21]],
  22432983: [[1054, 1594, 46, 48, -98, 0]],
  22432985: [[822, 903, 33, 33, -3, -68], [789, 1597, 28, 34, -24, 68]],
  22432986: [[877, 1036, 33, 38, -70, -18]],
  22432988: [[673, 1663, 35, 43, -76, 0]],
  22432989: [[783, 989, 25, 36, -52, -32]],
  22432995: [[1039, 1633, 46, 47, -98, 0]],
  22434760: [[970, 1538, 38, 40, -80, 0]],
  22434782: [[581, 1565, 26, 52, 58, 20]],
  23223836: [[1131, 1612, 56, 60, -118, 6]],
  23223839: [[826, 1228, 52, 54, -110, 0]],
  23223840: [[891, 1182, 52, 54, -110, 0]],
  23223842: [[1031, 1742, 54, 56, -114, 0]],
  23223859: [[628, 1607, 38, 50, 80, 4]],
  23223849: [[1217, 1021, 40, 43, -86, 0]],
};

/** Tên ảnh ra: [mã Pexels, x, y, rộng, { studio, top, bottom }] - cao luôn bằng rộng * 1,25 */
const CROPS = {
  "so-xanh-1": [22432995, 200, 420, 1200, { studio: true }],
  "so-xanh-2": [22432980, 225, 469, 1200, { studio: true }],
  "so-xanh-3": [23223836, 0, 130, 1600],
  "so-hong-1": [22432983, 206, 370, 1200, { studio: true }],
  "so-hong-2": [23223842, 0, 263, 1600],
  "so-hai-mau": [22432988, 100, 430, 1460, { studio: true }],
  "pho-den-1": [22432986, 62, 344, 1400, { studio: true }],
  "pho-den-2": [23223839, 0, 263, 1600],
  "pho-nau-1": [22432989, 54, 363, 1400, { studio: true }],
  "pho-nau-2": [23223840, 0, 230, 1600],
  "pho-hai-mau": [22432981, 60, 400, 1420, { studio: true }],
  "ga-nau-1": [22434757, 94, 230, 1400, { studio: true }],
  "ga-nau-2": [22434773, 131, 337, 1300, { studio: true }],
  "ga-do-1": [22434759, 60, 484, 1130, { studio: true }],
  "cho-be-1": [22434765, 231, 345, 1200, { studio: true }],
  "cho-nau-1": [23223861, 0, 95, 1600],
  "cho-xam-1": [22434775, 552, 318, 744, { studio: true }],
  "cho-ba-mau": [22434775, 0, 263, 1600, { studio: true }],
  "truong-nau-1": [23223854, 0, 263, 1600],
  "truong-be-1": [23223859, 0, 240, 1600],
  "tiec-do-1": [22432985, 310, 0, 1048, { studio: true }],
  "tiec-xam-1": [22432985, 275, 1312, 1120, { studio: true, top: 277, bottom: 172 }],
  "quan-be-1": [22434760, 210, 444, 1200, { studio: true }],
  "quan-than-1": [23223849, 480, 0, 972],
  "hen-be-1": [22434782, 136, 404, 1360, { studio: true }],
};

/** Vá như cọ hàn: lấy vân ở chỗ bên cạnh, rồi chỉnh sáng tối cho khớp đường viền. */
function heal(px, [cx, cy, rx, ry, dx, dy]) {
  const inside = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  const w = rx * 2 + 3;
  const h = ry * 2 + 3;
  const x0 = cx - rx - 1;
  const y0 = cy - ry - 1;
  for (let c = 0; c < 3; c++) {
    const at = (x, y) => px[(y * W + x) * 3 + c];
    let f = new Float32Array(w * h);
    const mask = new Uint8Array(w * h);
    let sum = 0;
    let n = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (x > 0 && y > 0 && x < w - 1 && y < h - 1 && inside(x0 + x, y0 + y)) mask[i] = 1;
        else {
          f[i] = at(x0 + x, y0 + y) - at(x0 + x + dx, y0 + y + dy);
          sum += f[i];
          n++;
        }
      }
    for (let i = 0; i < f.length; i++) if (mask[i]) f[i] = sum / n;
    for (let k = 0; k < 3000; k++) for (let i = 0; i < f.length; i++) if (mask[i]) f[i] = (f[i - 1] + f[i + 1] + f[i - w] + f[i + w]) / 4;
    const out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) out.push([x0 + x, y0 + y, at(x0 + x + dx, y0 + y + dy) + f[y * w + x]]);
    for (const [x, y, v] of out) px[(y * W + x) * 3 + c] = Math.max(0, Math.min(255, v));
  }
}

/** Nới nền trên và dưới: từ màu ở mép ảnh chuyển dần về màu nền trang, không để lại vệt. */
async function pad({ data, info: { width: w, height: h } }, top, bottom) {
  const out = Buffer.alloc(w * (top + h + bottom) * 3);
  data.copy(out, w * top * 3);
  const edge = (row) => {
    const e = new Float32Array(w * 3);
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        let n = 0;
        for (let k = Math.max(0, x - 40); k <= Math.min(w - 1, x + 40); k++) (sum += data[(row * w + k) * 3 + c]), n++;
        e[x * 3 + c] = sum / n;
      }
    return e;
  };
  const fill = (e, y, t) => {
    const k = t * t * (3 - 2 * t);
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = Math.round(e[x * 3 + c] * (1 - k) + GROUND[c] * k + Math.random() - 0.5);
  };
  const [a, b] = [edge(0), edge(h - 1)];
  for (let i = 0; i < top; i++) fill(a, top - 1 - i, i / top);
  for (let i = 0; i < bottom; i++) fill(b, top + h + i, i / bottom);
  return sharp(out, { raw: { width: w, height: top + h + bottom, channels: 3 } }).png().toBuffer();
}

const load = async (id) => {
  const { data } = await sharp(`anh/goc/${id}.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const m of MARKS[id] ?? []) heal(data, m);
  return data;
};

const only = process.argv.slice(2);
const jobs = Object.entries(CROPS).filter(([name]) => !only.length || only.includes(name));
const source = new Map();
for (const [, [id]] of jobs) if (!source.has(id)) source.set(id, await load(id));

await Promise.all(
  jobs.map(async ([name, [id, left, top, width, o = {}]]) => {
    const height = Math.round(width * 1.25) - (o.top ?? 0) - (o.bottom ?? 0);
    const raw = { raw: { width: W, height: H, channels: 3 } };
    let img = sharp(source.get(id), raw).extract({ left, top, width, height: Math.min(height, H - top) });
    if (o.studio) {
      // Đo nền ở góc trên của ảnh gốc rồi nhân từng kênh màu cho bằng nền trang
      const { data } = await sharp(source.get(id), raw).extract({ left: 0, top: 0, width: 300, height: 60 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
      img = sharp(await img.png().toBuffer()).linear(GROUND.map((v, i) => v / data[i]), [0, 0, 0]);
    }
    if (o.top || o.bottom) img = sharp(await pad(await img.removeAlpha().raw().toBuffer({ resolveWithObject: true }), o.top ?? 0, o.bottom ?? 0));
    await img.jpeg({ quality: 90, mozjpeg: true }).toFile(`src/anh/${name}.jpg`);
  }),
);
console.log(`${jobs.length} ảnh xong`);
