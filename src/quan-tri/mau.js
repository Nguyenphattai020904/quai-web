// Trang sửa một mục: dựng các ô theo bản khai báo, kiểm lỗi, lưu, xóa, nhân bản, nhắc khi chưa lưu.
import { ask, clone, dialog, h, icon, num, same, shrink, slug, timeText, toast } from "./chung.js";

let count = 0;

export function formView(ui, id, before) {
  const { store, cfg } = ui;
  const r = cfg.res[id];
  const isNew = !before;
  const locked = !ui.can(isNew ? "them" : "sua", id) || (before && r.locked?.(before, ui));
  const start = { ...clone(r.blank?.(ui) ?? {}), ...clone(before ?? ui.draft ?? {}) };
  ui.draft = null;
  const d = clone(start);
  const live = []; // chạy lại mỗi khi có ô đổi
  const cells = {}; // id ô: { node, wrong, focus }

  const ctx = {
    ui,
    d,
    before,
    isNew,
    locked,
    on: (run) => (live.push(run), run()),
    set(key, value) {
      d[key] = value;
      ctx.touch();
      if (cells[key]?.wrong.textContent) ctx.fail(key, "");
    },
    touch() {
      ui.dirty = !same(d, start);
      bar.hidden = locked || (!ui.dirty && !isNew);
      state.textContent = ui.dirty ? "Có chỗ chưa lưu" : "Chưa có gì để lưu";
      for (const run of live) run();
    },
    fail(key, text) {
      const c = cells[key];
      if (!c) return;
      c.wrong.textContent = text;
      c.node.toggleAttribute("data-wrong", !!text);
      c.input?.setAttribute("aria-invalid", text ? "true" : "false");
    },
    save: () => save(),
    /** Đổi vài ô rồi lưu ngay, cho các nút làm nhanh trên đầu trang. */
    async quick(change, text) {
      Object.assign(d, change);
      ui.dirty = true;
      await save(text);
    },
  };

  /* ---------- Lưu ---------- */

  const allFields = () => [...(r.sections ?? []), ...(r.side ?? [])].flatMap((s) => s.fields ?? []);
  const check = () => {
    const bad = {};
    for (const f of allFields()) {
      if (f.show && !f.show(d, ui)) continue;
      const v = d[f.id];
      const blank = v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
      if (f.required && blank) bad[f.id] = f.missing ?? `Cần có ${f.name.toLowerCase()}.`;
      else if (!blank && f.max && typeof v === "string" && v.length > f.max) bad[f.id] = `Tối đa ${f.max} ký tự, đang có ${v.length}.`;
      else if (!blank && f.type === "url" && !/^(https?:\/\/\S+|\/\S*)$/i.test(v)) bad[f.id] = "Đường dẫn bắt đầu bằng https:// hoặc dấu /.";
      else if (!blank && f.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) bad[f.id] = "Email chưa đúng.";
      else if (!blank && ["money", "number"].includes(f.type) && f.min !== undefined && v < f.min) bad[f.id] = `Nhỏ nhất là ${num(f.min)}.`;
      else if (!blank && ["money", "number"].includes(f.type) && f.most !== undefined && v > f.most) bad[f.id] = `Lớn nhất là ${num(f.most)}.`;
      const more = !bad[f.id] && f.check?.(v, d, ui, before);
      if (more) bad[f.id] = more;
    }
    return bad;
  };
  const showBad = (bad) => {
    for (const k of Object.keys(cells)) ctx.fail(k, bad[k] ?? "");
    const first = Object.keys(cells).find((k) => bad[k]);
    const rest = Object.entries(bad).filter(([k]) => !cells[k]).map(([, t]) => t);
    toast(rest[0] ?? "Còn ô chưa đúng, xem chỗ có chữ đỏ.", { tone: "xau" });
    if (first) (cells[first].node.scrollIntoView({ block: "center" }), cells[first].input?.focus({ preventScroll: true }));
  };
  let saving = false;
  async function save(text, force) {
    if (saving || locked) return;
    const bad = check();
    if (Object.keys(bad).length) return showBad(bad);
    saving = view.busy = true;
    for (const b of root.querySelectorAll("[data-save]")) b.disabled = true;
    try {
      const out = await store.save(id, r.beforeSave?.(clone(d), ui) ?? clone(d), force ?? before);
      ui.dirty = false;
      toast(typeof text === "string" ? text : isNew ? `Đã thêm ${r.one_name}.` : "Đã lưu.");
      view.busy = false;
      if (isNew && !r.one) location.replace(`#/${id}/${encodeURIComponent(out.id)}`);
      else ui.redraw();
    } catch (e) {
      if (e.ma === 409 && e.ban_ghi) {
        if (await ask({ title: "Mục này vừa được sửa ở nơi khác", text: "Có thể bạn đang mở trang ở máy khác. Lưu tiếp thì ô nào cả hai nơi cùng sửa sẽ lấy theo bên này, các ô khác giữ nguyên.", ok: "Lưu tiếp", cancel: "Xem bản mới", danger: true })) {
          // ô mình không đụng tới thì lấy theo bản mới, kẻo ghi đè phần vừa sửa ở nơi kia
          for (const [k, v] of Object.entries(e.ban_ghi)) if (same(d[k], start[k])) d[k] = clone(v);
          saving = false;
          return save(text, e.ban_ghi);
        }
        ui.dirty = false;
        await store.refresh?.();
        return ui.redraw();
      }
      if (e.o) showBad(e.o);
      else toast(e.loi ?? "Chưa lưu được. Thử lại giúp.", { tone: "xau" });
      if (!e.o && !e.loi) console.error(e);
    } finally {
      saving = view.busy = false;
      for (const b of root.querySelectorAll("[data-save]")) b.disabled = false;
    }
  }
  const remove = async () => {
    if (!(await ask({ title: `Xóa ${r.title(before, ui)}?`, text: r.removeText?.([before], ui) ?? "Xóa rồi thì không còn trong danh sách.", ok: "Xóa", danger: true }))) return;
    try {
      const undo = await store.remove(id, [before.id]);
      ui.dirty = false;
      ui.go(id);
      toast(`Đã xóa ${r.one_name}.`, undo ? { undo: { name: "Hoàn tác", run: () => (undo(), toast("Đã lấy lại.")) } } : {});
    } catch (e) {
      toast(e.loi ?? "Chưa xóa được.", { tone: "xau" });
    }
  };

  /* ---------- Dựng trang ---------- */

  const section = (s) => {
    const node = h("section", { class: "qt-box", "data-flat": s.flat }, s.title && h("h2", {}, s.title), s.note && h("p", { class: "qt-quiet" }, typeof s.note === "function" ? s.note(d, ui) : s.note), s.fields && h("div", { class: "qt-fields" }, s.fields.map((f) => field(f, ctx, cells))), s.render?.(ctx));
    if (s.show) ctx.on(() => (node.hidden = !s.show(d, ui, before)));
    return node;
  };
  const title = isNew ? (r.newTitle ?? `Thêm ${r.one_name}`) : r.one ? r.name : r.title(before, ui);
  const canDelete = !isNew && !r.one && ui.can("xoa", id) && r.remove !== false;
  const state = h("p", { role: "status" });
  const bar = h("div", { class: "qt-savebar" }, state, h("button", { type: "button", class: "qt-btn", onclick: async () => {
    if (ui.dirty && !(await ask({ title: "Bỏ phần đang sửa?", text: "Các ô quay về như lần lưu trước.", ok: "Bỏ", danger: true }))) return;
    ui.dirty = false;
    isNew && !r.one ? ui.go(id) : ui.redraw();
  } }, "Bỏ"), h("button", { type: "submit", class: "qt-btn qt-main", "data-save": "" }, isNew && !r.one ? (r.addName ?? `Thêm ${r.one_name}`) : "Lưu"));
  const side = (r.side ?? []).filter((s) => !s.only || s.only(d, ui, before));
  const root = h(
    "form",
    { novalidate: true, class: "qt-form", onsubmit: (e) => (e.preventDefault(), save()) },
    h(
      "div",
      { class: "qt-head" },
      h("div", {}, h("h1", { tabindex: "-1" }, title), before && !r.one && r.under && h("p", { class: "qt-quiet" }, r.under(before, ui))),
      h("div", { class: "qt-do" }, before && r.view?.(before, ui) && h("a", { class: "qt-btn", href: r.view(before, ui), target: "_blank", rel: "noopener" }, icon("open", 18), h("span", {}, r.viewName ?? "Xem ngoài web")), before && r.formActions?.(ctx), !isNew && r.copy && ui.can("them", id) && h("button", { type: "button", class: "qt-btn", onclick: () => ((ui.draft = r.copy(before, ui)), ui.go(`${id}/moi`)) }, icon("copy", 18), h("span", {}, "Nhân bản")), canDelete && h("button", { type: "button", class: "qt-btn qt-danger", onclick: remove }, icon("trash", 18), h("span", {}, "Xóa"))),
    ),
    locked && r.lockedText && h("p", { class: "qt-note" }, r.lockedText),
    before && r.lead?.(ctx),
    h("div", { class: "qt-cols", "data-side": side.length > 0 }, h("div", {}, (r.sections ?? []).filter((s) => !s.only || s.only(d, ui, before)).map(section)), side.length > 0 && h("div", {}, side.map(section), before?.tao_luc && h("p", { class: "qt-stamp" }, `Thêm lúc ${timeText(before.tao_luc)}`, h("br"), `Sửa lần cuối ${timeText(before.sua_luc)}`))),
    bar,
  );
  ctx.touch();
  const view = { title, node: root, save: () => ui.dirty && save() };
  return view;
}

