// Danh sách: tìm, lọc, sắp xếp, chia trang, chọn nhiều dòng để làm một lượt, tải về máy.
// Trạng thái xem nằm trên đường dẫn, nên bấm quay lại hoặc gửi link vẫn đúng chỗ.
import { ask, fold, h, icon, level, menu, num, saveCsv, toast } from "./chung.js";

const SIZES = [15, 30, 60];

export function listView(ui, id, query) {
  const { store, cfg } = ui;
  const r = cfg.res[id];
  const st = {
    q: query.get("q") ?? "",
    tab: query.get("tab") ?? "",
    page: Math.max(1, +query.get("trang") || 1),
    size: SIZES.includes(+query.get("so")) ? +query.get("so") : SIZES[0],
    sort: query.get("xep") ?? "",
    f: Object.fromEntries((r.filters ?? []).map((f) => [f.id, query.get(f.id) ?? ""])),
  };
  const picked = new Set();
  const canDelete = ui.can("xoa", id) && r.remove !== false;
  const canEdit = ui.can("sua", id);

  const keep = () => {
    const p = new URLSearchParams();
    if (st.q) p.set("q", st.q);
    if (st.tab) p.set("tab", st.tab);
    for (const [k, v] of Object.entries(st.f)) if (v) p.set(k, v);
    if (st.sort) p.set("xep", st.sort);
    if (st.size !== SIZES[0]) p.set("so", st.size);
    if (st.page > 1) p.set("trang", st.page);
    history.replaceState(null, "", `#/${id}${p.size ? `?${p}` : ""}`);
  };

  /* ---------- Chọn dòng ---------- */

  const columns = (r.columns ?? []).filter((c) => !c.can || ui.can(c.can));
  const text = (x) => fold(r.search?.(x, ui) ?? r.title(x, ui));
  const matched = (skipTab) => {
    const q = fold(st.q.trim());
    const tight = q.replace(/[\s.]/g, "");
    return store.all(id).filter((x) => {
      if (q && !text(x).includes(q) && !(/^\d{3,}$/.test(tight) && text(x).replace(/[\s.]/g, "").includes(tight))) return false;
      if (!skipTab && st.tab && String(x[r.tabs.field]) !== st.tab) return false;
      return (r.filters ?? []).every((f) => !st.f[f.id] || f.test(x, st.f[f.id], ui));
    });
  };
  const ordered = (rows) => {
    const [key, way] = (st.sort || r.sort || "").split(":");
    const col = r.columns?.find((c) => c.id === key);
    const of = col?.sort ?? ((x) => x[key]);
    if (!key) return rows;
    const sign = way === "giam" ? -1 : 1;
    return [...rows].sort((a, b) => {
      const [x, y] = [of(a, ui) ?? "", of(b, ui) ?? ""];
      return sign * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "vi", { numeric: true }));
    });
  };

  /* ---------- Vẽ ---------- */

  const tabs = r.tabs && h("div", { class: "qt-tabs", role: "group", "aria-label": `Lọc theo ${r.tabs.name ?? "trạng thái"}` });
  const body = h("div", { class: "qt-list" });
  const bulk = h("div", { class: "qt-bulk", role: "region", "aria-label": "Việc cho các dòng đã chọn", hidden: true });
  const box = h("input", { type: "search", value: st.q, placeholder: r.searchText ?? "Tìm trong danh sách", "aria-label": `Tìm ${r.name.toLowerCase()}`, autocomplete: "off", oninput: () => ((st.q = box.value), (st.page = 1), draw()) });
  const filters = (r.filters ?? []).map((f) =>
    h("select", { "aria-label": f.name, onchange: (e) => ((st.f[f.id] = e.target.value), (st.page = 1), draw()) }, h("option", { value: "" }, f.all ?? f.name), (typeof f.options === "function" ? f.options(ui) : f.options).map((o) => h("option", { value: o.id, selected: String(o.id) === st.f[f.id] }, o.name))),
  );
  const csv = r.csv && ui.can("tai", id) && h("button", { type: "button", class: "qt-btn", onclick: () => download(ordered(matched())) }, icon("file", 18), h("span", {}, "Tải CSV"));
  const download = (rows) => {
    if (!rows.length) return toast("Không có dòng nào để tải.", { tone: "xau" });
    saveCsv(id, r.csv.map((c) => c[0]), rows.map((x) => r.csv.map((c) => c[1](x, ui))));
    toast(`Đã tải ${num(rows.length)} dòng.${r.csvNote ? ` ${r.csvNote}` : ""}`);
  };

  const removeRows = async (rows) => {
    if (!(await ask({ title: `Xóa ${rows.length > 1 ? `${rows.length} ${r.one_name}` : ui.nameOf(id, rows[0])}?`, text: r.removeText?.(rows, ui) ?? "Xóa rồi thì không còn trong danh sách.", ok: rows.length > 1 ? `Xóa ${rows.length}` : "Xóa", danger: true }))) return;
    try {
      const undo = await store.remove(id, rows.map((x) => x.id));
      picked.clear();
      draw();
      toast(rows.length > 1 ? `Đã xóa ${rows.length} ${r.one_name}.` : `Đã xóa ${r.one_name}.`, undo ? { undo: { name: "Hoàn tác", run: () => (undo(), toast("Đã lấy lại.")) } } : {});
    } catch (e) {
      toast(e.loi ?? "Chưa xóa được.", { tone: "xau" });
    }
  };
  /** Đổi cùng một ô cho nhiều dòng, ví dụ xác nhận mười đơn một lượt. */
  const setAll = async (rows, change, name) => {
    let ok = 0;
    let bad = "";
    view.busy = true;
    for (const x of rows)
      try {
        await store.save(id, typeof change === "function" ? change(x, ui) : change, x);
        ok++;
      } catch (e) {
        bad = e.loi ?? Object.values(e.o ?? {})[0] ?? "Có dòng chưa đổi được.";
      }
    view.busy = false;
    picked.clear();
    draw();
    if (ok) toast(`${name}: ${ok} ${r.one_name}.`);
    if (bad) toast(bad, { tone: "xau" });
  };
  const drawBulk = (rows) => {
    const on = rows.filter((x) => picked.has(x.id));
    bulk.hidden = !on.length;
    if (!on.length) return;
    const acts = canEdit ? (r.bulk ?? []) : [];
    bulk.replaceChildren(
      h("p", {}, h("b", {}, on.length), " đã chọn"),
      ...acts.map((a) => h("button", { type: "button", class: "qt-btn", onclick: () => setAll(on.filter((x) => a.fits?.(x) ?? true), a.change, a.done) }, a.name)),
      r.csv && ui.can("tai", id) ? h("button", { type: "button", class: "qt-btn", onclick: () => download(on) }, "Tải CSV") : "",
      canDelete ? h("button", { type: "button", class: "qt-btn qt-danger", onclick: () => removeRows(on) }, "Xóa") : "",
      h("button", { type: "button", class: "qt-bare", onclick: () => (picked.clear(), draw()) }, "Bỏ chọn"),
    );
  };

  const rowMenu = (x) => {
    const b = h("button", { type: "button", class: "qt-bare qt-more", "aria-haspopup": "menu", "aria-label": `Việc khác cho ${r.title(x, ui)}`, onclick: () =>
      menu(b, [
        { name: canEdit ? "Mở và sửa" : "Mở xem", icon: "page", href: `#/${id}/${encodeURIComponent(x.id)}` },
        ...(r.rowActions?.(x, ui) ?? []),
        r.copy && ui.can("them", id) && { name: "Nhân bản", icon: "copy", run: () => ((ui.draft = r.copy(x, ui)), ui.go(`${id}/moi`)) },
        canDelete && "-",
        canDelete && { name: "Xóa", icon: "trash", danger: true, run: () => removeRows([x]) },
      ]) }, icon("more"));
    return b;
  };

  const head = (c) => {
    const [key, way] = (st.sort || r.sort || "").split(":");
    if (c.sort === undefined) return h("th", { scope: "col", class: c.num && "qt-num", "data-hide": c.hide }, c.name);
    const on = key === c.id;
    return h("th", { scope: "col", class: c.num && "qt-num", "data-hide": c.hide, "aria-sort": on ? (way === "giam" ? "descending" : "ascending") : "none" }, h("button", { type: "button", onclick: () => ((st.sort = `${c.id}:${on ? (way === "giam" ? "tang" : "giam") : c.num ? "giam" : "tang"}`), draw()) }, c.name, icon(on && way !== "giam" ? "up" : "down", 14)));
  };

  function draw() {
    keep();
    if (tabs) {
      const near = matched(true);
      const all = [{ id: "", name: "Tất cả" }, ...r.tabs.options];
      tabs.replaceChildren(
        ...all.map((o) => h("button", { type: "button", "aria-pressed": String(st.tab === String(o.id)), onclick: () => ((st.tab = String(o.id)), (st.page = 1), draw()) }, o.tone && level(o.tone, o.full), o.name, h("b", {}, num(o.id === "" ? near.length : near.filter((x) => String(x[r.tabs.field]) === String(o.id)).length)))),
      );
    }
    const rows = ordered(matched());
    const pages = Math.max(1, Math.ceil(rows.length / st.size));
    st.page = Math.min(st.page, pages);
    const from = (st.page - 1) * st.size;
    const part = rows.slice(from, from + st.size);
    for (const k of [...picked]) if (!rows.some((x) => x.id === k)) picked.delete(k);
    const none = !store.all(id).length;

    if (!rows.length)
      body.replaceChildren(
        h("div", { class: "qt-empty" }, icon(none ? r.icon : "search", 32), h("p", {}, none ? (r.empty ?? `Chưa có ${r.one_name} nào.`) : "Không có dòng nào khớp."), none ? canAdd && h("a", { class: "qt-btn qt-main", href: `#/${id}/moi` }, r.addName ?? `Thêm ${r.one_name}`) : h("button", { type: "button", class: "qt-btn", onclick: clear }, "Bỏ hết bộ lọc")),
      );
    else if (r.grid) body.replaceChildren(h("ul", { class: "qt-tiles" }, part.map((x) => h("li", {}, r.grid(x, ui), rowMenu(x)))));
    else {
      const every = h("input", { type: "checkbox", "aria-label": "Chọn cả trang", checked: part.every((x) => picked.has(x.id)), indeterminate: part.some((x) => picked.has(x.id)) && !part.every((x) => picked.has(x.id)), onchange: () => (part.forEach((x) => (every.checked ? picked.add(x.id) : picked.delete(x.id))), draw()) });
      body.replaceChildren(
        h(
          "table",
          { class: "qt-table" },
          h("caption", { class: "qt-an" }, `${r.name}, ${rows.length} dòng`),
          h("thead", {}, h("tr", {}, h("th", { class: "qt-pick" }, every), columns.map(head), h("th", {}, h("span", { class: "qt-an" }, "Việc khác")))),
          h(
            "tbody",
            {},
            part.map((x) =>
              h(
                "tr",
                { "data-picked": picked.has(x.id), "data-dim": r.dim?.(x) },
                h("td", { class: "qt-pick" }, h("input", { type: "checkbox", "aria-label": `Chọn ${r.title(x, ui)}`, checked: picked.has(x.id), onchange: (e) => (e.target.checked ? picked.add(x.id) : picked.delete(x.id), draw()) })),
                columns.map((c, i) => h("td", { class: [c.num && "qt-num", i === 0 && "qt-first"].filter(Boolean).join(" "), "data-hide": c.hide, "data-name": c.name }, i === 0 ? h("a", { class: "qt-row", href: `#/${id}/${encodeURIComponent(x.id)}` }, c.cell(x, ui)) : c.cell(x, ui))),
                h("td", { class: "qt-end" }, rowMenu(x)),
              ),
            ),
          ),
        ),
      );
    }
    foot.replaceChildren(
      h("p", {}, rows.length ? `${num(from + 1)} đến ${num(from + part.length)} trong ${num(rows.length)}` : ""),
      rows.length > SIZES[0] ? h("label", {}, "Mỗi trang ", h("select", { onchange: (e) => ((st.size = +e.target.value), (st.page = 1), draw()) }, SIZES.map((n) => h("option", { value: n, selected: n === st.size }, n)))) : "",
      pages > 1
        ? h("nav", { "aria-label": "Chia trang" }, h("button", { type: "button", class: "qt-btn", disabled: st.page === 1, "aria-label": "Trang trước", onclick: () => turn(-1) }, icon("left", 16)), h("span", {}, `Trang ${st.page} / ${pages}`), h("button", { type: "button", class: "qt-btn", disabled: st.page === pages, "aria-label": "Trang sau", onclick: () => turn(1) }, icon("right", 16)))
        : "",
    );
    drawBulk(rows);
  }
  const turn = (n) => {
    st.page += n;
    draw();
    body.scrollIntoView({ block: "nearest" });
  };
  const clear = () => {
    st.q = box.value = st.tab = "";
    for (const k of Object.keys(st.f)) st.f[k] = "";
    for (const s of filters) s.value = "";
    draw();
  };

  const canAdd = r.add !== false && ui.can("them", id);
  const foot = h("div", { class: "qt-foot" });
  const view = {
    title: r.name,
    refresh: draw,
    node: [
      h("div", { class: "qt-head" }, h("div", {}, h("h1", { tabindex: "-1" }, r.name), r.about && h("p", { class: "qt-quiet" }, r.about)), h("div", { class: "qt-do" }, csv, r.headActions?.(ui, () => draw()), canAdd && h("a", { class: "qt-btn qt-main", href: `#/${id}/moi` }, icon("plus", 18), r.addName ?? `Thêm ${r.one_name}`))),
      r.top?.(ui),
      h("section", { class: "qt-box qt-box-list", "aria-label": r.name }, tabs, h("div", { class: "qt-tools" }, h("div", { class: "qt-search" }, icon("search", 18), box), filters), bulk, body, foot),
    ],
  };
  draw();
  return view;
}
