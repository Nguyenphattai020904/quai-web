// Lọc túi theo nhóm. Không có JavaScript thì các nút không hiện và trang hiện đủ mọi túi.
import "./chung.js";

const bar = document.querySelector(".filter");
const found = document.querySelector("[data-found]");
let nhom = "";

const apply = (chon) => {
  const buttons = [...bar.querySelectorAll("[data-filter]")];
  nhom = buttons.some((b) => b.dataset.filter === chon) ? chon : "";
  let n = 0;
  for (const t of document.querySelectorAll("[data-nhom]")) if (!(t.hidden = nhom !== "" && t.dataset.nhom !== nhom)) n++;
  for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.filter === nhom);
  return n;
};

const go = (chon) => {
  const run = () => (found.textContent = `Đang hiện ${apply(chon)} túi`);
  if (document.startViewTransition && document.documentElement.dataset.motion !== "off") document.startViewTransition(run).ready.catch(() => {});
  else run();
  history.replaceState(null, "", chon ? `#${chon}` : location.pathname);
};

bar.removeAttribute("data-wait");
bar.addEventListener("click", (e) => {
  const b = e.target.closest("[data-filter]");
  if (b) go(b.dataset.filter);
});
apply(location.hash.slice(1));
addEventListener("quai-ve", () => apply(nhom));
