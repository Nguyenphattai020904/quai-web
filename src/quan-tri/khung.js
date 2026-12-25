// Khung của trang quản trị: đăng nhập, thanh bên, thanh trên, đường dẫn, tìm nhanh.
import { listView } from "./bang.js";
import { ago, ask, dialog, fold, h, icon, menu, timeText, toast } from "./chung.js";
import { formView } from "./mau.js";

/** Mở trang quản trị trong khung root theo bản khai báo cfg (xem DOC-TRUOC.md). */
export async function start(root, cfg) {
  const { store } = cfg;
  root.classList.add("qt");
  const ui = {
    cfg,
    store,
    dirty: false, // có ô đang sửa dở
    get me() {
      return store.me();
    },
    /** Quyền: xoa, tien, them, sua… Chủ làm được hết. */
    can(what, res) {
      const role = cfg.roles?.[store.me()?.vai_tro];
      return !(role?.deny?.includes(what) || (res && role?.hide?.includes(res)));
    },
    go: (path) => (location.hash = `#/${path}`),
    href: (path) => `#/${path}`,
    nameOf: (res, r) => (r ? (cfg.res[res]?.title?.(r) ?? r.ten ?? String(r.id)) : ""),
    draft: null, // bản nháp chuyển sang trang thêm mới khi bấm Nhân bản
  };

  root.replaceChildren(h("p", { class: "qt-wait", role: "status" }, "Đang mở"));
  try {
    await store.load();
  } catch (e) {
    root.replaceChildren(h("div", { class: "qt-wait" }, h("p", {}, e.loi ?? "Chưa mở được."), h("button", { class: "qt-btn", type: "button", onclick: () => location.reload() }, "Thử lại")));
    return;
  }
  if (store.me()) desk(root, ui);
  else door(root, ui);

  addEventListener("het-phien", () => {
    if (document.querySelector(".qt-relogin") || !root.querySelector(".qt-side")) return;
    const box = dialog({ title: "Đăng nhập lại", body: loginForm(ui, () => (box.close(), toast("Đã vào lại. Bạn bấm Lưu lần nữa."))) });
    box.classList.add("qt-relogin");
  });
}

/* ---------- Cửa vào ---------- */

function loginForm(ui, done) {
  const { door } = ui.cfg;
  const wrong = h("p", { class: "qt-wrong", role: "alert" });
  const user = door.user && h("input", { id: "qt-tk", name: "tai_khoan", autocomplete: "username", autocapitalize: "none", spellcheck: "false", required: true });
  const pass = h("input", { id: "qt-mk", name: "mat_khau", type: "password", autocomplete: "current-password", required: true });
  const keep = h("input", { type: "checkbox", name: "nho" });
  const eye = h("button", { type: "button", class: "qt-bare", "aria-pressed": "false", onclick: () => {
    const on = pass.type === "password";
    pass.type = on ? "text" : "password";
    eye.textContent = on ? "Ẩn" : "Hiện";
    eye.setAttribute("aria-pressed", on);
  } }, "Hiện");
  const go = h("button", { class: "qt-btn qt-main qt-wide", type: "submit" }, "Đăng nhập");
  const form = h(
    "form",
    {
      class: "qt-login",
      novalidate: true,
      async onsubmit(e) {
        e.preventDefault();
        const miss = [user, pass].find((i) => i && !i.value.trim());
        if (miss) {
          wrong.textContent = miss === user ? "Bạn gõ tên đăng nhập." : "Bạn gõ mật khẩu.";
          return miss.focus();
        }
        go.disabled = true;
        wrong.textContent = "";
        try {
          await ui.store.login({ tai_khoan: user?.value ?? "", mat_khau: pass.value, nho: keep.checked });
          done();
        } catch (err) {
          wrong.textContent = err.loi ?? "Chưa đăng nhập được. Thử lại giúp.";
          pass.setAttribute("aria-invalid", "true");
          pass.select();
        } finally {
          go.disabled = false;
        }
      },
    },
    user && h("div", { class: "qt-f" }, h("label", { htmlFor: "qt-tk" }, "Tên đăng nhập"), user),
    h("div", { class: "qt-f" }, h("label", { htmlFor: "qt-mk" }, "Mật khẩu"), h("div", { class: "qt-join" }, pass, eye)),
    h("label", { class: "qt-check" }, keep, "Nhớ máy này 30 ngày"),
    wrong,
    go,
  );
  const tries = door.accounts?.length && h(
    "div",
    { class: "qt-tries" },
    h("p", {}, "Bản mẫu có sẵn tài khoản để bạn thử:"),
    door.accounts.map((a) =>
      h("button", { type: "button", onclick: () => ((user.value = a.tai_khoan), (pass.value = a.mat_khau), form.requestSubmit()) }, h("b", {}, a.name), h("span", {}, a.note), h("code", {}, `${a.tai_khoan} / ${a.mat_khau}`)),
    ),
  );
  return h("div", {}, form, tries);
}

