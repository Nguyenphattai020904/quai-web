// Trang chi tiết: đổi màu thì đổi bộ ảnh, thêm vào giỏ.
import { them } from "../gio.mjs";
import { store } from "../kho.mjs";
import { tieuDe } from "../ve.mjs";
import "./chung.js";

const bag = document.querySelector(".bag");
const ma = bag.dataset.ma ?? new URLSearchParams(location.search).get("ma") ?? "";
const form = () => bag.querySelector("[data-buy]"); // chủ shop sửa ở tab khác thì phần này được vẽ lại
const moving = () => document.documentElement.dataset.motion !== "off";
let picked = location.hash.slice(1); // màu đang chọn

const dat = (cho, t) => {
  const el = form().querySelector(cho);
  if (el.textContent !== t) el.textContent = t;
};

const paint = () => {
  document.title = tieuDe(store.get("san_pham", ma));
  if (!form()) return;
  const inputs = [...form().querySelectorAll("input")];
  const c = inputs.find((i) => i.value === picked) ?? inputs.find((i) => i.defaultChecked);
  if (!c) return;
  c.checked = true;
  dat("[data-color-name]", c.dataset.name);
  dat("[data-left-text]", c.dataset.left);
  for (const s of bag.querySelectorAll("[data-shots]")) s.hidden = s.dataset.shots !== c.value;
  const out = !!form().querySelector("input:checked + .out");
  form().querySelector("button").disabled = out;
  dat("[data-buy-text]", out ? "Màu này đang hết" : "Thêm vào giỏ");
};

// Ảnh túi bay theo đường cong vào giỏ. Lấy ảnh lớn nếu đang thấy, không thì ảnh nhỏ cạnh nút.
const fly = () => {
  const cart = document.querySelector(".cart-link svg").getBoundingClientRect();
  const big = document.querySelector("[data-shots]:not([hidden]) li > *");
  const box = big.getBoundingClientRect();
  const photo = box.bottom > 160 && box.top < innerHeight * 0.6 ? big : form().querySelector("input:checked + .color-photo > *");
  const from = photo.getBoundingClientRect();
  const copy = photo.cloneNode(true);
  copy.setAttribute("class", "flying");
  if (copy.tagName === "IMG") Object.assign(copy, { alt: "", loading: "eager", decoding: "sync" });
  Object.assign(copy.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(copy);
  const dx = cart.left + cart.width / 2 - from.left - from.width / 2;
  const dy = cart.top + cart.height / 2 - from.top - from.height / 2;
  const small = (cart.width * 0.8) / from.width;
  const lift = Math.min(160, innerHeight * 0.2);
  const steps = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return {
      transform: `translate(${dx * t}px, ${dy * t * t - lift * 4 * t * (1 - t) * (1 - t)}px) rotate(${14 * Math.sin(t * Math.PI)}deg) scale(${1 + (small - 1) * t ** 0.7})`,
      borderRadius: t < 0.25 ? `${200 * t}% ${200 * t}% 0 0` : "50% 50% 0 0", // khung ảnh thành hình vòm như quai túi
      opacity: i === 12 ? 0 : 1,
    };
  });
  copy.animate(steps, { duration: 800, easing: "cubic-bezier(0.4, 0, 0.5, 1)" }).finished.finally(() => copy.remove());
};

bag.addEventListener("change", () => {
  picked = form().querySelector("input:checked").value;
  form().querySelector("[data-added]").replaceChildren();
  paint();
  for (const s of bag.querySelectorAll("[data-shots]")) s.classList.add("changed");
  history.replaceState(null, "", `#${picked}`);
});

bag.addEventListener("submit", (e) => {
  e.preventDefault();
  const ok = them(ma, form().querySelector("input:checked").value);
  if (ok && moving()) fly();
  const link = Object.assign(document.createElement("a"), { href: "/gio-hang/", textContent: "Xem giỏ và đặt hàng" });
  form().querySelector("[data-added]").replaceChildren(ok ? "Đã cho vào giỏ. " : "Trong giỏ đã có hết số còn lại của màu này. ", link);
});

addEventListener("hashchange", () => ((picked = location.hash.slice(1)), paint()));
addEventListener("quai-ve", paint);
paint();
