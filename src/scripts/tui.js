// Trang chi tiết: đổi màu thì đổi bộ ảnh, thêm vào giỏ.
import { add, isOut, watch } from "../kho.mjs";

const id = document.querySelector("[data-bag]").dataset.bag;
const form = document.querySelector("[data-buy]");
const button = form.querySelector("button");
const text = form.querySelector("[data-buy-text]");
const added = form.querySelector("[data-added]");
const moving = () => document.documentElement.dataset.motion !== "off";
const picked = () => form.elements.color.value ?? form.querySelector("input:checked").value;

const paint = () => {
  const c = form.querySelector("input:checked");
  form.querySelector("[data-color-name]").textContent = c.dataset.name;
  for (const s of document.querySelectorAll("[data-shots]")) s.hidden = s.dataset.shots !== c.value;
  const out = isOut(id, c.value);
  button.disabled = out;
  text.textContent = out ? "Màu này đang hết" : "Thêm vào giỏ";
};

const fromAddress = () => {
  const input = [...form.querySelectorAll("input")].find((i) => i.value === location.hash.slice(1));
  if (input) input.checked = true;
  paint();
};

// Ảnh túi bay theo đường cong vào giỏ. Lấy ảnh lớn nếu đang thấy, không thì ảnh nhỏ cạnh nút.
const fly = () => {
  const cart = document.querySelector(".cart-link svg").getBoundingClientRect();
  const big = document.querySelector("[data-shots]:not([hidden]) img");
  const box = big.getBoundingClientRect();
  const photo = box.bottom > 160 && box.top < innerHeight * 0.6 ? big : form.querySelector("input:checked + .color-photo img");
  const from = photo.getBoundingClientRect();
  const copy = photo.cloneNode();
  copy.className = "flying";
  copy.alt = "";
  copy.loading = "eager";
  copy.decoding = "sync";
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

form.addEventListener("change", () => {
  added.replaceChildren();
  paint();
  for (const s of document.querySelectorAll("[data-shots]")) s.classList.add("changed");
  history.replaceState(null, "", `#${picked()}`);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (moving()) fly();
  add(id, picked());
  const link = Object.assign(document.createElement("a"), { href: "/gio-hang/", textContent: "Xem giỏ và đặt hàng" });
  added.replaceChildren("Đã cho vào giỏ. ", link);
});

addEventListener("hashchange", fromAddress);
fromAddress();
watch(paint);
