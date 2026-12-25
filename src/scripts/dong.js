// Túi treo trên quai: cuộn trang hay lướt chuột qua thì đung đưa, để yên thì lặng dần.
// Mỗi chiếc là một con lắc, chỉ tính khi đang động và đang trong màn hình.
import "./chung.js";
import { draw } from "./hien.js";

const POWER = { full: 1, some: 0.45, off: 0 };
const power = () => POWER[document.documentElement.dataset.motion] ?? 0;
const MAX = 6; // độ
let hung = [];
let frame = 0;
let last = 0;

const push = (h, amount) => {
  if (!power()) return;
  h.speed += amount * h.weight * power();
  h.photo.style.willChange = "rotate";
  frame ||= requestAnimationFrame((t) => ((last = t), tick(t)));
};

const tick = (now) => {
  const dt = Math.min((now - last) / 1000, 0.04);
  last = now;
  let busy = false;
  for (const h of hung) {
    if (!h.angle && !h.speed) continue;
    h.speed += (-24 * h.angle - 1.7 * h.speed) * dt;
    h.angle += h.speed * dt;
    if (!power() || !h.near || (Math.abs(h.angle) < 0.03 && Math.abs(h.speed) < 0.2)) {
      h.angle = h.speed = 0;
      h.photo.style.rotate = h.photo.style.willChange = "";
      continue;
    }
    busy = true;
    const max = MAX * power();
    h.photo.style.rotate = `${(max * Math.tanh(h.angle / max)).toFixed(3)}deg`;
  }
  frame = busy ? requestAnimationFrame(tick) : 0;
};

const sight = new IntersectionObserver((list) => {
  for (const e of list) {
    const h = hung.find((x) => x.el === e.target);
    const arrived = e.isIntersecting && !h.near;
    h.near = e.isIntersecting;
    if (arrived) push(h, hung.indexOf(h) % 2 ? 9 : -9);
  }
});
let top = scrollY;
addEventListener(
  "scroll",
  () => {
    const move = Math.max(-80, Math.min(80, scrollY - top));
    top = scrollY;
    for (const h of hung) if (h.near) push(h, move * 0.16);
  },
  { passive: true },
);
const treo = () => {
  hung = [...document.querySelectorAll("[data-swing]")].map((el, i) => {
    const cu = hung.find((h) => h.el === el);
    if (cu) return cu;
    const h = {
      el,
      photo: el.querySelector("img") ?? el,
      weight: 0.75 + ((i * 7) % 5) / 8, // mỗi chiếc nặng nhẹ khác nhau để không đung đưa đều tăm tắp
      angle: 0,
      speed: 0,
      near: false,
    };
    sight.observe(el);
    el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && push(h, e.movementX < 0 ? 22 : -22));
    return h;
  });
};
treo();
addEventListener("quai-ve", treo);

draw();
