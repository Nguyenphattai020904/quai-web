// Ảnh đổi theo từng nơi trong câu hỏi: tự đi lần lượt, hoặc theo nơi người xem đang chỉ vào.
const ways = [...document.querySelectorAll("[data-way]")];
const photos = [...document.querySelectorAll("[data-photo]")];
const REST = { full: 2600, some: 4500 }; // mili giây mỗi ảnh, mức Tắt thì không tự đổi
let now = ways.findIndex((a) => a.classList.contains("on"));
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
  if (!rest || held || !near) return;
  timer = setTimeout(async () => {
    const i = (now + 1) % ways.length;
    await photos[i].querySelector("img").decode().catch(() => {});
    if (!held && near && !document.hidden) show(i);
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

ways.forEach((a, i) => {
  a.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && hold(i));
  a.addEventListener("pointerleave", release);
  a.addEventListener("focus", () => hold(i));
  a.addEventListener("blur", release);
});
new IntersectionObserver(([e]) => {
  near = e.isIntersecting;
  next();
}).observe(photos[0].parentElement);
addEventListener("motion", next);
