// Biểu đồ vẽ bằng SVG, tự vẽ lại khi khung đổi bề ngang. Mỗi hình có bảng số kèm theo cho người không nhìn được hình.
import { h, num, svg } from "./chung.js";

/** Mốc tròn cho trục đứng: 0, 5tr, 10tr… */
const ticks = (top, count = 4) => {
  if (top <= 0) return [0, 1];
  const raw = top / count;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * unit).find((s) => s >= raw));
  const list = [0];
  while (list.at(-1) < top) list.push(list.at(-1) + step);
  return list;
};

/** Khung chung: vẽ lại khi đổi cỡ, bảng chú thích đi theo con trỏ, bảng số ẩn. */
function frame({ height = 240, label, heads, rows, draw, legend }) {
  const plot = h("div", { class: "qt-plot", tabindex: "0", role: "img", "aria-label": label });
  const tip = h("div", { class: "qt-tip", hidden: true });
  const table = h("div", { class: "qt-an" }, h("table", {}, h("caption", {}, label), h("tr", {}, heads.map((t) => h("th", { scope: "col" }, t))), rows.map((r) => h("tr", {}, r.map((t) => h("td", {}, String(t)))))));
  let width = 0;
  let parts = null;
  let at = -1;
  const show = (i) => {
    at = i;
    parts?.mark(i);
    tip.hidden = i < 0;
    if (i < 0) return;
    const { x, lines, head } = parts.read(i);
    tip.replaceChildren(h("span", {}, head), ...lines.map((l) => h("p", {}, h("i", { "data-key": l.key }), h("b", {}, l.value), l.name && ` ${l.name}`)));
    const w = tip.offsetWidth;
    tip.style.left = `${Math.max(0, Math.min(width - w, x - w / 2))}px`;
  };
  const paint = () => {
    const w = Math.round(plot.clientWidth);
    if (!w || w === width) return;
    width = w;
    parts = draw(w, height);
    plot.replaceChildren(parts.node);
    show(-1);
  };
  new ResizeObserver(paint).observe(plot);
  plot.addEventListener("pointermove", (e) => parts && show(parts.near(e.clientX - plot.getBoundingClientRect().left)));
  plot.addEventListener("pointerleave", () => show(-1));
  plot.addEventListener("blur", () => show(-1));
  plot.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step || !rows.length) return;
    e.preventDefault();
    show(at < 0 ? rows.length - 1 : Math.min(rows.length - 1, Math.max(0, at + step)));
  });
  return h("figure", { class: "qt-chart" }, legend, h("div", { class: "qt-plot-box" }, plot, tip), table);
}

const axes = (w, height, top, fmt, left, bottom) => {
  const y = (v) => height - bottom - (v / top.at(-1)) * (height - bottom - 10);
  const node = svg(
    "g",
    {},
    top.map((v) => [svg("line", { x1: left, x2: w, y1: y(v), y2: y(v), class: v ? "qt-grid" : "qt-base" }), text(fmt(v), left - 8, y(v) + 4, "end")]),
  );
  return { y, node };
};
const text = (t, x, y, anchor = "middle") => {
  const el = svg("text", { x, y, "text-anchor": anchor, class: "qt-axis" });
  el.textContent = t;
  return el;
};
/** Nhãn ngang: chọn thưa ra cho khỏi dính nhau, luôn giữ nhãn cuối. */
const spread = (n, room, need) => {
  const step = Math.max(1, Math.ceil((n * need) / room));
  return (i) => (n - 1 - i) % step === 0;
};

/** Đường theo ngày, kèm kỳ trước để so. points: { label, full, now, before } */
export function line({ points, name, beforeName, fmt = num, axis = num, height = 250 }) {
  const both = points.some((p) => p.before !== undefined);
  return frame({
    height,
    label: `${name}, từ ${points[0]?.full} tới ${points.at(-1)?.full}`,
    heads: ["Ngày", name, ...(both ? [beforeName] : [])],
    rows: points.map((p) => [p.full, fmt(p.now), ...(both ? [fmt(p.before)] : [])]),
    legend: both && h("p", { class: "qt-legend" }, h("span", { "data-key": "now" }, name), h("span", { "data-key": "before" }, beforeName)),
    draw(w, H) {
      const left = 52;
      const bottom = 26;
      const top = ticks(Math.max(...points.flatMap((p) => [p.now, p.before ?? 0])));
      const { y, node } = axes(w, H, top, axis, left, bottom);
      const x = (i) => left + 6 + (points.length < 2 ? 0 : (i / (points.length - 1)) * (w - left - 14));
      const path = (key) => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join("");
      const keep = spread(points.length, w - left, 64);
      const rule = svg("line", { y1: 6, y2: H - bottom, class: "qt-rule", visibility: "hidden" });
      const dot = svg("circle", { r: 4.5, class: "qt-mark", visibility: "hidden" });
      const last = points.length - 1;
      return {
        node: svg(
          "svg",
          { width: w, height: H, "aria-hidden": "true" },
          node,
          points.map((p, i) => keep(i) && text(p.label, x(i), H - 6, i === last && points.length > 1 ? "end" : "middle")),
          svg("path", { class: "qt-area", d: `${path("now")}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z` }),
          both && svg("path", { class: "qt-line-before", d: path("before") }),
          svg("path", { class: "qt-line", d: path("now") }),
          rule,
          dot,
        ),
        near: (px) => Math.min(last, Math.max(0, Math.round(((px - left - 6) / (w - left - 14)) * last))),
        mark(i) {
          const v = i < 0 ? "hidden" : "visible";
          rule.setAttribute("visibility", v);
          dot.setAttribute("visibility", v);
          if (i < 0) return;
          rule.setAttribute("x1", x(i));
          rule.setAttribute("x2", x(i));
          dot.setAttribute("cx", x(i));
          dot.setAttribute("cy", y(points[i].now));
        },
        read: (i) => ({
          x: x(i),
          head: points[i].full,
          lines: [{ key: "now", value: fmt(points[i].now), name: both ? name.toLowerCase() : "" }, ...(both ? [{ key: "before", value: fmt(points[i].before), name: beforeName.toLowerCase() }] : [])],
        }),
      };
    },
  });
}