/* ---------- Từng loại ô ---------- */

export function field(f, ctx, cells = {}) {
  const { d, ui } = ctx;
  const key = `qt-o${++count}`;
  const wrong = h("p", { class: "qt-wrong", id: `${key}-loi`, role: "alert" });
  const help = f.help && h("p", { class: "qt-help", id: `${key}-giup` }, f.help);
  const about = [f.help && `${key}-giup`, `${key}-loi`].filter(Boolean).join(" ");
  const off = ctx.locked || (typeof f.off === "function" ? f.off(d, ui, ctx.before) : f.off);
  const set = (v) => ctx.set(f.id, v);
  const make = TYPES[f.type ?? "text"];
  const { node, input, group, redraw } = make({ f, key, about, off, set, ctx, value: d[f.id] });
  const box = h(
    "div",
    { class: "qt-f", "data-type": f.type ?? "text", "data-half": f.half, "data-third": f.third },
    f.type !== "toggle" && (group ? h("p", { class: "qt-label", id: `${key}-ten` }, f.name, !f.required && f.optional && h("span", {}, " (không bắt buộc)")) : h("label", { htmlFor: key }, f.name, f.optional && h("span", {}, " (không bắt buộc)"))),
    node,
    help,
    wrong,
  );
  if (f.show) ctx.on(() => (box.hidden = !f.show(d, ui)));
  if (redraw) ctx.on(() => redraw(d[f.id]));
  cells[f.id] = { node: box, wrong, input };
  return box;
}