function door(root, ui) {
  const { brand, door: d } = ui.cfg;
  document.title = `Đăng nhập, ${brand.name}`;
  root.replaceChildren(
    h(
      "div",
      { class: "qt-door" },
      h("div", { class: "qt-door-art", "aria-hidden": "true" }, d.art?.()),
      h(
        "main",
        {},
        h("a", { class: "qt-door-mark", href: brand.site, "aria-label": `${brand.name}, về trang ngoài` }, brand.mark()),
        h("h1", {}, d.title),
        d.text && h("p", { class: "qt-quiet" }, d.text),
        loginForm(ui, () => desk(root, ui)),
        h("p", { class: "qt-door-back" }, h("a", { href: brand.site }, icon("left", 16), brand.siteName)),
      ),
    ),
  );
  if (matchMedia("(hover: hover)").matches) root.querySelector("input")?.focus(); // điện thoại thì đừng bật bàn phím lên ngay
}

/* ---------- Bên trong ---------- */

function desk(root, ui) {
  const { cfg, store } = ui;
  const { brand } = cfg;
  const main = h("main", { class: "qt-room", id: "qt-main" });
  const crumbs = h("nav", { class: "qt-crumbs", "aria-label": "Đang ở" });
  const side = h("aside", { class: "qt-side", id: "qt-side", "aria-label": "Thanh bên" });
  const seen = (id) => ui.can("xem", id);
  const itemOf = (id) => (id === "home" ? { name: "Tổng quan", icon: "home", path: "" } : { ...(cfg.res[id] ?? cfg.pages?.[id]), path: id });

  const drawMenu = () => {
    const at = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
    side.replaceChildren(
      h("a", { class: "qt-mark", href: "#/", "aria-label": `${brand.name} Quản trị` }, brand.mark(), " ", h("span", {}, "Quản trị")),
      h(
        "nav",
        { "aria-label": "Quản trị" },
        cfg.menu.map((g) => {
          const items = g.items.filter(seen);
          return items.length > 0 && h(
            "div",
            {},
            g.name && h("p", {}, g.name),
            h("ul", {}, items.map((id) => {
              const i = itemOf(id);
              const n = cfg.res[id]?.badge?.(ui);
              return h("li", {}, h("a", { href: `#/${i.path}`, "aria-current": at === i.path && "page", onclick: closeSide }, icon(i.icon), h("span", {}, i.name), n > 0 && h("b", { title: cfg.res[id].badgeName, "aria-label": `${n} ${cfg.res[id].badgeName ?? ""}` }, n)));
            })),
          );
        }),
      ),
      h("p", { class: "qt-side-foot" }, h("a", { href: brand.site, target: "_blank", rel: "noopener" }, icon("open", 18), brand.siteName)),
    );
  };

  const burger = h("button", { type: "button", class: "qt-bare qt-burger", "aria-label": "Mở danh mục", "aria-controls": "qt-side", "aria-expanded": "false", onclick: () => openSide() }, icon("menu", 24));
  const veil = h("div", { class: "qt-veil", onclick: () => closeSide() });
  const openSide = () => {
    root.setAttribute("data-side", "");
    burger.setAttribute("aria-expanded", "true");
    side.querySelector("a")?.focus();
  };
  const closeSide = () => {
    root.removeAttribute("data-side");
    burger.setAttribute("aria-expanded", "false");
  };
  addEventListener("keydown", (e) => e.key === "Escape" && root.hasAttribute("data-side") && (closeSide(), burger.focus()));

  const bell = h("button", { type: "button", class: "qt-bare qt-bell", "aria-haspopup": "menu", onclick: () => {
    const list = cfg.alerts?.(ui) ?? [];
    menu(bell, list.length ? list.map((a) => ({ name: a.text, icon: a.icon, href: `#/${a.path}` })) : [{ text: "Không có gì cần làm ngay." }]);
  } }, icon("bell"));
  const drawBell = () => {
    const n = (cfg.alerts?.(ui) ?? []).length;
    bell.replaceChildren(icon("bell"), n ? h("b", {}, n) : "");
    bell.setAttribute("aria-label", n ? `${n} việc cần để ý` : "Việc cần để ý");
  };
  const face = h("button", { type: "button", class: "qt-face", "aria-haspopup": "menu", onclick: () =>
    menu(face, [
      { text: `${ui.me?.ten ?? ""}${cfg.roles ? `, ${(cfg.roles[ui.me?.vai_tro]?.name ?? "").toLowerCase()}` : ""}` },
      "-",
      { name: "Đổi mật khẩu", icon: "lock", run: () => password(ui) },
      { name: brand.siteName, icon: "open", href: brand.site, blank: true },
      cfg.reset && { name: "Trả lại dữ liệu mẫu", icon: "undo", run: async () => (await ask({ title: "Trả lại dữ liệu mẫu?", text: "Mọi thứ bạn đã thêm, sửa hoặc xóa trong bản thử này sẽ mất, và quay về như lúc đầu.", ok: "Trả lại", danger: true })) && (cfg.reset(), toast("Đã trả lại dữ liệu mẫu."), ui.go("")) },
      "-",
      { name: "Đăng xuất", icon: "out", run: leave },
    ]) }, h("span", { "aria-hidden": "true" }, (ui.me?.ten ?? "?").split(" ").at(-1)[0]), h("span", { class: "qt-an" }, "Tài khoản"));
  const leave = async () => {
    if (ui.dirty && !(await ask({ title: "Đăng xuất?", text: "Phần đang sửa dở chưa lưu sẽ mất.", ok: "Đăng xuất", danger: true }))) return;
    ui.dirty = false;
    await store.logout().catch(() => {});
    stop.abort();
    off();
    history.replaceState(null, "", location.pathname);
    door(root, ui);
  };
  const quick = (cfg.quick ?? []).filter((q) => ui.can("them", q.res));
  const add = quick.length > 0 && h("button", { type: "button", class: "qt-btn qt-main qt-add", "aria-haspopup": "menu", onclick: () => menu(add, quick.map((q) => ({ name: q.name, icon: q.icon, href: `#/${q.res}/moi` }))) }, icon("plus", 18), h("span", {}, "Thêm"));

  root.replaceChildren(
    h("a", { class: "qt-skip", href: "#qt-main", onclick: (e) => (e.preventDefault(), main.querySelector("h1")?.focus()) }, "Tới nội dung"),
    side,
    veil,
    h(
      "div",
      { class: "qt-body" },
      h("header", { class: "qt-top" }, burger, crumbs, h("button", { type: "button", class: "qt-find", onclick: () => find(ui) }, icon("search", 18), h("span", {}, "Tìm mọi thứ"), h("kbd", {}, "Ctrl K")), add, bell, face),
      cfg.notice && h("aside", { class: "qt-notice", "aria-label": "Về bản mẫu này" }, cfg.notice),
      main,
    ),
  );

  const stop = new AbortController();
  const { signal } = stop;
  let last = null;

  const show = (keepScroll = false) => {
    if (!ui.me) return;
    const [path, query = ""] = location.hash.replace(/^#\/?/, "").split("?");
    const [id = "", key] = path.split("/").map(decodeURIComponent);
    const res = cfg.res[id];
    const page = cfg.pages?.[id];
    let view;
    if (id && !seen(id)) view = lost("Mục này chỉ chủ shop mở được.");
    else if (!id) view = { title: "Tổng quan", node: cfg.home(ui) };
    else if (page) view = { title: page.name, node: page.render(ui) };
    else if (res?.one) view = formView(ui, id, store.all(id)[0]);
    else if (res && key === "moi" && ui.can("them", id) && res.add !== false) view = formView(ui, id, null);
    else if (res && key) {
      const r = store.get(id, key);
      view = r ? formView(ui, id, r) : lost(`Không thấy ${res.one_name} này. Có thể đã xóa rồi.`, id);
    } else if (res) view = listView(ui, id, new URLSearchParams(query));
    else view = lost("Không có trang này.");
    document.title = `${view.title}, ${brand.name}`;
    crumbs.replaceChildren(...[!id ? "" : h("a", { href: "#/" }, "Tổng quan"), res && !res.one && key && h("a", { href: `#/${id}` }, res.name)].filter(Boolean), h("span", { "aria-current": "page" }, view.title));
    main.replaceChildren(...[view.node].flat().filter(Boolean));
    drawMenu();
    drawBell();
    if (!keepScroll) scrollTo(0, 0);
    ui.view = view;
  };
  const lost = (text, back) => ({ title: "Không thấy", node: h("div", { class: "qt-empty" }, icon("search", 32), h("h1", { tabindex: "-1" }, text), h("a", { class: "qt-btn", href: `#/${back ?? ""}` }, back ? "Về danh sách" : "Về tổng quan")) });

  let asking = false;
  addEventListener(
    "hashchange",
    async () => {
      if (location.hash === last || asking) return;
      if (ui.dirty) {
        const want = location.hash;
        history.replaceState(null, "", last ?? "#/");
        const here = location.hash;
        asking = true;
        const leave = await ask({ title: "Chưa lưu", text: "Bạn đang sửa dở. Rời trang này thì phần chưa lưu sẽ mất.", ok: "Bỏ phần đang sửa", cancel: "Ở lại", danger: true });
        asking = false;
        if (!leave) return location.hash !== here && history.replaceState(null, "", here);
        ui.dirty = false;
        if (location.hash === here) history.replaceState(null, "", want); // đã bấm sang trang khác nữa thì theo trang đó
      }
      last = location.hash;
      show();
      main.querySelector("h1")?.focus({ preventScroll: true });
    },
    { signal },
  );
  addEventListener("beforeunload", (e) => ui.dirty && e.preventDefault(), { signal });
  addEventListener(
    "keydown",
    (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") (e.preventDefault(), document.querySelector("dialog[open]") || find(ui));
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && ui.view?.save) (e.preventDefault(), ui.view.save());
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        const box = main.querySelector("[type=search]");
        if (box) (e.preventDefault(), box.focus());
      }
    },
    { signal },
  );
  // Dữ liệu đổi (kể cả từ tab khác): vẽ lại, trừ khi đang gõ dở.
  let wait;
  const off = store.watch(() => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      drawMenu();
      drawBell();
      if (!ui.dirty && !document.querySelector("dialog[open]") && !ui.view?.busy) ui.view?.refresh ? ui.view.refresh() : show(true);
    }, 30);
  });
  ui.redraw = () => show(true);
  last = location.hash;
  show();
  main.querySelector("h1")?.focus({ preventScroll: true });
}

