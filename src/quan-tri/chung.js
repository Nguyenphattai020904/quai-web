// Mảnh nền của bộ quản trị: dựng phần tử, biểu tượng, cách viết số và ngày, hộp thoại, tin báo.
// Không chỗ nào dùng innerHTML: chữ khách gõ luôn đi qua textContent.

export const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "vars") for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else if (k in el && /^(value|checked|disabled|hidden|selected|indeterminate|htmlFor|className|tabIndex|multiple|open)$/.test(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x !== false && x !== null && x !== undefined && x !== ""));
  return el;
};

export const svg = (tag, props = {}, ...kids) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(props)) if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v);
  el.append(...kids.flat(Infinity).filter(Boolean));
  return el;
};

/* ---------- Biểu tượng: nét 1,75 trong khung 24 ---------- */

const ICONS = {
  home: "M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5",
  order: "M6 4h12v16l-3-1.8-3 1.8-3-1.8L6 20zM9 9h6M9 13h6",
  box: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  tag: "M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01",
  folder: "M4 6h6l2 2h8v11H4z",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 14.5c2.2.8 3.5 2.8 3.5 5.5",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20c0-3.8 3-6.5 7-6.5s7 2.7 7 6.5",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01",
  page: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9.5c0-1.4 1.1-2.5 2.5-2.5s2.5 1 2.5 2.3c0 1.7-2.5 2-2.5 3.9M12 16.8h.01",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3.5 2",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l4.5 4.5",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  check: "M5 12.5 10 17.5 19 7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  up: "M5 15l7-7 7 7",
  menu: "M4 7h16M4 12h16M4 17h16",
  out: "M14 4h5v16h-5M4 12h11M11 8l4 4-4 4",
  open: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  file: "M12 4v11M7.5 10.5 12 15l4.5-4.5M4 19h16",
  print: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  phone: "M6 3h3.5l1.5 5-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 5 1.5V18c0 1.7-1.3 3-3 3C10.5 21 3 13.5 3 6c0-1.7 1.3-3 3-3",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2",
  work: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  money: "M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M6 10v.01M18 15v.01",
  eye: "M3 12c2-4 5.2-6 9-6s7 2 9 6c-2 4-5.2 6-9 6s-7-2-9-6M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  warn: "M12 4 2.5 20h19zM12 10v4.5M12 17.2h.01",
  undo: "M9 8H4V3M4.5 8A8 8 0 1 1 4 13",
};
export const icon = (name, size = 20) =>
  svg("svg", { viewBox: "0 0 24 24", width: size, height: size, class: "qt-icon", "aria-hidden": "true" }, svg("path", { d: ICONS[name] ?? ICONS.page }));

/** Chấm trạng thái: vòng tròn đầy dần, càng đầy là càng gần xong. */
export const level = (tone = "chinh", full = 1) => {
  const y = 14 - 12 * full;
  return svg(
    "svg",
    { viewBox: "0 0 16 16", width: 12, height: 12, class: "qt-dot", "data-tone": tone, "aria-hidden": "true" },
    svg("circle", { cx: 8, cy: 8, r: 6.5, class: "qt-dot-ring" }),
    full > 0 && svg("path", { class: "qt-dot-fill", d: full >= 1 ? "M8 2a6 6 0 1 0 0 12a6 6 0 0 0 0-12" : chord(y) }),
  );
};
const chord = (y) => {
  const half = Math.sqrt(Math.max(0, 36 - (y - 8) ** 2));
  return `M${8 - half} ${y}A6 6 0 ${y < 8 ? 1 : 0} 0 ${8 + half} ${y}Z`;
};
export const status = (o) => (o ? h("span", { class: "qt-status" }, level(o.tone, o.full), o.name) : "");

/* ---------- Số, ngày, chữ ---------- */