const plain = (type, more = {}) => ({ f, key, about, off, set, value }) => {
  const input = h("input", { id: key, type, value: value ?? "", "aria-describedby": about, disabled: off, placeholder: f.placeholder, autocomplete: "off", maxlength: f.max ? f.max + 200 : null, ...more, oninput: () => set(input.value) });
  return { input, node: f.suffix ? h("div", { class: "qt-join" }, input, h("span", {}, f.suffix)) : input, redraw: (v) => document.activeElement !== input && input.value !== (v ?? "") && (input.value = v ?? "") };
};
const number = (isMoney) => ({ f, key, about, off, set, value }) => {
  const show = (v) => (v === null || v === undefined || v === "" ? "" : isMoney ? num(v) : String(v).replace(".", ","));
  const input = h("input", { id: key, inputmode: isMoney || !f.decimal ? "numeric" : "decimal", value: show(value), "aria-describedby": about, disabled: off, autocomplete: "off", class: "qt-num", oninput: () => {
    const raw = f.decimal ? input.value.replace(/[^\d,.]/g, "").replace(",", ".") : input.value.replace(/\D/g, "");
    if (isMoney) {
      const end = input.value.length - input.selectionStart;
      input.value = raw ? num(+raw) : "";
      const at = Math.max(0, input.value.length - end);
      input.setSelectionRange(at, at);
    }
    set(raw === "" ? null : +raw);
  } });
  const unit = f.suffix ?? (isMoney ? "đ" : null);
  return { input, node: unit ? h("div", { class: "qt-join" }, input, h("span", {}, unit)) : input, redraw: (v) => document.activeElement !== input && input.value !== show(v) && (input.value = show(v)) };
};
const optionsOf = (f, ctx) => (typeof f.options === "function" ? f.options(ctx.d, ctx.ui) : f.options);

