// Mức chuyển động người xem chọn: full (nhiều), some (vừa), off (tắt).
// Tải trước khi vẽ trang để không bị nháy. Chưa chọn thì theo cài đặt của máy.
(() => {
  const KEY = "quai-chuyen-dong";
  const LEVELS = ["full", "some", "off"];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let picked = null; // dùng khi trình duyệt chặn localStorage

  const apply = () => {
    try {
      picked = localStorage.getItem(KEY) ?? picked;
    } catch {}
    root.dataset.motion = LEVELS.includes(picked) ? picked : calm.matches ? "off" : "some";
    for (const i of document.querySelectorAll('[name="motion"]')) i.checked = i.value === root.dataset.motion;
  };

  apply();
  calm.addEventListener("change", apply);
  addEventListener("storage", apply);
  addEventListener("pageshow", apply);
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.querySelector("[data-pick-motion]")?.removeAttribute("data-wait");
  });
  document.addEventListener("change", (e) => {
    if (e.target.name !== "motion") return;
    picked = e.target.value;
    try {
      localStorage.setItem(KEY, picked);
    } catch {}
    apply();
    dispatchEvent(new Event("motion"));
  });

  /* Người xem đã sửa gì trong trang quản trị thì giấu nội dung tới khi scripts/chung.js vẽ lại xong,
     để không nháy giá cũ rồi mới ra giá mới. Lỡ script hỏng thì hai giây sau vẫn hiện. */
  try {
    if (localStorage.getItem("quai-da-sua")) {
      root.dataset.cho = "";
      setTimeout(() => root.removeAttribute("data-cho"), 2000);
    }
  } catch {}

  /* Chuyển trang: ảnh túi vừa bấm bay thành ảnh lớn ở trang chi tiết, và ngược lại. */
  const bagOf = (url) => !!url && /^\/tui\/[a-z0-9-]+\/$/.test(new URL(url).pathname);
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  };
  const tileOf = (url) => {
    const { pathname, search, hash } = new URL(url);
    const same = [...document.querySelectorAll(".tile")].filter((t) => t.pathname === pathname && t.search === search && seen(t));
    return (same.find((t) => t.hash === hash) ?? same[0])?.querySelector("img");
  };
  const mainPhoto = () => {
    const all = [...document.querySelectorAll("[data-shots]")];
    const want = all.find((s) => s.dataset.shots === location.hash.slice(1));
    if (want) for (const s of all) s.hidden = s !== want;
    const img = (want ?? all.find((s) => !s.hidden))?.querySelector("img");
    return img && seen(img) ? img : undefined;
  };
  let running = null;
  const carry = (transition, photo) => {
    for (const p of ["ready", "finished", "updateCallbackDone"]) transition[p]?.catch(() => {});
    if (root.dataset.motion === "off") return transition.skipTransition();
    running = transition;
    transition.finished.finally(() => (running = null)).catch(() => {});
    const img = photo();
    if (!img) return;
    img.style.viewTransitionName = "tui";
    const clear = () => (img.style.viewTransitionName = "");
    transition.finished.then(clear, clear);
  };

  // Bấm trong lúc đang chuyển cảnh thì trình duyệt giao cú bấm cho cả trang. Dừng cảnh, bấm lại đúng chỗ.
  document.addEventListener("click", (e) => {
    if (!running || e.target !== root) return;
    running.skipTransition();
    requestAnimationFrame(() => document.elementFromPoint(e.clientX, e.clientY)?.closest("a, button, label")?.click());
  });

  let clicked = null;
  document.addEventListener("click", (e) => (clicked = e.target.closest?.(".tile")), true);
  addEventListener("pageswap", (e) => {
    const to = e.activation?.entry?.url;
    if (e.viewTransition) carry(e.viewTransition, () => (bagOf(to) ? (clicked?.querySelector("img") ?? tileOf(to)) : bagOf(location.href) && mainPhoto()));
  });
  addEventListener("pagereveal", (e) => {
    const from = window.navigation?.activation?.from?.url;
    if (e.viewTransition) carry(e.viewTransition, () => (bagOf(location.href) ? mainPhoto() : bagOf(from) && tileOf(from)));
  });
})();