export const num = (n) => Number(n || 0).toLocaleString("vi-VN");
export const money = (n) => `${num(n)}đ`;
/** 12.400.000 thành 12,4 tr; dùng ở trục biểu đồ và ô chật. */
export const short = (n) => {
  const a = Math.abs(n);
  const cut = (x, unit) => `${x.toLocaleString("vi-VN", { maximumFractionDigits: x < 10 ? 1 : 0 })}${unit}`;
  if (a >= 1e9) return cut(n / 1e9, " tỷ");
  if (a >= 1e6) return cut(n / 1e6, " tr");
  if (a >= 1e4) return cut(n / 1e3, "k");
  return num(n);
};
const two = (n) => String(n).padStart(2, "0");
/** Ngày theo giờ của máy, dạng 2026-12-25. */
export const dayKey = (d = new Date()) => {
  const t = new Date(d);
  return `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())}`;
};
export const fromDay = (key) => new Date(`${key}T00:00:00`);
export const addDays = (key, n) => {
  const t = fromDay(key);
  t.setDate(t.getDate() + n);
  return dayKey(t);
};
export const dayText = (d) => {
  if (!d) return "";
  const t = typeof d === "string" && d.length === 10 ? fromDay(d) : new Date(d);
  return `${two(t.getDate())}/${two(t.getMonth() + 1)}/${t.getFullYear()}`;
};
export const dayShort = (d) => dayText(d).slice(0, 5);
export const timeText = (d) => (d ? `${two(new Date(d).getHours())}:${two(new Date(d).getMinutes())}, ${dayText(d)}` : "");
export const ago = (d) => {
  const m = Math.floor((Date.now() - new Date(d)) / 6e4);
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  if (m < 1440) return `${Math.floor(m / 60)} giờ trước`;
  if (m < 10080) return `${Math.floor(m / 1440)} ngày trước`;
  return dayText(d);
};
/** "hôm nay", "mai", "trễ 3 ngày", "còn 5 ngày". */
export const dueText = (key) => {
  const n = Math.round((fromDay(key) - fromDay(dayKey())) / 864e5);
  if (n === 0) return "hôm nay";
  if (n === 1) return "ngày mai";
  return n < 0 ? `trễ ${-n} ngày` : `còn ${n} ngày`;
};
export const phoneText = (p) => String(p ?? "").replace(/^(0\d{3})(\d{3})(\d{3})$/, "$1 $2 $3");
/** Bỏ dấu để gõ "tui" vẫn ra "túi". */
export const fold = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
export const slug = (s) =>
  fold(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
export const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
export const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const sum = (list, f) => list.reduce((n, x) => n + (Number(f(x)) || 0), 0);

/* ---------- Tin báo ---------- */

let shelf;
/** Tin ngắn ở góc màn hình. undo: { name, run } thì có thêm một nút. */
export function toast(text, { tone = "tot", undo } = {}) {
  if (!shelf?.isConnected) document.body.append((shelf = h("div", { class: "qt-toasts", role: "status", "aria-live": "polite" })));
  const box = h("div", { class: "qt-toast", "data-tone": tone }, icon(tone === "xau" ? "warn" : "check", 18), h("span", {}, text));
  const end = () => box.remove();
  if (undo) box.append(h("button", { type: "button", onclick: () => (end(), undo.run()) }, undo.name));
  box.append(h("button", { type: "button", class: "qt-bare", "aria-label": "Đóng tin", onclick: end }, icon("close", 16)));
  shelf.append(box);
  while (shelf.children.length > 3) shelf.firstChild.remove();
  setTimeout(end, undo ? 9000 : tone === "xau" ? 8000 : 4000);
}

/* ---------- Hộp thoại ---------- */

export function dialog({ title, body, foot, wide = false, onclose }) {
  const id = `qt-d${Math.random().toString(36).slice(2, 8)}`;
  const box = h(
    "dialog",
    { class: "qt-dialog", "data-wide": wide, "aria-labelledby": id },
    h("header", {}, h("h2", { id }, title), h("button", { type: "button", class: "qt-bare", "aria-label": "Đóng", onclick: () => box.close() }, icon("close"))),
    h("div", { class: "qt-dialog-body" }, body),
    foot && h("footer", {}, foot),
  );
  box.addEventListener("click", (e) => e.target === box && box.close()); // bấm ra ngoài
  box.addEventListener("close", () => (box.remove(), onclose?.()));
  document.body.append(box);
  box.showModal();
  return box;
}

export const ask = ({ title, text, ok = "Đồng ý", cancel = "Thôi", danger = false }) =>
  new Promise((done) => {
    let yes = false;
    const box = dialog({
      title,
      body: [text].flat().map((t) => (typeof t === "string" ? h("p", {}, t) : t)),
      foot: [
        h("button", { type: "button", class: "qt-btn", autofocus: danger, onclick: () => box.close() }, cancel),
        h("button", { type: "button", class: danger ? "qt-btn qt-danger" : "qt-btn qt-main", autofocus: !danger, onclick: () => ((yes = true), box.close()) }, ok),
      ],
      onclose: () => done(yes),
    });
  });

/** Bảng chọn thả xuống từ một nút. items: { name, icon, run, href, danger } hoặc "-" để kẻ vạch. */
export function menu(button, items) {
  const list = h(
    "div",
    { class: "qt-menu", popover: "auto", role: "menu" },
    items.filter(Boolean).map((i) =>
      i === "-"
        ? h("hr")
        : i.text
          ? h("p", {}, i.text)
          : h(i.href ? "a" : "button", { role: "menuitem", type: i.href ? null : "button", href: i.href, target: i.blank && "_blank", rel: i.blank && "noopener", class: i.danger && "qt-red", onclick: () => (list.hidePopover(), i.run?.()) }, i.icon && icon(i.icon, 18), i.name),
    ),
  );
  document.body.append(list);
  list.addEventListener("toggle", (e) => {
    if (e.newState === "open") return;
    button.setAttribute("aria-expanded", "false");
    list.remove();
  });
  list.showPopover();
  button.setAttribute("aria-expanded", "true");
  const b = button.getBoundingClientRect();
  const m = list.getBoundingClientRect();
  const below = b.bottom + m.height + 8 < innerHeight || b.top < m.height;
  list.style.left = `${Math.max(8, Math.min(b.right - m.width, innerWidth - m.width - 8))}px`;
  list.style.top = `${below ? Math.min(b.bottom + 4, innerHeight - m.height - 8) : b.top - m.height - 4}px`;
  const links = [...list.querySelectorAll("[role=menuitem]")];
  links[0]?.focus();
  list.addEventListener("keydown", (e) => {
    const at = links.indexOf(document.activeElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[e.key];
    if (to === undefined) return e.key === "Escape" && button.focus();
    e.preventDefault();
    links.at(to % links.length).focus();
  });
}

/* ---------- Tải bảng về máy, thu nhỏ ảnh ---------- */

/** CSV mở được bằng Excel. Ô bắt đầu bằng = + - @ có thể bị Excel chạy như công thức nên thêm dấu nháy. */
export function saveCsv(name, heads, rows) {
  const cell = (v) => {
    const t = String(v ?? "").replace(/\r?\n/g, " ");
    return `"${(/^\s*[=+\-@\t]/.test(t) || /[;,]\s*[=+\-@]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
  };
  const text = `\uFEFF${[heads, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}`;
  const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "text/csv" })), download: `${name}-${dayKey()}.csv` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Ảnh chụp bằng điện thoại nặng vài MB: thu về vừa đủ dùng trước khi cất. */
export async function shrink(file, edge = 1400, quality = 0.82) {
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) throw new Error("Chỉ nhận ảnh JPG, PNG hoặc WebP.");
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error("Không đọc được ảnh này. Bạn thử ảnh khác giúp.");
  });
  const k = Math.min(1, edge / Math.max(bmp.width, bmp.height));
  const box = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  box.getContext("2d").drawImage(bmp, 0, 0, box.width, box.height);
  const blob = await new Promise((ok) => box.toBlob(ok, "image/webp", quality));
  return { blob, rong: box.width, cao: box.height, ten: file.name.replace(/\.\w+$/, "") };
}