const TYPES = {
  text: plain("text"),
  tel: plain("tel", { inputmode: "tel" }),
  email: plain("email", { inputmode: "email", autocapitalize: "none" }),
  url: plain("text", { inputmode: "url", autocapitalize: "none", spellcheck: "false" }),
  date: plain("date"),
  password: plain("password", { autocomplete: "new-password" }),
  number: number(false),
  money: number(true),
  /** Đường dẫn tự đặt theo tên cho tới khi người dùng tự sửa. */
  slug({ f, key, about, off, set, value, ctx }) {
    let own = !!value;
    const input = h("input", { id: key, value: value ?? "", "aria-describedby": about, disabled: off, autocomplete: "off", autocapitalize: "none", spellcheck: "false", oninput: () => ((own = input.value !== ""), set(slug(input.value))), onblur: () => (input.value = ctx.d[f.id] ?? "") });
    let last = ctx.d[f.from];
    ctx.on(() => {
      if (own || ctx.d[f.from] === last) return;
      last = ctx.d[f.from];
      ctx.d[f.id] = input.value = slug(last);
    });
    return { input, node: h("div", { class: "qt-join" }, f.prefix && h("span", {}, f.prefix), input) };
  },
  long({ f, key, about, off, set, value }) {
    const input = h("textarea", { id: key, rows: f.rows ?? 4, value: value ?? "", "aria-describedby": about, disabled: off, placeholder: f.placeholder, oninput: () => (set(input.value), tell()) });
    const left = f.max && h("span", { class: "qt-count", "aria-hidden": "true" });
    const tell = () => left && ((left.textContent = `${input.value.length} / ${f.max}`), left.toggleAttribute("data-over", input.value.length > f.max));
    tell();
    return { input, node: h("div", { class: "qt-long" }, input, left), redraw: (v) => document.activeElement !== input && input.value !== (v ?? "") && ((input.value = v ?? ""), tell()) };
  },
  choice({ f, key, about, off, set, value, ctx }) {
    const input = h("select", { id: key, "aria-describedby": about, disabled: off, onchange: () => set(f.number ? (input.value === "" ? null : +input.value) : input.value) });
    const fill = () => {
      const list = [...(f.empty !== undefined ? [{ id: "", name: f.empty }] : []), ...optionsOf(f, ctx)];
      const now = String(ctx.d[f.id] ?? "");
      if (now && !list.some((o) => String(o.id) === now)) list.push({ id: now, name: f.gone ?? now });
      input.replaceChildren(...list.map((o) => h("option", { value: o.id ?? "" }, o.name)));
      input.value = now;
    };
    fill();
    return { input, node: input, redraw: () => (typeof f.options === "function" || input.value !== String(ctx.d[f.id] ?? "")) && document.activeElement !== input && fill() };
  },
  /** Vài lựa chọn bày ra hết, bấm một cái là chọn. */
  pick({ f, key, about, off, set, value, ctx }) {
    const list = h("div", { class: "qt-picks", role: "radiogroup", "aria-labelledby": `${key}-ten`, "aria-describedby": about }, optionsOf(f, ctx).map((o) => h("label", {}, h("input", { type: "radio", name: key, value: o.id, checked: String(value ?? "") === String(o.id), disabled: off, onchange: () => set(o.id) }), h("span", {}, o.mark?.(), o.name))));
    return { node: list, input: list.querySelector("input"), group: true, redraw: (v) => list.querySelectorAll("input").forEach((i) => (i.checked = i.value === String(v ?? ""))) };
  },
  toggle({ f, key, about, off, set, value }) {
    const input = h("input", { id: key, type: "checkbox", role: "switch", checked: !!value, "aria-describedby": about, disabled: off, onchange: () => set(input.checked) });
    return { input, node: h("label", { class: "qt-switch", htmlFor: key }, input, h("span", {}, f.name)), redraw: (v) => (input.checked = !!v) };
  },
  /** Vài chữ ngắn cách nhau bằng dấu phẩy: 38, 39, 40. */
  tags({ f, key, about, off, set, value }) {
    const show = (v) => (v ?? []).join(", ");
    const input = h("input", { id: key, value: show(value), "aria-describedby": about, disabled: off, autocomplete: "off", placeholder: f.placeholder, oninput: () => set([...new Set(input.value.split(/[,;]/).map((x) => x.trim()).filter(Boolean))]), onblur: () => (input.value = show(value = input.value.split(/[,;]/).map((x) => x.trim()).filter(Boolean))) });
    return { input, node: input };
  },
  /** Danh sách câu ngắn, mỗi câu một dòng, Enter để thêm dòng. */
  lines({ f, key, about, off, ctx }) {
    const box = h("ul", { class: "qt-lines", "aria-labelledby": `${key}-ten`, "aria-describedby": about });
    const items = () => (ctx.d[f.id] ??= []);
    const draw = (focus) => {
      box.replaceChildren(
        ...items().map((t, i) => {
          const input = h("input", { value: t, disabled: off, "aria-label": `Dòng ${i + 1}`, oninput: () => ((items()[i] = input.value), ctx.touch()), onkeydown: (e) => {
            if (e.key === "Enter") (e.preventDefault(), items().splice(i + 1, 0, ""), ctx.touch(), draw(i + 1));
            if (e.key === "Backspace" && !input.value && items().length > 1) (e.preventDefault(), items().splice(i, 1), ctx.touch(), draw(Math.max(0, i - 1)));
          } });
          return h("li", {}, input, !off && [mover(items(), i, () => (ctx.touch(), draw())), h("button", { type: "button", class: "qt-bare", "aria-label": `Bỏ dòng ${i + 1}`, onclick: () => (items().splice(i, 1), ctx.touch(), draw(Math.min(i, items().length - 1))) }, icon("close", 16))]);
        }),
        off || (f.most && items().length >= f.most) ? "" : h("li", {}, h("button", { type: "button", class: "qt-btn qt-small", onclick: () => (items().push(""), ctx.touch(), draw(items().length - 1)) }, icon("plus", 16), f.addName ?? "Thêm dòng")),
      );
      if (focus !== undefined) box.querySelectorAll("input")[focus]?.focus();
    };
    draw();
    return { node: box, group: true };
  },
  /** Bảng con: đợt thu tiền, việc phải làm, biến thể. columns: { id, name, type, options, width } */
  rows({ f, key, about, off, ctx }) {
    const box = h("div", { class: "qt-rows", "aria-labelledby": `${key}-ten`, "aria-describedby": about, role: "group" });
    const items = () => (ctx.d[f.id] ??= []);
    const draw = (focus) => {
      const list = items();
      box.replaceChildren(
        list.length
          ? h(
              "table",
              {},
              h("thead", {}, h("tr", {}, f.columns.map((c) => h("th", { scope: "col", vars: c.width ? { width: c.width } : {}, class: ["money", "number"].includes(c.type) && "qt-num" }, c.name)), !off && h("th", {}, h("span", { class: "qt-an" }, "Bỏ")))),
              h("tbody", {}, list.map((row, i) => h("tr", {}, f.columns.map((c) => h("td", { "data-name": c.name }, cell(c, row, i, { off, ctx, again: () => draw(i) }))), !off && h("td", { class: "qt-end" }, h("button", { type: "button", class: "qt-bare", "aria-label": `Bỏ dòng ${i + 1}`, onclick: () => (list.splice(i, 1), ctx.touch(), draw()) }, icon("close", 16)))))),
            )
          : h("p", { class: "qt-quiet" }, f.none ?? "Chưa có dòng nào."),
        off || (f.most && list.length >= f.most) ? "" : h("button", { type: "button", class: "qt-btn qt-small", onclick: () => (list.push(f.add?.(ctx.d, ctx.ui) ?? {}), ctx.touch(), draw(list.length - 1)) }, icon("plus", 16), f.addName ?? "Thêm dòng"),
        f.after?.(ctx) ?? "",
      );
      if (focus !== undefined) box.querySelectorAll("tbody tr")[focus]?.querySelector("input, select")?.focus();
    };
    draw();
    return { node: box, group: true };
  },
  image({ f, key, about, off, set, value, ctx }) {
    const box = h("div", { class: "qt-photo", "aria-describedby": about });
    const draw = (v) => box.replaceChildren(v ? h("img", { src: ctx.ui.cfg.imageUrl?.(v, ctx.ui) ?? v, alt: "" }) : h("p", { class: "qt-quiet" }, "Chưa có ảnh"), off ? "" : h("div", {}, h("button", { type: "button", id: key, class: "qt-btn qt-small", onclick: async () => {
      const got = await pickImages(ctx.ui, false);
      if (got) (set(got[0].duong_dan), draw(got[0].duong_dan));
    } }, icon("image", 16), v ? "Đổi ảnh" : "Chọn ảnh"), v && h("button", { type: "button", class: "qt-btn qt-small", onclick: () => (set(""), draw("")) }, "Bỏ ảnh")));
    draw(value);
    return { node: box, group: true };
  },
  images({ f, key, about, off, ctx }) {
    const box = h("ul", { class: "qt-photos", "aria-labelledby": `${key}-ten`, "aria-describedby": about });
    const items = () => (ctx.d[f.id] ??= []);
    const draw = () =>
      box.replaceChildren(
        ...items().map((v, i) => h("li", { draggable: !off, ondragstart: (e) => e.dataTransfer.setData("text/plain", i), ondragover: (e) => e.preventDefault(), ondrop: (e) => {
          e.preventDefault();
          const from = +e.dataTransfer.getData("text/plain");
          if (!Number.isInteger(from) || from === i) return;
          items().splice(i, 0, ...items().splice(from, 1));
          ctx.touch();
          draw();
        } }, h("img", { src: ctx.ui.cfg.imageUrl?.(v, ctx.ui) ?? v, alt: "" }), i === 0 && h("b", {}, "Ảnh chính"), !off && h("div", {}, mover(items(), i, () => (ctx.touch(), draw()), true), h("button", { type: "button", class: "qt-bare", "aria-label": `Bỏ ảnh ${i + 1}`, onclick: () => (items().splice(i, 1), ctx.touch(), draw()) }, icon("close", 16))))),
        off ? "" : h("li", { class: "qt-photo-add" }, h("button", { type: "button", id: key, onclick: async () => {
          const got = await pickImages(ctx.ui, true);
          if (!got) return;
          items().push(...got.map((a) => a.duong_dan).filter((v) => !items().includes(v)));
          ctx.touch();
          draw();
        } }, icon("plus"), "Thêm ảnh")),
      );
    draw();
    return { node: box, group: true };
  },
  show: ({ f, ctx }) => {
    const box = h("div", { class: "qt-show" });
    ctx.on(() => box.replaceChildren(...[f.text(ctx.d, ctx.ui, ctx.before)].flat().filter(Boolean)));
    return { node: box, group: true };
  },
};