/* ---------- Tìm mọi thứ ---------- */

function find(ui) {
  const { cfg, store } = ui;
  const box = h("input", { type: "search", placeholder: cfg.findText ?? "Tên, số điện thoại, mã", "aria-label": "Tìm mọi thứ", autocomplete: "off", role: "combobox", "aria-expanded": "true", "aria-controls": "qt-hits" });
  const list = h("div", { class: "qt-hits", id: "qt-hits", role: "listbox" });
  let links = [];
  let at = 0;
  const mark = (n) => {
    at = (n + links.length) % links.length || 0;
    links.forEach((a, i) => a.setAttribute("aria-selected", i === at));
    links[at]?.scrollIntoView({ block: "nearest" });
  };
  const run = () => {
    const q = fold(box.value.trim());
    const tidy = q.replace(/[\s.]/g, "");
    const groups = [];
    if (q)
      for (const [id, r] of Object.entries(cfg.res)) {
        if (r.one || !r.search || !ui.can("xem", id)) continue;
        const hits = store.all(id).filter((x) => fold(r.search(x, ui)).includes(q) || (/^\d{3,}$/.test(tidy) && fold(r.search(x, ui)).replace(/[\s.]/g, "").includes(tidy)));
        if (hits.length) groups.push([r.name, hits.slice(0, 5).map((x) => ({ name: r.title(x, ui), note: r.note?.(x, ui), icon: r.icon, href: `#/${id}/${encodeURIComponent(x.id)}` })), hits.length > 5 && `#/${id}?q=${encodeURIComponent(box.value.trim())}`]);
      }
    const pages = cfg.menu.flatMap((g) => g.items).filter((id) => ui.can("xem", id)).map((id) => (id === "home" ? { name: "Tổng quan", icon: "home", href: "#/" } : { name: (cfg.res[id] ?? cfg.pages[id]).name, icon: (cfg.res[id] ?? cfg.pages[id]).icon, href: `#/${id}` }));
    const makes = (cfg.quick ?? []).filter((x) => ui.can("them", x.res)).map((x) => ({ name: `Thêm ${x.name.toLowerCase()}`, icon: "plus", href: `#/${x.res}/moi` }));
    const near = [...makes, ...pages].filter((p) => fold(p.name).includes(q));
    if (near.length) groups.push([q ? "Trang" : "Đi nhanh", near.slice(0, q ? 6 : 14)]);
    list.replaceChildren(
      ...(groups.length
        ? groups.map(([name, hits, more]) => h("section", {}, h("h3", {}, name), hits.map((x) => h("a", { href: x.href, role: "option", tabindex: "-1", onclick: () => win.close() }, icon(x.icon, 18), h("span", {}, x.name), x.note && h("small", {}, x.note))), more && h("a", { href: more, role: "option", tabindex: "-1", class: "qt-hit-more", onclick: () => win.close() }, "Xem hết")))
        : [h("p", { class: "qt-quiet" }, `Không thấy gì có “${box.value.trim()}”.`)]),
    );
    links = [...list.querySelectorAll("a")];
    mark(0);
  };
  box.addEventListener("input", run);
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") (e.preventDefault(), mark(at + 1));
    if (e.key === "ArrowUp") (e.preventDefault(), mark(at - 1));
    if (e.key === "Enter") (e.preventDefault(), links[at]?.click());
  });
  const win = dialog({ title: "Tìm mọi thứ", body: [box, list] });
  win.classList.add("qt-finder");
  run();
  box.focus();
}

