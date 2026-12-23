// Lọc túi theo kiểu. Không có JavaScript thì các nút không hiện và trang hiện đủ mọi túi.
const buttons = [...document.querySelectorAll("[data-filter]")];
const tiles = document.querySelectorAll("[data-kind]");
const found = document.querySelector("[data-found]");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const apply = (kind) => {
  let n = 0;
  for (const t of tiles) if (!(t.hidden = kind !== "" && t.dataset.kind !== kind)) n++;
  for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.filter === kind);
  return n;
};

const go = (kind) => {
  const run = () => (found.textContent = `Đang hiện ${apply(kind)} túi`);
  if (document.startViewTransition && !calm.matches) document.startViewTransition(run).ready.catch(() => {});
  else run();
  history.replaceState(null, "", kind ? `#${kind}` : location.pathname);
};

buttons[0].parentElement.removeAttribute("data-wait");
for (const b of buttons) b.addEventListener("click", () => go(b.dataset.filter));
if (buttons.some((b) => b.dataset.filter === location.hash.slice(1))) apply(location.hash.slice(1));