const mover = (list, i, done, side) => {
  const go = (to) => () => (list.splice(to, 0, ...list.splice(i, 1)), done());
  return [h("button", { type: "button", class: "qt-bare", disabled: i === 0, "aria-label": `Đưa mục ${i + 1} lên trước`, onclick: go(i - 1) }, icon(side ? "left" : "up", 16)), h("button", { type: "button", class: "qt-bare", disabled: i === list.length - 1, "aria-label": `Đưa mục ${i + 1} ra sau`, onclick: go(i + 1) }, icon(side ? "right" : "down", 16))];
};

function cell(c, row, i, { off, ctx, again }) {
  const name = `${c.name}, dòng ${i + 1}`;
  const put = (v) => ((row[c.id] = v), c.then?.(row, ctx), ctx.touch(), c.then && again());
  if (c.type === "show") {
    const box = h("span", {});
    ctx.on(() => box.replaceChildren(...[c.text(row, ctx.ui, i)].flat().filter(Boolean)));
    return box;
  }
  if (c.type === "check") return h("input", { type: "checkbox", checked: !!row[c.id], "aria-label": name, disabled: off, onchange: (e) => put(e.target.checked) });
  if (c.type === "choice") {
    const list = typeof c.options === "function" ? c.options(row, ctx.ui) : c.options;
    return h("select", { "aria-label": name, disabled: off, onchange: (e) => put(e.target.value) }, list.map((o) => h("option", { value: o.id, selected: String(o.id) === String((c.value ? c.value(row) : row[c.id]) ?? "") }, o.name)));
  }
  if (c.type === "color") return h("input", { type: "color", value: row[c.id] || "#888888", "aria-label": name, disabled: off, oninput: (e) => put(e.target.value) });
  if (c.type === "image") {
    // ô nhỏ trong bảng: bấm để chọn hoặc đổi tấm đầu trong danh sách ảnh
    const src = row[c.id]?.[0];
    return h("button", { type: "button", class: "qt-cell-image", disabled: off, "aria-label": `${name}, ${src ? "đổi ảnh" : "chọn ảnh"}`, onclick: async () => {
      const got = await pickImages(ctx.ui, false);
      if (got) (put([got[0].duong_dan, ...(row[c.id] ?? []).slice(1).filter((v) => v !== got[0].duong_dan)]), again()); // chỉ thay tấm đầu, các góc chụp khác giữ lại
    } }, src ? h("img", { src: ctx.ui.cfg.imageUrl?.(src, ctx.ui) ?? src, alt: "" }) : icon("plus", 16));
  }
  const isMoney = c.type === "money";
  const isNumber = isMoney || c.type === "number";
  const show = (v) => (v === null || v === undefined || v === "" ? "" : isMoney ? num(v) : String(v));
  const input = h("input", { type: c.type === "date" ? "date" : "text", value: show(row[c.id]), "aria-label": name, disabled: off, inputmode: isNumber && "numeric", class: isNumber && "qt-num", autocomplete: "off", placeholder: c.placeholder, oninput: () => {
    if (!isNumber) return put(input.value);
    const raw = input.value.replace(/\D/g, "");
    if (isMoney) input.value = raw ? num(+raw) : "";
    put(raw === "" ? null : +raw);
  } });
  return input;
}