/* ---------- Đổi mật khẩu ---------- */

function password(ui) {
  const short = ui.cfg.door.shortest ?? 8;
  const make = (id, name, auto) => ({ id, input: h("input", { id: `qt-${id}`, type: "password", autocomplete: auto }), wrong: h("p", { class: "qt-wrong", role: "alert" }), name });
  const cells = [make("cu", "Mật khẩu đang dùng", "current-password"), make("moi", `Mật khẩu mới, ít nhất ${short} ký tự`, "new-password"), make("lai", "Gõ lại mật khẩu mới", "new-password")];
  const [cu, moi, lai] = cells;
  const form = h("form", { novalidate: true, async onsubmit(e) {
    e.preventDefault();
    for (const c of cells) c.wrong.textContent = "";
    if (!cu.input.value) return (cu.wrong.textContent = "Bạn gõ mật khẩu đang dùng."), cu.input.focus();
    if (moi.input.value.trim().length < short) return (moi.wrong.textContent = `Cần ít nhất ${short} ký tự. Ghép vài từ không liên quan là dễ nhớ nhất.`), moi.input.focus();
    if (moi.input.value !== lai.input.value) return (lai.wrong.textContent = "Hai lần gõ chưa giống nhau."), lai.input.focus();
    try {
      await ui.store.password({ cu: cu.input.value, moi: moi.input.value });
      box.close();
      toast("Đã đổi mật khẩu.");
    } catch (err) {
      if (err.o) for (const c of cells) c.wrong.textContent = err.o[c.id] ?? "";
      else toast(err.loi, { tone: "xau" });
    }
  } }, cells.map((c) => h("div", { class: "qt-f" }, h("label", { htmlFor: c.input.id }, c.name), c.input, c.wrong)), h("footer", {}, h("button", { class: "qt-btn", type: "button", onclick: () => box.close() }, "Thôi"), h("button", { class: "qt-btn qt-main", type: "submit" }, "Đổi mật khẩu")));
  const box = dialog({ title: "Đổi mật khẩu", body: form });
}

