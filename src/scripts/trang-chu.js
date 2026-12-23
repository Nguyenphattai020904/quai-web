// Chỉ vào nơi nào trong câu hỏi thì ảnh đổi sang chiếc túi của nơi đó.
const photos = document.querySelectorAll("[data-photo]");
const show = (id) => photos.forEach((p) => p.classList.toggle("on", p.dataset.photo === id));

for (const a of document.querySelectorAll("[data-way]")) {
  a.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && show(a.dataset.way));
  a.addEventListener("focus", () => show(a.dataset.way));
}
