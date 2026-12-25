// Kho của bản mẫu: túi, đơn, khách, mã giảm giá, cài đặt. Cửa hàng và trang quản trị cùng đọc kho này.
// Tất cả nằm trong trình duyệt của người xem, không gửi đi đâu.
import { GOC } from "./goc.mjs";
import { addDays, dayKey } from "./quan-tri/chung.js";
import { khoMay } from "./quan-tri/kho-may.js";
import { hooks, nameOf, newId } from "./quan-tri/shop-kho.js";
import { donMau } from "./quan-tri/shop-mau.js";

const DA_SUA = "quai-da-sua"; // public/chuyen-dong.js đọc ô này để chờ vẽ lại rồi mới hiện trang

const seed = () => {
  const luc = new Date(Date.now() - 160 * 864e5).toISOString();
  const nay = dayKey();
  const ghi = (ds) => ds.map((r) => ({ tao_luc: luc, sua_luc: luc, ...r }));
  const goc = Object.fromEntries(Object.entries(GOC).map(([bang, ds]) => [bang, ghi(ds)]));
  const ma = { toi_thieu: 0, bat_dau: "", het_han: "", gioi_han: 0, da_dung: 0, bat: true };
  const ma_giam = ghi([
    { ...ma, id: "CHAO10", kieu: "phan_tram", gia_tri: 10, da_dung: 27 },
    { ...ma, id: "BOT50", kieu: "tien", gia_tri: 50000, toi_thieu: 700000, bat_dau: addDays(nay, -12), het_han: addDays(nay, 2), gioi_han: 100, da_dung: 41 },
    { ...ma, id: "MOLAI", kieu: "phan_tram", gia_tri: 15, gioi_han: 30, da_dung: 30 },
    { ...ma, id: "HE20", kieu: "phan_tram", gia_tri: 20, toi_thieu: 1000000, da_dung: 18, bat: false },
  ]);
  const nhan_vien = ghi([
    { id: 1, ten: "Tài", tai_khoan: "chu", vai_tro: "chu", bat: true, mat_khau: "chu-quai" },
    { id: 2, ten: "Lan", tai_khoan: "nhanvien", vai_tro: "nhan_vien", bat: true, mat_khau: "nhan-vien" },
  ]);
  return { ...goc, ma_giam, nhan_vien, ...donMau({ san_pham: goc.san_pham, ma_giam, cai_dat: goc.cai_dat[0], soKhach: 150 }) };
};

export const store = khoMay({ key: "quai-kho", version: 1, seed, hooks, newId, nameOf });

/** Các bảng mà trang ngoài web cần, cùng dạng với GOC. */
export const banNgoai = () => Object.fromEntries(Object.keys(GOC).map((bang) => [bang, store.all(bang)]));

// Tính từ chính dữ liệu, không bật tắt theo từng thao tác: nhiều tab cùng nghe kho nên tab nào tính cũng phải ra một kết quả.
const chuoi = (k) => JSON.stringify(k, (ten, v) => (ten === "tao_luc" || ten === "sua_luc" ? undefined : v));
const chuoiGoc = chuoi(GOC);
store.watch(() => {
  try {
    chuoi(banNgoai()) === chuoiGoc ? localStorage.removeItem(DA_SUA) : localStorage.setItem(DA_SUA, "1");
  } catch {}
});
