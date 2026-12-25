// Giỏ hàng của người đang xem, để riêng với kho của cửa hàng.
import { tonCua } from "./quan-tri/shop-kho.js";
import { store } from "./kho.mjs";

const KEY = "quai-gio";
const CU = "quai-ban-mau"; // kho của bản trước, chỉ giữ lại giỏ
export const TOI_DA = 9;

let memory = null; // dùng khi trình duyệt chặn localStorage

const doc = () => {
  try {
    const cu = JSON.parse(localStorage.getItem(CU));
    localStorage.removeItem(CU);
    if (Array.isArray(cu?.cart) && cu.cart.length) ghi({ mon: cu.cart.map((i) => ({ sp: i.id, mau: i.color, sl: i.qty, ten: "" })), ma: "" }, false);
  } catch {}
  try {
    const g = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(g?.mon)) return { ma: "", ...g, mon: g.mon.filter((i) => i.sp && i.mau && i.sl > 0) };
  } catch {}
  return memory ?? { mon: [], ma: "" };
};
const ghi = (g, bao = true) => {
  memory = g;
  try {
    localStorage.setItem(KEY, JSON.stringify(g));
  } catch {}
  if (bao) dispatchEvent(new Event("quai-gio"));
};

export const gio = doc;
export const dem = () => doc().mon.reduce((n, i) => n + i.sl, 0);
export const xoaGio = () => ghi({ mon: [], ma: "" });
export const datMa = (ma) => ghi({ ...doc(), ma });

/** Gọi lại mỗi khi giỏ đổi, kể cả khi đổi ở tab khác. */
export function ngheGio(run) {
  addEventListener("quai-gio", run);
  addEventListener("storage", (e) => (e.key === KEY || e.key === null) && run());
  addEventListener("pageshow", (e) => e.persisted && run());
}

export function datSo(sp, mau, sl) {
  const g = doc();
  const i = g.mon.find((x) => x.sp === sp && x.mau === mau);
  const s = store.get("san_pham", sp);
  if (sl < 1) g.mon = g.mon.filter((x) => x !== i);
  else if (i) i.sl = Math.min(TOI_DA, sl);
  else if (s) g.mon.push({ sp, mau, sl: 1, ten: `${s.ten} ${s.mau.find((m) => m.id === mau)?.ten.toLowerCase()}` });
  ghi(g);
}

/** Thêm một chiếc. Trả false khi trong giỏ đã có hết số còn trong kho. */
export function them(sp, mau) {
  const dang = doc().mon.find((x) => x.sp === sp && x.mau === mau)?.sl ?? 0;
  if (dang >= Math.min(TOI_DA, tonCua(store.get("san_pham", sp), mau))) return false;
  datSo(sp, mau, dang + 1);
  return true;
}

/** Từng món trong giỏ kèm tình trạng trong kho: còn mấy chiếc, có mua được không. */
export const xemGio = () =>
  doc().mon.map((i) => {
    const s = store.get("san_pham", i.sp);
    const mau = s?.mau.find((m) => m.id === i.mau);
    const ban = !!(s?.hien && mau);
    const con = ban ? tonCua(s, i.mau) : 0;
    const ten = s && mau ? `${s.ten} ${mau.ten.toLowerCase()}` : i.ten || "Một món";
    return { ...i, s, mauSp: mau, ten, con, gia: s?.gia ?? 0, vuong: !ban ? "đã ngừng bán" : !con ? "vừa hết hàng" : con < i.sl ? `chỉ còn ${con} chiếc` : "" };
  });
