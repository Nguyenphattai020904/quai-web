// Cách vẽ từng vùng của cửa hàng từ dữ liệu trong kho. Lúc build, Astro gọi để ra HTML tĩnh;
// trong trình duyệt, scripts/chung.js gọi lại và chỉ thay những phần khác đi.
// Mỗi vùng trả một mảng, mỗi phần tử là đúng một thẻ con. Chữ trong ${} luôn được thoát.
import { cacCo, dungDua } from "./anh.mjs";
import { GOC } from "./goc.mjs";
import { money, phoneText } from "./quan-tri/chung.js";
import { conHang, tonCua } from "./quan-tri/shop-kho.js";

const DOI = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
class Html {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
const chu = (v) => (v instanceof Html ? v.s : Array.isArray(v) ? v.map(chu).join("") : v === false || v === null || v === undefined ? "" : String(v).replace(/[&<>"']/g, (c) => DOI[c]));
export const html = (phan, ...v) => new Html(phan.reduce((a, p, i) => a + chu(v[i - 1]) + p));

/* ---------- Tra trong kho ---------- */

const theoThuTu = (a, b) => (a.thu_tu ?? 1e6) - (b.thu_tu ?? 1e6);
const dangBan = (k) => k.san_pham.filter((s) => s.hien).sort(theoThuTu);
const mauDau = (s) => s.mau.find((m) => tonCua(s, m.id) > 0) ?? s.mau[0];
const anhMau = (s, m) => (m?.anh?.length ? m.anh : s.anh);
const goiTui = (s) => (/^túi /i.test(s.ten) ? s.ten : `Túi ${s.ten}`);
const thuong = (t) => t.charAt(0).toLowerCase() + t.slice(1);
/** Tám túi có sẵn có trang riêng dựng lúc build. Túi thêm sau thì xem ở trang chung. */
export const duongTui = (s) => (GOC.san_pham.some((g) => g.id === s.id) ? `/tui/${s.id}/` : `/tui/xem/?ma=${encodeURIComponent(s.id)}`);
export const tieuDe = (s) => (s?.hien ? `${goiTui(s)}, ${thuong(s.loai)}, Quai` : "Túi đã ngừng bán, Quai");

/* ---------- Mảnh dùng lại ---------- */

/** Ảnh trong kho, hoặc hình vẽ chiếc túi đúng màu nếu chủ shop chưa đưa ảnh lên. */
export function hinh(k, url, { alt = "", sizes, som, hex }) {
  if (!url) return html`<svg class="chua-anh" viewBox="-20 -14 120 150" ${alt ? html`role="img" aria-label="${alt}"` : html`aria-hidden="true"`}><path d="M27 48V34a13 13 0 0 1 26 0v14" fill="none" stroke="${hex}" stroke-width="3.5"/><path d="M15 47h50l5 35H10z" fill="${hex}"/></svg>`;
  const co = cacCo(url);
  const a = k.anh.find((x) => x.duong_dan === url);
  return html`<img src="${url}"${co && html` srcset="${co}" sizes="${sizes}"`} alt="${alt}" width="${a?.rong || 640}" height="${a?.cao || 800}" loading="${som ? "eager" : "lazy"}"${som && html` fetchpriority="high"`} decoding="async">`;
}

const gia = (s) => html`<span>${money(s.gia)}</span>${s.gia_cu > s.gia && html` <s><span class="hide">Giá cũ </span>${money(s.gia_cu)}</s>`}`;

/** Một ô túi: ảnh, tên, giá. mau: chỉ nói về một màu, dùng ở trang Tất cả túi. */
function o(k, s, { mau, sizes, som, lop }) {
  const m = mau ?? s.mau[0];
  const url = mau ? anhMau(s, mau)[0] : (s.anh[0] ?? anhMau(s, m)[0]);
  const het = mau ? !tonCua(s, mau.id) : !conHang(s);
  return html`<a class="tile${lop && ` ${lop}`}" href="${duongTui(s)}${mau && mau !== s.mau[0] && `#${mau.id}`}" data-nhom="${s.nhom}"${dungDua(url) && html` data-swing`}><span class="tile-photo">${hinh(k, url, { sizes, som, hex: m?.hex })}</span><span class="tile-name">${s.ten}</span><span class="tile-type">${s.loai}${mau && `, ${mau.ten.toLowerCase()}`}</span><span class="tile-price">${gia(s)}${het && html` <span class="tile-out">Hết hàng</span>`}</span></a>`;
}

const conIt = (cd, con) => (con > 0 && con <= cd.canh_bao_ton ? `Còn ${con} chiếc` : "");
const giaoHang = (cd) => (cd.phi_giao ? `phí ${money(cd.phi_giao)}${cd.mien_phi_tu ? `, đơn từ ${money(cd.mien_phi_tu)} thì miễn phí` : ""}` : "không tính phí");

/** Hình chiếc túi đúng tỉ lệ cạnh tờ A4 và điện thoại, đọc số đo từ dòng Kích thước trong Thông số. */
function tiLe(s) {
  const dong = s.thong_so.find((t) => /kích thước/i.test(t.ten));
  const [w, c, d, q = c / 2] = (dong?.noi_dung.match(/\d+([.,]\d+)?/g) ?? []).map((n) => +n.replace(",", "."));
  if (!(w > 3 && c > 3 && d > 0 && w < 120 && c < 120 && q < 120)) return "";
  const cach = 5;
  const day = Math.max(c + q, 29.7) + 2;
  const a4 = w + cach;
  const dt = a4 + 21 + cach;
  const r = Math.min(w * 0.32, q);
  const n = (x) => +x.toFixed(2);
  return html`<figure class="scale" data-draw><svg viewBox="-0.5 0 ${n(dt + 9)} ${n(day + 0.5)}" role="img" aria-label="${goiTui(s)} rộng ${w} cm, cao ${c} cm, dày ${d} cm, đặt cạnh tờ giấy A4 và điện thoại"><path class="scale-handle" d="M${n(w / 2 - r)} ${n(day - c)}v${n(r - q)}a${n(r)} ${n(r)} 0 0 1 ${n(2 * r)} 0v${n(q - r)}" pathLength="1"/><rect class="scale-bag" x="0" y="${n(day - c)}" width="${w}" height="${c}"/><rect class="scale-thing" x="${n(a4)}" y="${n(day - 29.7)}" width="21" height="29.7"/><rect class="scale-thing" x="${n(dt)}" y="${n(day - 16)}" width="7.6" height="16" rx="1.2"/><text class="scale-on" x="${n(w / 2)}" y="${n(day - c / 2 + 1)}">${w} × ${c}</text><text x="${n(a4 + 10.5)}" y="${n(day - 14)}">A4</text></svg><figcaption>Vẽ đúng tỉ lệ: túi, tờ A4, điện thoại 6,7 inch. Túi dày ${d} cm.</figcaption></figure>`;
}

/* ---------- Các vùng ---------- */

const PHAN_TU = "(min-width: 60rem) 25vw, 50vw";
const NUA = "(min-width: 60rem) 50vw, 100vw";

export const VUNG = {
  /** Dải chữ trên cùng. */
  tin: (k) => {
    const nd = k.noi_dung[0];
    return nd.thong_bao_bat && nd.thong_bao ? [html`<p>${nd.thong_bao}</p>`] : [];
  },

  /** Câu hỏi mở đầu trang chủ và ảnh đi theo từng nơi. */
  hero: (k) => {
    const nd = k.noi_dung[0];
    const noi = nd.noi.map((n) => ({ ...n, s: k.san_pham.find((s) => s.id === n.sp) })).filter((n) => n.s?.hien && n.chu);
    const dau = Math.max(0, noi.findIndex((n) => n.dau));
    const cuoi = noi.length - 1;
    return [
      html`<h1>${nd.cau_hoi} ${noi.map((n, i) => html`${i === cuoi && i > 0 && "hay "}<span class="way"><a href="${duongTui(n.s)}"${i === dau && html` class="on"`} data-way>${n.chu}</a>${i === cuoi ? "?" : i < cuoi - 1 && ","}</span> `)}</h1>`,
      html`<div class="hero-photos" aria-hidden="true">${noi.map((n, i) => html`<div class="hero-photo${i === dau && " on"}" data-photo>${hinh(k, n.anh[0] ?? n.s.anh[0], { sizes: "(min-width: 60rem) 42vw, 100vw", som: i === dau, hex: n.s.mau[0]?.hex })}</div>`)}</div>`,
    ];
  },

  /** Túi nổi bật ở trang chủ. Trên màn rộng lưới có 4 cột, ô lớn chiếm 2 cột 2 hàng, ô lời dẫn 2 cột.
   *  Số ô lớn tính theo số túi để lưới luôn kín; dư đúng một túi thì lời dẫn trải hết hàng. */
  tuong: (k) => {
    const ds = dangBan(k).filter((s) => s.noi_bat);
    const du = ds.length % 4;
    const lon = (ds.length < 8 ? [0, 1] : [0, 7]).slice(0, [2, 1, 0, 1][du]);
    const nd = k.noi_dung[0];
    return [
      html`<h2 class="hide" id="tuong">Túi nổi bật</h2>`,
      ...ds.map((s, i) => o(k, s, { sizes: lon.includes(i) ? NUA : PHAN_TU, lop: lon.includes(i) && `wide${i === 7 ? " right" : ""}` })),
      html`<p class="wall-note${du === 1 && (ds.length === 1 ? " beside" : " full")}"><span>${nd.loi_dan}</span> <a href="/tui/">${nd.chu_nut}</a></p>`,
    ];
  },

  /** Ba lời hứa. */
  hua: (k) => {
    const nd = k.noi_dung[0];
    return [
      html`<h2>${nd.hua_ten}</h2>`,
      html`<dl data-draw>${nd.hua.map((x) => html`<div><dt>${x.ten}</dt><dd>${x.noi_dung}</dd></div>`)}</dl>`,
      html`<p><a href="/giao-hang-doi-tra/">Giao và đổi trả ra sao</a></p>`,
    ];
  },

  /** Nút lọc theo nhóm. */
  loc: (k) => {
    const ds = dangBan(k).flatMap((s) => s.mau.map(() => s.nhom));
    const nhom = k.nhom.filter((n) => n.hien && ds.includes(n.id)).sort(theoThuTu);
    return [{ id: "", ten: "Tất cả" }, ...nhom].map((n) => html`<button type="button" data-filter="${n.id}" aria-pressed="${n.id === "" ? "true" : "false"}">${n.ten} <span>${n.id ? ds.filter((x) => x === n.id).length : ds.length}</span></button>`);
  },

  /** Mọi túi đang bán, mỗi màu một ô. */
  "tat-ca": (k) => {
    const ds = dangBan(k).flatMap((s) => s.mau.map((mau) => [s, mau]));
    return ds.length ? ds.map(([s, mau], i) => o(k, s, { mau, sizes: PHAN_TU, som: i < 2 })) : [html`<p class="wall-empty">Chưa có chiếc nào đang bán.</p>`];
  },

  /** Trang một chiếc túi. */
  tui: (k, ma) => {
    const s = k.san_pham.find((x) => x.id === ma);
    if (!s?.hien)
      return [html`<div class="gone"><h1>${s ? `${s.ten} đã ngừng bán` : "Chiếc này không còn ở đây"}</h1><p>${s ? "Quai không nhận đơn cho chiếc này nữa." : "Có thể đường dẫn sai, hoặc chủ shop đã gỡ xuống."}</p><p><a class="solid" href="/tui/">Xem các túi đang bán</a></p></div>`];
    const chon = mauDau(s);
    const cd = k.cai_dat[0];
    return [
      html`<div class="bag-photos">${s.mau.map((m) => {
        const anh = anhMau(s, m);
        const ta = `${goiTui(s)} màu ${m.ten.toLowerCase()}`;
        return html`<ul class="shots${anh.length < 2 && " single"}" data-shots="${m.id}"${m !== chon && html` hidden`}${anh.length > 1 && html` tabindex="0"`} aria-label="Ảnh màu ${m.ten.toLowerCase()}">${(anh.length ? anh : [""]).map((url, i) => html`<li>${hinh(k, url, { alt: k.anh.find((a) => a.duong_dan === url)?.mo_ta || `${ta}${anh.length ? `, ảnh ${i + 1}` : ", chưa có ảnh"}`, sizes: "(min-width: 60rem) 58vw, 100vw", som: m === chon && i === 0, hex: m.hex })}</li>`)}</ul>`;
      })}</div>`,
      html`<div class="bag-info"><h1>${s.ten}</h1><p class="bag-type">${s.loai}</p><p class="bag-price">${gia(s)}</p><form class="buy" data-buy><fieldset><legend>Màu <span data-color-name>${chon?.ten}</span></legend><div class="colors">${s.mau.map((m) => {
        const con = tonCua(s, m.id);
        return html`<label><input type="radio" name="color" value="${m.id}" data-name="${m.ten}" data-left="${conIt(cd, con)}"${m === chon && html` checked`}><span class="color-photo${!con && " out"}">${hinh(k, anhMau(s, m)[0], { sizes: "6rem", hex: m.hex })}</span><span class="hide">${m.ten}${!con && ", hết hàng"}</span></label>`;
      })}</div></fieldset><p class="left" data-left-text>${conIt(cd, chon && tonCua(s, chon.id))}</p><button class="grab" type="submit"${!conHang(s) && html` disabled`}><span data-buy-text>${conHang(s) ? "Thêm vào giỏ" : "Đang hết hàng"}</span></button><p class="added" role="status" data-added></p></form>${s.mo_ta && html`<p class="bag-text">${s.mo_ta}</p>`}<dl class="facts">${s.thong_so.map((t) => html`<div><dt>${t.ten}</dt><dd>${t.noi_dung}</dd></div>`)}<div><dt>Giao hàng</dt><dd>2 đến 4 ngày, ${giaoHang(cd)}</dd></div></dl>${tiLe(s)}</div>`,
    ];
  },

  /** Bốn chiếc khác ở cuối trang chi tiết. */
  khac: (k, ma) => {
    const ds = dangBan(k);
    const tu = ds.findIndex((s) => s.id === ma) + 1;
    return [...ds.slice(tu), ...ds.slice(0, tu)].filter((s) => s.id !== ma).slice(0, 4).map((s) => o(k, s, { sizes: PHAN_TU }));
  },

  /** Đoạn nói về phí giao ở trang Giao và đổi trả. */
  "phi-giao": (k) => {
    const cd = k.cai_dat[0];
    return [html`<p>Trong TP. Hồ Chí Minh và Hà Nội: 2 ngày. Tỉnh khác: 3 đến 4 ngày. ${cd.phi_giao ? `Phí giao ${money(cd.phi_giao)} một đơn${cd.mien_phi_tu ? `, đơn từ ${money(cd.mien_phi_tu)} thì Quai trả phí giao` : ""}.` : "Quai trả phí giao."}</p>`];
  },

  /** Chỗ gọi và nhắn ở chân trang. */
  "lien-he": (k) => {
    const cd = k.cai_dat[0];
    const so = String(cd.sdt ?? "").replace(/[^\d+]/g, "");
    return [
      html`<p>${cd.ten_shop}${cd.dia_chi && `, ${cd.dia_chi}`}</p>`,
      html`<p>${so && html`<a href="tel:${so}">Gọi ${phoneText(so)}</a>`} ${/^https:\/\//.test(cd.zalo ?? "") && html`<a href="${cd.zalo}" rel="noopener">Nhắn Zalo</a>`}</p>`,
    ];
  },
};
