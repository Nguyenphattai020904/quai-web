// Trang chi tiết: đổi màu thì đổi bộ ảnh, thêm vào giỏ.
import { add, isOut, watch } from "../kho.mjs";

const id = document.querySelector("[data-bag]").dataset.bag;
const form = document.querySelector("[data-buy]");
const button = form.querySelector("button");
const text = form.querySelector("[data-buy-text]");
const added = form.querySelector("[data-added]");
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

form.addEventListener("change", () => {
  added.replaceChildren();
  paint();
  history.replaceState(null, "", `#${picked()}`);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  add(id, picked());
  const link = Object.assign(document.createElement("a"), { href: "/gio-hang/", textContent: "Xem giỏ và đặt hàng" });
  added.replaceChildren("Đã cho vào giỏ. ", link);
});

addEventListener("hashchange", fromAddress);
fromAddress();
watch(paint);
