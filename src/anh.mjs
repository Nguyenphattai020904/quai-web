// Ảnh có sẵn của Quai: [bề ngang ảnh gốc, số byte của bản 640]. Mọi ảnh cắt 4:5.
// Bản webp các cỡ do src/pages/anh/[ten].webp.js làm lúc build, địa chỉ cố định /anh/<tên>.webp.
export const ANH = {
  "so-hai-mau": [1460, 19730],
  "so-xanh-1": [1200, 17050],
  "so-xanh-2": [1200, 17302],
  "so-xanh-3": [1600, 21394],
  "so-hong-1": [1200, 17412],
  "so-hong-2": [1600, 19626],
  "pho-den-1": [1400, 13018],
  "pho-den-2": [1600, 29576],
  "pho-nau-1": [1400, 13696],
  "pho-nau-2": [1600, 40130],
  "pho-hai-mau": [1420, 27936],
  "tiec-do-1": [1048, 18528],
  "tiec-xam-1": [1120, 13678],
  "hen-be-1": [1360, 16140],
  "quan-be-1": [1200, 40748],
  "quan-than-1": [972, 21490],
  "cho-be-1": [1200, 36070],
  "cho-nau-1": [1600, 42316],
  "cho-xam-1": [744, 50392],
  "cho-ba-mau": [1600, 28020],
  "ga-nau-1": [1400, 22328],
  "ga-nau-2": [1300, 19168],
  "ga-do-1": [1130, 23846],
  "truong-nau-1": [1600, 25078],
  "truong-be-1": [1600, 30840],
};
export const CO_ANH = [240, 400, 900, 1300]; // thêm bản 640 không kèm số ở tên
export const duongAnh = (ten) => `/anh/${ten}.webp`;
const tenAnh = (url) => url.match(/^\/anh\/([a-z0-9-]+)\.webp$/)?.[1];

/** srcset của ảnh có sẵn. Ảnh chủ shop tự tải lên thì chỉ có một cỡ. */
export function cacCo(url) {
  const ten = tenAnh(url);
  if (!ANH[ten]) return "";
  const co = CO_ANH.filter((w) => w <= ANH[ten][0]).map((w) => [`/anh/${ten}-${w}.webp`, w]);
  return [...co, [url, 640]].sort((a, b) => a[1] - b[1]).map(([u, w]) => `${u} ${w}w`).join(", ");
}

// Ảnh nền studio trùng màu trang nên xoay ảnh thì chỉ thấy chiếc túi đung đưa.
// Ảnh nền hồng, ảnh nhiều túi, ảnh túi bị mép cắt và ảnh tự tải lên thì để yên.
const DUNG_YEN = ["cho-xam-1", "so-hai-mau", "cho-nau-1", "pho-den-2", "pho-nau-2", "quan-than-1", "so-hong-2", "so-xanh-3", "truong-be-1", "truong-nau-1"];
export const dungDua = (url) => !!ANH[tenAnh(url ?? "")] && !DUNG_YEN.includes(tenAnh(url));