/* ---------- Chọn ảnh từ kho hoặc từ máy ---------- */

export const pickImages = (ui, many) =>
  new Promise((done) => {
    const chosen = [];
    const list = h("ul", { class: "qt-tiles qt-tiles-pick" });
    const ok = h("button", { type: "button", class: "qt-btn qt-main", disabled: true, onclick: () => ((got = chosen), box.close()) }, many ? "Dùng các ảnh này" : "Dùng ảnh này");
    let got = null;
    const draw = () => {
      const all = ui.store.all("anh");
      list.replaceChildren(
        ...all.map((a) => {
          const on = chosen.includes(a);
          return h("li", {}, h("button", { type: "button", "aria-pressed": String(on), "aria-label": a.mo_ta || a.ten, onclick: () => {
            if (on) chosen.splice(chosen.indexOf(a), 1);
            else (many || (chosen.length = 0), chosen.push(a));
            ok.disabled = !chosen.length;
            draw();
          } }, h("img", { src: ui.cfg.imageUrl?.(a.duong_dan, ui) ?? a.duong_dan, alt: "", loading: "lazy" }), h("span", {}, a.ten)));
        }),
      );
      if (!all.length) list.replaceChildren(h("li", {}, h("p", { class: "qt-quiet" }, "Kho chưa có ảnh nào.")));
    };
    const up = uploader(ui, (added) => {
      many || (chosen.length = 0);
      chosen.push(...(many ? added : added.slice(0, 1)));
      ok.disabled = !chosen.length;
      draw();
    });
    const box = dialog({ title: "Chọn ảnh", wide: true, body: [up, list], foot: [h("button", { type: "button", class: "qt-btn", onclick: () => box.close() }, "Thôi"), ok], onclose: () => done(got) });
    draw();
  });

