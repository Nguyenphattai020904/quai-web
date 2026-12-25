// Giỏ hàng, mã giảm giá và đặt thử.
import { datMa, datSo, gio, ngheGio, TOI_DA, xemGio, xoaGio } from "../gio.mjs";
import { banNgoai, store } from "../kho.mjs";
import { money, sum } from "../quan-tri/chung.js";
import { datDon, kiemMa, phiGiao, tongDon } from "../quan-tri/shop-kho.js";
import { duongTui, hinh, html } from "../ve.mjs";
import { thay } from "./chung.js";

const $ = (s, root = document) => root.querySelector(s);
const form = $("[data-order]");
const list = $("[data-lines]");
const code = $("[data-code-form]");
const oMa = $("#ma");
let done = false;
let dangCo = [];

const view = (name) => document.querySelectorAll("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== name));
const caiDat = () => store.all("cai_dat")[0];
const tien = (mon) => sum(mon, (i) => i.gia * Math.min(i.sl, i.con));

/* ---------- Các món ---------- */

const dong = (k, i) => {
  const href = i.s?.hien ? `${duongTui(i.s)}#${i.mau}` : "/tui/";
  const sua = i.con ? `Lấy ${i.con} chiếc` : "Bỏ khỏi giỏ";
  return html`<li class="line" data-sp="${i.sp}" data-mau="${i.mau}"><a class="line-photo" href="${href}" tabindex="-1" aria-hidden="true">${hinh(k, (i.mauSp?.anh?.length ? i.mauSp.anh : i.s?.anh)?.[0], { sizes: "8rem", hex: i.mauSp?.hex ?? "#c6cdd0" })}</a><div><a class="line-name" href="${href}">${i.s?.ten ?? i.ten}</a><p class="line-color">${i.s && `${i.s.loai}, ${i.mauSp?.ten.toLowerCase() ?? "màu đã bỏ"}`}</p>${i.vuong && html`<p class="line-stop"><span>${i.con ? `Chỉ còn ${i.con} chiếc.` : i.vuong === "vừa hết hàng" ? "Màu này vừa hết hàng." : "Chiếc này đã ngừng bán."}</span> <button class="plain" type="button" data-so="${i.con}" aria-label="${sua}, ${i.ten}">${sua}</button></p>`}<div class="qty"><button type="button" data-so="${i.sl - 1}" data-nut="bot" aria-label="${i.sl === 1 ? `Bỏ ${i.ten} khỏi giỏ` : `Bớt một ${i.ten}`}"><span aria-hidden="true">−</span></button><span>${i.sl}</span><button type="button" data-so="${i.sl + 1}" data-nut="them" aria-label="Thêm một ${i.ten}"${i.sl >= Math.min(TOI_DA, i.con) && html` disabled`}><span aria-hidden="true">+</span></button></div></div><p class="line-price">${i.con > 0 && money(i.gia * Math.min(i.sl, i.con))}</p></li>`;
};

list.addEventListener("click", (e) => {
  const b = e.target.closest("[data-so]");
  if (!b) return;
  const li = b.closest(".line");
  $("[data-stop]").textContent = "";
  datSo(li.dataset.sp, li.dataset.mau, +b.dataset.so);
});

/* ---------- Mã giảm giá và tổng tiền ---------- */

/** Mã đang bật mà ai cũng dùng được, để người xem thử có cái bấm. */
const maGoiY = (tong) => store.all("ma_giam").find((m) => !m.toi_thieu && kiemMa([m], m.id, tong).ma);
const maDangDung = (tong) => {
  const { ma } = gio();
  return ma ? kiemMa(store.all("ma_giam"), ma, tong) : null;
};

const veTien = (mon) => {
  const hang = tien(mon);
  const cd = caiDat();
  const giam = maDangDung(hang);
  const phi = phiGiao(cd, hang);
  const { ma } = gio();
  const say = $("[data-code-say]");
  if (document.activeElement !== oMa) oMa.value = ma;
  oMa.toggleAttribute("aria-invalid", false);
  $("[data-code-go]").textContent = giam?.ma ? "Bỏ mã" : "Dùng mã";
  oMa.readOnly = !!giam?.ma;
  if (giam?.loi) {
    oMa.setAttribute("aria-invalid", "true");
    say.className = "error";
    say.textContent = giam.loi;
  } else {
    say.className = "small";
    const goiY = !giam && maGoiY(hang);
    say.replaceChildren(giam ? `Đã giảm ${money(giam.so)}.` : "");
    if (goiY) say.append("Đang có mã ", Object.assign(document.createElement("button"), { type: "button", className: "plain", textContent: goiY.id, onclick: () => datMa(goiY.id) }));
  }
  const thieu = cd.mien_phi_tu && phi ? cd.mien_phi_tu - hang : 0;
  const cac = [["Tiền hàng", money(hang)], giam?.ma && [`Mã ${giam.ma}`, `−${money(giam.so)}`], [thieu > 0 ? `Phí giao, thêm ${money(thieu)} nữa thì miễn phí` : "Phí giao", phi ? money(phi) : "Miễn phí"]].filter(Boolean);
  $("[data-sums]").replaceChildren(...[...cac, ["Tổng cộng", money(Math.max(0, hang - (giam?.so ?? 0)) + phi), "sum"]].map(([a, b, c]) => dongTien(a, b, c)));
};
const dongTien = (a, b, c = "") => {
  const div = Object.assign(document.createElement("div"), { className: c });
  div.append(Object.assign(document.createElement("dt"), { textContent: a }), Object.assign(document.createElement("dd"), { textContent: b }));
  return div;
};

code.addEventListener("submit", (e) => {
  e.preventDefault();
  if (oMa.readOnly) {
    oMa.value = "";
    datMa("");
    return oMa.focus();
  }
  datMa(oMa.value.trim().toUpperCase());
  oMa.value = gio().ma;
});

const nganHang = (dl, don) => {
  const cd = caiDat();
  const cac = [["Ngân hàng", cd.ck_ngan_hang], ["Số tài khoản", cd.ck_so], ["Tên tài khoản", cd.ck_ten], don && ["Số tiền", money(tongDon(don))], don && ["Nội dung", don.id]].filter((x) => x?.[1]);
  dl.hidden = !cac.length;
  dl.replaceChildren(...cac.map(([a, b]) => dongTien(a, b)));
};
const veTra = () => {
  const ck = form.elements.tra.value === "ck";
  $("[data-bank]").hidden = true;
  if (ck) nganHang($("[data-bank]"));
};
form.addEventListener("change", veTra);

/* ---------- Vẽ lại khi giỏ hoặc kho đổi ---------- */

const veHet = () => {
  if (done) return;
  const mon = xemGio();
  const k = banNgoai();
  // Giữ con trỏ bàn phím ở đúng nút vừa bấm
  const at = document.activeElement?.closest?.(".line");
  const nut = document.activeElement?.dataset?.nut;
  const moi = mon.map((i) => String(dong(k, i)));
  thay(list, dangCo, moi);
  dangCo = moi;
  if (at && !at.isConnected) {
    const cung = [...list.children].find((l) => l.dataset.sp === at.dataset.sp && l.dataset.mau === at.dataset.mau);
    ((cung && ($(`[data-nut="${nut}"]:enabled`, cung) ?? $("button:enabled", cung))) ?? $("button:enabled", list))?.focus();
  }
  veTien(mon);
  veTra();
  view(mon.length ? "full" : "empty");
};
veHet();
ngheGio(veHet);
store.watch(veHet);

/* ---------- Đặt đơn ---------- */

const so = (v) => v.replace(/[\s.-]/g, "").replace(/^\+84/, "0");
const problems = {
  ten: (v) => !v && "Bạn điền tên người nhận.",
  sdt: (v) => !/^0\d{9}$/.test(so(v)) && "Số điện thoại gồm 10 số, bắt đầu bằng 0.",
  dia_chi: (v) => !v && "Bạn điền địa chỉ giao hàng.",
};
const check = (name) => {
  const input = form.elements[name];
  const bad = problems[name](input.value.trim());
  input.toggleAttribute("aria-invalid", false);
  if (bad) input.setAttribute("aria-invalid", "true");
  $(`#e-${name}`).textContent = bad || "";
  return !bad;
};
for (const name in problems) form.elements[name].addEventListener("change", () => check(name));

$("[data-sample]").addEventListener("click", () => {
  form.elements.ten.value = "Người xem thử";
  form.elements.sdt.value = "0900 000 000";
  form.elements.dia_chi.value = "12 Đường Mẫu, Quận 1, TP. Hồ Chí Minh";
  Object.keys(problems).forEach(check);
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const stop = $("[data-stop]");
  stop.textContent = "";
  const wrong = Object.keys(problems).filter((n) => !check(n));
  if (wrong.length) return form.elements[wrong[0]].focus();
  await store.load(); // tab khác có thể vừa bán mất chiếc cuối
  veHet();
  const mon = xemGio();
  const vuong = mon.filter((i) => i.vuong);
  if (vuong.length) return void (stop.textContent = `Chưa đặt được: ${vuong.map((i) => `${i.ten} ${i.vuong}`).join("; ")}. Bạn sửa món đó trong giỏ rồi bấm lại.`);
  const get = (n) => form.elements[n].value.trim();
  const giam = maDangDung(tien(mon));
  if (giam?.loi) return void ((stop.textContent = `Mã ${gio().ma}: ${giam.loi} Bạn bỏ mã rồi bấm lại.`), oMa.focus());
  try {
    done = true;
    const don = datDon(store, { ten: get("ten"), sdt: so(get("sdt")), dia_chi: get("dia_chi"), loi_nhan: get("loi_nhan"), tra: form.elements.tra.value, hang: mon.map((i) => ({ sp: i.sp, mau: i.mau, co: "", sl: i.sl })), ma: giam?.ma ?? "" });
    xoaGio();
    $("[data-code]").textContent = don.id;
    $("[data-pay]").textContent = don.tra === "ck" ? `Bạn chuyển ${money(tongDon(don))} theo các dòng dưới đây, Quai thấy tiền thì gói túi.` : `Bạn trả ${money(tongDon(don))} khi nhận túi.`;
    if (don.tra === "ck") nganHang($("[data-bank-done]"), don);
    $("[data-to-owner]").href = `/quan-tri/#/don/${don.id}`;
    view("done");
    scrollTo(0, 0);
    $("[data-view=done] h1").focus();
  } catch (loi) {
    done = false;
    veHet();
    stop.textContent = loi.loi ?? "Chưa đặt được, bạn thử lại giúp.";
    if (!loi.loi) console.error(loi);
  }
});