/** Cột đứng cho số đếm ít: khách mỗi tuần. points: { label, full, now } */
export function columns({ points, name, fmt = num, height = 220 }) {
  return frame({
    height,
    label: `${name}, từ ${points[0]?.full} tới ${points.at(-1)?.full}`,
    heads: ["Lúc", name],
    rows: points.map((p) => [p.full, fmt(p.now)]),
    draw(w, H) {
      const left = 34;
      const bottom = 26;
      const top = ticks(Math.max(...points.map((p) => p.now)), 3);
      const { y, node } = axes(w, H, top, num, left, bottom);
      const band = (w - left) / points.length;
      const thick = Math.min(24, band - 2);
      const x = (i) => left + band * i + band / 2;
      const keep = spread(points.length, w - left, 46);
      const best = Math.max(...points.map((p) => p.now));
      const bars = points.map((p, i) => {
        const [a, b, r] = [x(i) - thick / 2, y(p.now), Math.min(4, H - bottom - y(p.now))];
        return svg("path", { class: "qt-col", d: p.now ? `M${a} ${H - bottom}V${b + r}q0 ${-r} ${r} ${-r}h${thick - 2 * r}q${r} 0 ${r} ${r}V${H - bottom}Z` : "" });
      });
      const peak = points.findLastIndex((p) => p.now === best);
      return {
        node: svg("svg", { width: w, height: H, "aria-hidden": "true" }, node, bars, points.map((p, i) => keep(i) && text(p.label, x(i), H - 6)), best > 0 && text(fmt(best), x(peak), y(best) - 6)),
        near: (px) => Math.min(points.length - 1, Math.max(0, Math.floor((px - left) / band))),
        mark: (i) => bars.forEach((b, k) => b.toggleAttribute("data-dim", i >= 0 && k !== i)),
        read: (i) => ({ x: x(i), head: points[i].full, lines: [{ key: "now", value: fmt(points[i].now), name: name.toLowerCase() }] }),
      };
    },
  });
}

/** Thanh ngang xếp hạng: hàng bán chạy, nguồn khách. rows: { name, value, note, href, img } */
export const bars = (rows, { fmt = num, empty = "Chưa có gì để xếp." } = {}) => {
  const top = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return h("p", { class: "qt-quiet" }, empty);
  return h(
    "ol",
    { class: "qt-bars" },
    rows.map((r) =>
      h(
        "li",
        {},
        r.img && h("img", { src: r.img, alt: "", width: 40, height: 40, loading: "lazy" }),
        h("div", {}, h("p", {}, r.href ? h("a", { href: r.href }, r.name) : h("span", {}, r.name), h("b", {}, fmt(r.value))), h("span", { class: "qt-bar", vars: { "--w": `${(r.value / top) * 100}%` } }), r.note && h("small", {}, r.note)),
      ),
    ),
  );
};

/** Một thanh chia phần kèm chú giải. parts: { name, value, tone, full, href } */
export const split = (parts, dot, { fmt = num } = {}) => {
  const all = parts.reduce((n, p) => n + p.value, 0);
  return h(
    "div",
    { class: "qt-split" },
    h("div", { class: "qt-split-bar", "aria-hidden": "true" }, all ? parts.filter((p) => p.value).map((p) => h("span", { "data-tone": p.tone, vars: { "--w": p.value }, title: `${p.name}: ${fmt(p.value)}` })) : h("span", { "data-tone": "mo", vars: { "--w": 1 } })),
    h("ul", {}, parts.map((p) => h("li", {}, h(p.href ? "a" : "span", { href: p.href }, dot(p.tone, p.full), p.name), h("b", {}, fmt(p.value)), h("small", {}, all ? `${Math.round((p.value / all) * 100)}%` : "")))),
  );
};

/** Đường nhỏ trong ô số liệu. */
export const spark = (values, w = 96, H = 28) => {
  const top = Math.max(1, ...values);
  const pt = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * (w - 4) + 2, H - 3 - (v / top) * (H - 6)]);
  return svg("svg", { width: w, height: H, viewBox: `0 0 ${w} ${H}`, class: "qt-spark", "aria-hidden": "true" }, svg("path", { d: pt.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") }), svg("circle", { cx: pt.at(-1)[0], cy: pt.at(-1)[1], r: 2.5 }));
};
