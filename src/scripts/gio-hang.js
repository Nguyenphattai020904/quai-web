// Giỏ hàng và đặt thử.
import { isOut, MAX, order, priceOf, read, setQty, total, watch } from "../kho.mjs";
import { bag, color, money } from "../tui.mjs";

const $ = (s, root = document) => root.querySelector(s);
const form = $("[data-order]");
const list = $("[data-lines]");
let done = false;

const view = (name) => document.querySelectorAll("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== name));

const line = (i, d) => {
  const li = $("[data-line]").content.cloneNode(true).firstElementChild;
  const b = bag(i.id);
  const c = color(i.id, i.color);
  const href = `/tui/${b.id}/#${c.id}`;
  const what = `${b.name} ${c.name.toLowerCase()}`;
  const out = isOut(i.id, i.color, d);
  li.dataset.key = `${b.id}/${c.id}`;
  $(".line-photo", li).href = href;
  $(".line-photo", li).append($(`[data-photo-of="${b.id}/${c.id}"]`).content.cloneNode(true));
  Object.assign($(".line-name", li), { href, textContent: b.name });
  $(".line-color", li).textContent = `${b.type}, ${c.name.toLowerCase()}`;
  $(".line-out", li).hidden = !out;
  $("[data-qty]", li).textContent = i.qty;
  $(".line-price", li).textContent = out ? "" : money(priceOf(b.id, d) * i.qty);
  const less = $("[data-less]", li);
  const more = $("[data-more]", li);
  less.setAttribute("aria-label", i.qty === 1 ? `Bỏ ${what} khỏi giỏ` : `Bớt một ${what}`);
  more.setAttribute("aria-label", `Thêm một ${what}`);
  more.disabled = out || i.qty >= MAX;
  less.onclick = () => setQty(b.id, c.id, i.qty - 1);
  more.onclick = () => setQty(b.id, c.id, i.qty + 1);
  return li;
};

watch(() => {
  if (done) return;
  const d = read();
  // Vẽ lại danh sách nhưng giữ con trỏ bàn phím ở đúng nút vừa bấm
  const at = document.activeElement?.closest?.(".line")?.dataset.key;
  const which = document.activeElement?.matches?.("[data-more]") ? "[data-more]" : "[data-less]";
  list.replaceChildren(...d.cart.map((i) => line(i, d)));
  if (at) ($(`.line[data-key="${at}"] ${which}:enabled`, list) ?? $("button", list))?.focus();
  $("[data-total]").textContent = money(total(d.cart.filter((i) => !isOut(i.id, i.color, d)), d));
  view(d.cart.length ? "full" : "empty");
});

const problems = {
  name: (v) => !v && "Bạn điền tên người nhận.",
  phone: (v) => !/^0\d{9}$/.test(v.replace(/[\s.]/g, "")) && "Số điện thoại gồm 10 số, bắt đầu bằng 0.",
  address: (v) => !v && "Bạn điền địa chỉ giao hàng.",
};
const check = (name) => {
  const input = form.elements[name];
  const bad = problems[name](input.value.trim());
  input.toggleAttribute("aria-invalid", false);
  if (bad) input.setAttribute("aria-invalid", "true");
  $(`#e-${name}`).textContent = bad || "";
  return !bad;
};
for (const name in problems) form.elements[name].addEventListener("change", () => check(name));

$("[data-sample]").addEventListener("click", () => {
  form.elements.name.value = "Người xem thử";
  form.elements.phone.value = "0900 000 000";
  form.elements.address.value = "12 Đường Mẫu, Quận 1, TP. Hồ Chí Minh";
  Object.keys(problems).forEach(check);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const wrong = Object.keys(problems).filter((n) => !check(n));
  if (wrong.length) return form.elements[wrong[0]].focus();
  const get = (n) => form.elements[n].value.trim();
  done = true;
  const code = order({ name: get("name"), phone: get("phone"), address: get("address"), pay: form.elements.pay.value });
  if (!code) return (done = false);
  $("[data-code]").textContent = code;
  $("[data-to-owner]").href = `/quan-tri/#${code}`;
  view("done");
  scrollTo(0, 0);
  $("[data-view=done] h1").focus();
});
