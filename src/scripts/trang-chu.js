// Ảnh đổi theo từng nơi trong câu hỏi: tự đi lần lượt, hoặc theo nơi người xem đang chỉ vào.
import "./chung.js";

const hero = document.querySelector(".hero");
let ways = [];
let photos = [];
const REST = { full: 2600, some: 4500 }; // mili giây mỗi ảnh, mức Tắt thì không tự đổi
let now = 0;
let timer = 0;
let held = false; // đang chỉ vào một nơi
let near = true;

const show = (i) => {
  if (i === now) return;
  const old = photos[now];
  now = i;
  ways.forEach((a, k) => a.classList.toggle("on", k === i));
  for (const p of photos) p.classList.toggle("was", p === old);
  photos.forEach((p, k) => p.classList.toggle("on", k === i));
};

const next = () => {
  clearTimeout(timer);
  const rest = REST[document.documentElement.dataset.motion];
  if (!rest || held || !near || ways.length < 2) return;
  timer = setTimeout(async () => {
    const i = (now + 1) % ways.length;
    await photos[i]?.querySelector("img")?.decode().catch(() => {});
    if (photos[i] && !held && near && !document.hidden) show(i);
    next();
  }, rest);
};

const hold = (i) => {
  held = true;
  show(i);
};
const release = () => {
  held = false;
  next();
};

const gom = () => {
  ways = [...hero.querySelectorAll("[data-way]")];
  photos = [...hero.querySelectorAll("[data-photo]")];
  now = Math.max(0, ways.findIndex((a) => a.classList.contains("on")));
  photos.forEach((p, k) => (p.classList.remove("was"), p.classList.toggle("on", k === now)));
  ways.forEach((a, i) => {
    a.onpointerenter = (e) => e.pointerType === "mouse" && hold(i);
    a.onpointerleave = release;
    a.onfocus = () => hold(i);
    a.onblur = release;
  });
};
gom();
addEventListener("quai-ve", gom);
new IntersectionObserver(([e]) => {
  near = e.isIntersecting;
  next();
}).observe(hero);
addEventListener("motion", next);
