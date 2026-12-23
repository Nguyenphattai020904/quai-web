// Kho dữ liệu của bản mẫu: giỏ hàng, đơn hàng, giá đã sửa, màu hết hàng.
// Tất cả nằm trong trình duyệt của người xem (localStorage), không gửi đi đâu.
import { bag, BAGS, color } from "./tui.mjs";

const KEY = "quai-ban-mau";
const HOUR = 3600e3;

/** Vài đơn có sẵn để trang quản trị không trống. */
const samples = () => [
  { code: "Q1003", time: Date.now() - 0.7 * HOUR, name: "Khách mẫu 3", phone: "0900 000 003", address: "Quận 3, TP. Hồ Chí Minh", pay: "cod", status: "moi", items: [{ id: "cho", color: "nau", qty: 1, price: 690000 }] },
  { code: "Q1002", time: Date.now() - 20 * HOUR, name: "Khách mẫu 2", phone: "0900 000 002", address: "Hải Châu, Đà Nẵng", pay: "ck", status: "giao", items: [{ id: "so", color: "xanh", qty: 1, price: 790000 }, { id: "tiec", color: "do", qty: 1, price: 520000 }] },
  { code: "Q1001", time: Date.now() - 52 * HOUR, name: "Khách mẫu 1", phone: "0900 000 001", address: "Cầu Giấy, Hà Nội", pay: "cod", status: "xong", items: [{ id: "pho", color: "den", qty: 2, price: 490000 }] },
];
const fresh = () => ({ cart: [], orders: samples(), prices: {}, out: [] });

let memory = null; // dùng khi trình duyệt chặn localStorage

export function read() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(d?.cart) && Array.isArray(d.orders) && Array.isArray(d.out) && d.prices) {
      const real = (i) => color(i.id, i.color) && i.qty > 0;
      return { ...d, cart: d.cart.filter(real) };
    }
  } catch {}
  return memory ?? write(fresh(), false);
}

function write(data, tell = true) {
  memory = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
  if (tell) dispatchEvent(new Event("quai"));
  return data;
}

/** Gọi lại mỗi khi dữ liệu đổi, kể cả khi đổi ở tab khác. */
export function watch(run) {
  addEventListener("quai", run);
  addEventListener("storage", (e) => (e.key === KEY || e.key === null) && run());
  addEventListener("pageshow", (e) => e.persisted && run());
  run();
}

const change = (edit) => {
  const d = read();
  edit(d);
  write(d);
  return d;
};

export const priceOf = (id, d = read()) => d.prices[id] ?? bag(id).price;
export const isOut = (id, c, d = read()) => d.out.includes(`${id}/${c}`);
export const count = (d = read()) => d.cart.reduce((n, i) => n + i.qty, 0);
export const total = (items, d) => items.reduce((n, i) => n + i.qty * (i.price ?? priceOf(i.id, d)), 0);

export const MAX = 9;
export const setQty = (id, c, qty) =>
  change((d) => {
    const i = d.cart.find((x) => x.id === id && x.color === c);
    if (qty < 1) d.cart = d.cart.filter((x) => x !== i);
    else if (i) i.qty = Math.min(MAX, qty);
    else d.cart.push({ id, color: c, qty: 1 });
  });
export const add = (id, c) => setQty(id, c, (read().cart.find((x) => x.id === id && x.color === c)?.qty ?? 0) + 1);

/** Tạo đơn từ giỏ, bỏ qua màu vừa hết hàng. Trả về mã đơn. */
export function order(info) {
  let code;
  change((d) => {
    const items = d.cart.filter((i) => !isOut(i.id, i.color, d)).map((i) => ({ ...i, price: priceOf(i.id, d) }));
    if (!items.length) return;
    code = `Q${Math.max(1000, ...d.orders.map((o) => +o.code.slice(1))) + 1}`;
    d.orders.unshift({ code, time: Date.now(), status: "moi", ...info, items });
    d.cart = d.cart.filter((i) => isOut(i.id, i.color, d));
  });
  return code;
}

export const setStatus = (code, status) => change((d) => (d.orders.find((o) => o.code === code).status = status));
export const setPrice = (id, price) => change((d) => (d.prices[id] = price));
export const setOut = (id, c, out) => change((d) => (d.out = out ? [...new Set([...d.out, `${id}/${c}`])] : d.out.filter((k) => k !== `${id}/${c}`)));
export const reset = () => write(fresh());
export { BAGS };
