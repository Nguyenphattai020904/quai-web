// Hình và chữ có data-draw tự vẽ ra khi cuộn tới. Chỉ giấu sau khi script đã chạy,
// nên thiếu JavaScript thì mọi thứ vẫn hiện.
// Mức Tắt thì không giấu gì cả.
export function draw() {
  const still = () => document.documentElement.dataset.motion === "off";
  if (still()) return;
  addEventListener("motion", () => {
    if (still()) for (const el of document.querySelectorAll(".wait")) el.classList.remove("wait");
  });
  const eye = new IntersectionObserver(
    (list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        e.target.classList.remove("wait");
        eye.unobserve(e.target);
      }
    },
    { threshold: 0.35 },
  );
  for (const el of document.querySelectorAll("[data-draw]")) {
    if (el.getBoundingClientRect().top < innerHeight) continue; // đã thấy rồi thì thôi
    el.classList.add("wait");
    eye.observe(el);
  }
}
