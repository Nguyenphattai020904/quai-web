// Trang quản lý dùng thử: đơn hàng, giá, còn hàng.
import { isOut, priceOf, read, reset, setOut, setPrice, setStatus, total, watch } from "../kho.mjs";
import { bag, color, money } from "../tui.mjs";

const $ = (s, root = document) => root.querySelector(s);
const STATUS = {
  moi: { name: "Đơn mới", next: "chuanbi", action: "Xác nhận đơn" },
  chuanbi: { name: "Đang gói", next: "giao", action: "Đã đưa cho bên giao" },
  giao: { name: "Đang giao", next: "xong", action: "Khách đã nhận" },
  xong: { name: "Đã xong" },
  huy: { name: "Đã hủy" },
};
const PAY = { cod: "trả khi nhận", ck: "chuyển khoản" };
const DAY = 864e5;

const ago = (t) => {
  const m = Math.floor((Date.now() - t) / 6e4);
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  if (m < 1440) return `${Math.floor(m / 60)} giờ trước`;
  return `${Math.floor(m / 1440)} ngày trước`;
};

const row = (o) => {
  const li = $("[data-order-row]").content.cloneNode(true).firstElementChild;
  const put = (f, text) => ($(`[data-f=${f}]`, li).textContent = text);
  const s = STATUS[o.status];
  li.id = o.code;
  li.dataset.status = o.status;
  put("code", o.code);
  put("status", s.name);
  put("time", ago(o.time));
  $("[data-f=time]", li).dateTime = new Date(o.time).toISOString();
  $("[data-f=items]", li).append(
    ...o.items.map((i) => Object.assign(document.createElement("li"), { textContent: `${i.qty} × ${bag(i.id).name}, ${color(i.id, i.color).name.toLowerCase()}` })),
  );
  put("total", `${money(total(o.items))}, ${PAY[o.pay]}`);
  put("who", `${o.name}, ${o.phone}, ${o.address}`);
  const next = $("[data-next]", li);
  const cancel = $("[data-cancel]", li);
  if (s.next) next.textContent = s.action;
  next.setAttribute("aria-label", `${s.action} ${o.code}`);
  next.hidden = !s.next;
  next.onclick = () => setStatus(o.code, s.next);
  cancel.hidden = !["moi", "chuanbi"].includes(o.status);
  cancel.setAttribute("aria-label", `Hủy đơn ${o.code}`);
  cancel.onclick = () => setStatus(o.code, "huy");
  $(".job-do", li).hidden = next.hidden;
  return li;
};

watch(() => {
  const d = read();
  const at = document.activeElement?.closest?.(".job")?.id;
  const list = $("[data-orders]");
  list.replaceChildren(...d.orders.map(row));
  if (at) {
    const job = document.getElementById(at);
    const button = $("[data-next]:not([hidden])", job);
    if (button) button.focus();
    else {
      job.tabIndex = -1;
      job.focus();
    }
  }
  const fresh = location.hash.slice(1);
  if (fresh) document.getElementById(fresh)?.classList.add("just");
  $("[data-new]").textContent = d.orders.filter((o) => o.status === "moi").length;
  $("[data-money]").textContent = money(d.orders.filter((o) => o.status !== "huy" && Date.now() - o.time < DAY).reduce((n, o) => n + total(o.items), 0));
  for (const i of document.querySelectorAll("[data-price-edit]")) if (i !== document.activeElement) i.value = priceOf(i.dataset.priceEdit, d).toLocaleString("vi-VN");
  for (const i of document.querySelectorAll("[data-stock]")) i.checked = !isOut(...i.dataset.stock.split("/"), d);
});

$("main").removeAttribute("data-wait");

for (const input of document.querySelectorAll("[data-price-edit]")) {
  const id = input.dataset.priceEdit;
  const say = document.getElementById(input.getAttribute("aria-describedby"));
  input.addEventListener("change", () => {
    const n = Number(input.value.replace(/\D/g, ""));
    const ok = n >= 1000 && n <= 1e8;
    if (ok) {
      setPrice(id, n);
      input.value = n.toLocaleString("vi-VN");
    }
    input.setAttribute("aria-invalid", !ok);
    say.textContent = ok ? `Đã lưu. Ngoài cửa hàng giờ là ${money(n)}.` : "Giá từ 1.000đ đến 100.000.000đ.";
  });
  input.addEventListener("keydown", (e) => e.key === "Enter" && input.blur());
}

for (const box of document.querySelectorAll("[data-stock]")) box.addEventListener("change", () => setOut(...box.dataset.stock.split("/"), !box.checked));

$("[data-reset]").addEventListener("click", () => {
  reset();
  for (const s of document.querySelectorAll(".saved")) s.textContent = "";
  scrollTo(0, 0);
});

const wanted = location.hash.slice(1);
if (wanted) document.getElementById(wanted)?.scrollIntoView({ block: "center" });