/** Ô thả ảnh. Ảnh được thu nhỏ ngay trên máy trước khi cất. */
export function uploader(ui, done) {
  const send = async (files) => {
    const added = [];
    box.toggleAttribute("data-busy", true);
    for (const file of files)
      try {
        const small = await shrink(file, ui.cfg.imageEdge ?? 1400);
        added.push(await ui.store.upload(small));
      } catch (e) {
        toast(`${file.name}: ${e.loi ?? e.message}`, { tone: "xau" });
      }
    box.toggleAttribute("data-busy", false);
    input.value = "";
    if (!added.length) return;
    toast(`Đã thêm ${added.length} ảnh.`);
    done?.(added);
  };
  const input = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", multiple: true, onchange: () => send([...input.files]) });
  const box = h("label", { class: "qt-drop", ondragover: (e) => (e.preventDefault(), box.toggleAttribute("data-over", true)), ondragleave: () => box.toggleAttribute("data-over", false), ondrop: (e) => (e.preventDefault(), box.toggleAttribute("data-over", false), send([...e.dataTransfer.files].filter((x) => x.type.startsWith("image/")))) }, icon("image", 24), h("span", {}, h("b", {}, "Chọn ảnh từ máy"), " hoặc kéo thả vào đây"), input);
  return box;
}