/* ---------- Nhật ký: ai đã làm gì, lúc nào ---------- */

const DID = { them: "thêm", sua: "sửa", xoa: "xóa", vao: "đăng nhập", sai_mat_khau: "gõ sai mật khẩu", doi_mat_khau: "đổi mật khẩu" };
const DID_ICON = { them: "plus", sua: "page", xoa: "trash", vao: "person", sai_mat_khau: "warn", doi_mat_khau: "lock" };

export function logLine(ui, n, full = false) {
  const res = ui.cfg.res[n.bang];
  const r = res && ui.store.get(n.bang, n.doi_tuong);
  const plain = ["vao", "sai_mat_khau", "doi_mat_khau"].includes(n.viec);
  const name = r ? ui.nameOf(n.bang, r) : n.ten;
  const labels = (n.ghi ?? "").split(",").map((s) => s.trim()).filter(Boolean).map((id) => res?.names?.[id] ?? res?.fieldName?.(id)).filter(Boolean);
  return h(
    "li",
    {},
    icon(DID_ICON[n.viec] ?? "page", 18),
    h("div", {}, h("p", {}, n.ai && h("b", {}, `${n.ai} `), n.ai ? DID[n.viec] : h("b", {}, DID[n.viec][0].toUpperCase() + DID[n.viec].slice(1)), !plain && [` ${res?.one_name ?? n.bang} `, r && !res.one ? h("a", { href: `#/${n.bang}/${encodeURIComponent(r.id)}` }, name) : (name ?? `số ${n.doi_tuong}`)]), h("small", {}, h("time", { datetime: n.luc, title: timeText(n.luc) }, full ? timeText(n.luc) : ago(n.luc)), n.viec === "sua" && labels.length > 0 && `, đổi ${[...new Set(labels)].join(", ").toLowerCase()}`)),
  );
}

export const logPage = {
  name: "Nhật ký",
  icon: "clock",
  render(ui) {
    const all = ui.store.all("nhat_ky");
    const list = h("ol", { class: "qt-log" });
    const pick = h("select", { "aria-label": "Lọc nhật ký", onchange: () => draw() }, h("option", { value: "" }, "Mọi việc"), Object.entries(ui.cfg.res).filter(([id]) => all.some((n) => n.bang === id)).map(([id, r]) => h("option", { value: id }, r.name)));
    let days = 0;
    const more = h("button", { type: "button", class: "qt-btn", onclick: () => draw(true) }, "Xem thêm");
    const draw = (add) => {
      days = add ? days + 40 : 40;
      const rows = all.filter((n) => !pick.value || n.bang === pick.value);
      list.replaceChildren(...rows.slice(0, days).map((n) => logLine(ui, n, true)));
      if (!rows.length) list.replaceChildren(h("li", {}, h("p", { class: "qt-quiet" }, "Chưa có gì.")));
      more.hidden = rows.length <= days;
    };
    draw();
    return [h("div", { class: "qt-head" }, h("h1", { tabindex: "-1" }, "Nhật ký"), pick), h("section", { class: "qt-box" }, list), more];
  },
};
