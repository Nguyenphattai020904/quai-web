// Bản khai báo trang quản trị của một cửa hàng. Mỗi website chỉ đưa vào phần riêng của mình: tên, màu, kho, ô nội dung.
import { bars, line, spark, split } from "./bieu-do.js";
import { addDays, ago, ask, dayKey, dayShort, dayText, dueText, fromDay, h, icon, level, money, num, phoneText, short, status, sum, timeText, toast } from "./chung.js";
import { logLine, logPage } from "./khung.js";
import { field, uploader } from "./mau.js";
import { bienThe, kiemMa, maSo, phiGiao, tongDon, tongHang, tongTon } from "./shop-kho.js";

export const TT = [
  { id: "moi", name: "Chờ xác nhận", tone: "chinh", full: 0, next: "chuan_bi", act: "Xác nhận đơn" },
  { id: "chuan_bi", name: "Đang gói", tone: "chinh", full: 0.4, next: "giao", act: "Đã đưa cho bên giao" },
  { id: "giao", name: "Đang giao", tone: "chinh", full: 0.7, next: "xong", act: "Khách đã nhận" },
  { id: "xong", name: "Đã xong", tone: "tot", full: 1 },
  { id: "huy", name: "Đã hủy", tone: "mo", full: 0 },
];
const NGUON = [{ id: "web", name: "Website" }, { id: "zalo", name: "Zalo" }, { id: "facebook", name: "Facebook" }, { id: "tai_shop", name: "Tại shop" }];
const TRA = [{ id: "cod", name: "Trả khi nhận" }, { id: "ck", name: "Chuyển khoản" }, { id: "tien_mat", name: "Tiền mặt" }];
const ten = (ds, id) => ds.find((x) => x.id === id)?.name ?? id;
const tt = (id) => TT.find((x) => x.id === id);
const BAN = { chu: { name: "Chủ shop" }, nhan_vien: { name: "Nhân viên", hide: ["ma_giam", "noi_dung", "nhan_vien", "cai_dat", "nhat_ky"], deny: ["xoa", "tien", "tai"] } };
const isPhone = (v) => /^0\d{9}$/.test(String(v).replace(/[\s.-]/g, "").replace(/^\+84/, "0"));

/**
 * brand, store, door: như DOC-TRUOC.md. site: cách website này gọi và hiện hàng của nó
 *   { mon: "sản phẩm", coCo: true|false, xem: (sp) => đường dẫn ngoài web, noiDung: [phần ô cho mục Nội dung web], nhomTen }
 */
export function shop({ brand, store, door, site, reset, notice, alertsMore }) {
  const all = store.all;
  const cd = () => all("cai_dat")[0];
  const spCua = (id) => all("san_pham").find((s) => s.id === id);
  const donCua = (sdt) => all("don").filter((d) => d.sdt === sdt);
  const thuc = (ds) => ds.filter((d) => d.trang_thai !== "huy");
  const anhCua = (s) => s?.anh?.[0] ?? s?.mau?.[0]?.anh?.[0];
  const img = (src) => (src ? h("img", { src, alt: "", width: 44, height: 44, loading: "lazy" }) : h("img", { alt: "", width: 44, height: 44 }));
  const two = (a, b) => h("span", { class: "qt-two" }, h("b", {}, a), h("small", {}, b));
  const sapHet = () => all("san_pham").filter((s) => s.hien).flatMap((s) => bienThe(s).filter((b) => b.ton <= cd().canh_bao_ton).map((b) => ({ s, ...b })));

  /* ---------- Đơn hàng ---------- */

  const don = {
    name: "Đơn hàng",
    one_name: "đơn hàng",
    icon: "order",
    badge: () => all("don").filter((d) => d.trang_thai === "moi").length,
    badgeName: "đơn chờ xác nhận",
    title: (d) => d.id,
    note: (d) => `${d.ten}, ${money(tongDon(d))}`,
    under: (d) => `Đặt lúc ${timeText(d.tao_luc)}, qua ${ten(NGUON, d.nguon)}`,
    search: (d) => [d.id, d.ten, d.sdt, d.dia_chi, ...d.hang.map((i) => i.ten)].join(" "),
    searchText: "Mã đơn, tên, số điện thoại, món",
    sort: "tao_luc:giam",
    tabs: { field: "trang_thai", options: TT },
    filters: [
      { id: "nguon", name: "Mọi nguồn", options: NGUON, test: (d, v) => d.nguon === v },
      { id: "tien", name: "Mọi cách trả", options: [{ id: "chua", name: "Chưa thu tiền" }, { id: "roi", name: "Đã thu tiền" }, ...TRA], test: (d, v) => (v === "chua" ? !d.da_tra && d.trang_thai !== "huy" : v === "roi" ? d.da_tra : d.tra === v) },
      { id: "luc", name: "Mọi ngày", options: [{ id: 0, name: "Hôm nay" }, { id: 7, name: "7 ngày qua" }, { id: 30, name: "30 ngày qua" }], test: (d, v) => dayKey(d.tao_luc) >= addDays(dayKey(), -(v > 0 ? v - 1 : 0)) },
    ],
    columns: [
      { id: "tao_luc", name: "Đơn", sort: (d) => d.tao_luc, cell: (d) => two(d.id, ago(d.tao_luc)) },
      { id: "ten", name: "Khách", sort: (d) => d.ten, cell: (d) => two(d.ten, phoneText(d.sdt)) },
      { id: "hang", name: "Món", hide: "vua", cell: (d) => (d.hang.length > 1 ? `${d.hang[0].ten} và ${d.hang.length - 1} món khác` : d.hang[0]?.ten) },
      { id: "tong", name: "Tổng", num: true, sort: tongDon, cell: (d) => money(tongDon(d)) },
      { id: "tra", name: "Tiền", hide: "vua", cell: (d) => (d.trang_thai === "huy" ? "" : d.da_tra ? "Đã thu" : ten(TRA, d.tra)) },
      { id: "trang_thai", name: "Trạng thái", cell: (d) => status(tt(d.trang_thai)) },
    ],
    bulk: [
      { name: "Xác nhận", done: "Đã xác nhận", fits: (d) => d.trang_thai === "moi", change: { trang_thai: "chuan_bi" } },
      { name: "Đã đưa đi giao", done: "Đã chuyển sang đang giao", fits: (d) => d.trang_thai === "chuan_bi", change: { trang_thai: "giao" } },
      { name: "Khách đã nhận", done: "Đã xong", fits: (d) => d.trang_thai === "giao", change: { trang_thai: "xong" } },
    ],
    rowActions: (d, ui) => {
      const s = tt(d.trang_thai);
      return [s.next && { name: s.act, icon: "check", run: () => store.save("don", { trang_thai: s.next }, d).then(() => (toast(`${d.id}: ${tt(s.next).name.toLowerCase()}.`), ui.redraw()), (e) => toast(e.loi, { tone: "xau" })) }, { name: "Gọi khách", icon: "phone", href: `tel:${d.sdt}` }, { name: "In phiếu giao", icon: "print", run: () => inDon(d) }];
    },
    csv: [["Mã", (d) => d.id], ["Ngày", (d) => timeText(d.tao_luc)], ["Khách", (d) => d.ten], ["Số điện thoại", (d) => phoneText(d.sdt)], ["Địa chỉ", (d) => d.dia_chi], ["Món", (d) => d.hang.map((i) => `${i.sl} x ${i.ten}`).join(" | ")], ["Tổng", tongDon], ["Cách trả", (d) => ten(TRA, d.tra)], ["Đã thu", (d) => (d.da_tra ? "Có" : "Chưa")], ["Trạng thái", (d) => tt(d.trang_thai).name], ["Nguồn", (d) => ten(NGUON, d.nguon)]],
    blank: () => ({ nguon: "tai_shop", tra: "tien_mat", trang_thai: "moi", da_tra: false, hang: [], giam: null, phi_giao: 0, ghi_chu: "", loi_nhan: "", dia_chi: "" }),
    removeText: (ds) => `Hàng trong ${ds.length > 1 ? "các đơn này" : "đơn"} được cộng lại vào kho, và doanh thu giảm theo. Khách không mua nữa thì nên bấm Hủy đơn để còn dấu vết.`,
    formActions: (ctx) => h("button", { type: "button", class: "qt-btn", onclick: () => inDon(ctx.before) }, icon("print", 18), h("span", {}, "In phiếu giao")),
    lead(ctx) {
      const d = ctx.before;
      const at = TT.findIndex((x) => x.id === d.trang_thai);
      const s = TT[at];
      const luc = (id) => d.lich_su?.findLast((x) => x.tt === id)?.luc;
      const huy = d.trang_thai === "huy";
      return h(
        "section",
        { class: "qt-box qt-lead" },
        h("ol", { class: "qt-steps", "aria-label": "Đơn đang ở bước nào" }, TT.slice(0, 4).map((x, i) => h("li", { "data-done": !huy && i <= at, "aria-current": !huy && i === at && "step" }, x.name, h("small", {}, luc(x.id) ? timeText(luc(x.id)) : "")))),
        h(
          "div",
          { class: "qt-do" },
          s.next && h("button", { type: "button", class: "qt-btn qt-main", onclick: () => ctx.quick({ trang_thai: s.next }, `${d.id}: ${tt(s.next).name.toLowerCase()}.`) }, icon("check", 18), s.act),
          h("a", { class: "qt-btn", href: `tel:${d.sdt}` }, icon("phone", 18), "Gọi khách"),
          h("a", { class: "qt-btn", href: `https://zalo.me/${d.sdt}`, target: "_blank", rel: "noopener" }, icon("chat", 18), "Nhắn Zalo"),
          !d.da_tra && !huy && h("button", { type: "button", class: "qt-btn", onclick: () => ctx.quick({ da_tra: true }, "Đã ghi là thu đủ tiền.") }, icon("money", 18), "Đã thu tiền"),
          ["moi", "chuan_bi", "giao"].includes(d.trang_thai) && h("button", { type: "button", class: "qt-btn qt-danger", onclick: async () => (await ask({ title: `Hủy đơn ${d.id}?`, text: "Hàng được cộng lại vào kho. Đơn vẫn nằm trong danh sách, ghi là đã hủy.", ok: "Hủy đơn", cancel: "Giữ lại", danger: true })) && ctx.quick({ trang_thai: "huy" }, `Đã hủy đơn ${d.id}.`) }, "Hủy đơn"),
          huy && h("button", { type: "button", class: "qt-btn", onclick: () => ctx.quick({ trang_thai: "moi" }, "Đã mở lại đơn.") }, icon("undo", 18), "Mở lại đơn"),
        ),
      );
    },
    sections: [
      {
        title: "Món trong đơn",
        fields: [
          {
            id: "hang",
            name: "Món",
            type: "rows",
            required: true,
            missing: "Đơn cần ít nhất một món.",
            none: "Chưa có món nào.",
            addName: "Thêm món",
            add: () => {
              const s = all("san_pham").find((x) => x.hien);
              const b = bienThe(s).find((x) => x.ton > 0) ?? bienThe(s)[0];
              return { sp: s.id, mau: b.mau, co: b.co, ten: tenMon(s, b), gia: s.gia, sl: 1 };
            },
            columns: [
              { id: "chon", name: "Món", type: "choice", width: "46%", value: (r) => (spCua(r.sp) ? `${r.sp}|${r.mau}|${r.co}` : ""), options: (r) => [...(spCua(r.sp) ? [] : [{ id: "", name: `${r.ten} (đã xóa)` }]), ...all("san_pham").flatMap((s) => bienThe(s).map((b) => ({ id: `${s.id}|${b.mau}|${b.co}`, name: `${s.ten}, ${b.ten.toLowerCase()} (còn ${b.ton})` })))], then: chonMon },
              { id: "gia", name: "Giá", type: "money", width: "22%" },
              { id: "sl", name: "Số lượng", type: "number", width: "14%" },
              { id: "tt", name: "Thành tiền", type: "show", text: (r) => money((r.gia ?? 0) * (r.sl ?? 0)) },
            ],
            check: (ds) => (ds.some((i) => !(i.sl > 0)) ? "Số lượng ít nhất là 1." : ""),
          },
        ],
        render: (ctx) => tien(ctx),
      },
      {
        title: "Khách và chỗ giao",
        fields: [
          { id: "ten", name: "Tên khách", required: true, max: 80, half: true },
          { id: "sdt", name: "Số điện thoại", type: "tel", required: true, half: true, check: (v) => (v && !isPhone(v) ? "Số có 10 số, bắt đầu bằng 0." : "") },
          { id: "dia_chi", name: "Địa chỉ giao", max: 200, optional: true },
          { id: "loi_nhan", name: "Khách dặn", type: "long", rows: 2, max: 300, optional: true },
        ],
      },
    ],
    side: [
      { title: "Đơn này", fields: [{ id: "trang_thai", name: "Trạng thái", type: "pick", options: TT.map((x) => ({ ...x, mark: () => level(x.tone, x.full) })) }, { id: "nguon", name: "Khách đặt qua", type: "choice", options: NGUON }, { id: "tra", name: "Cách trả tiền", type: "choice", options: TRA }, { id: "da_tra", name: "Đã thu tiền", type: "toggle" }] },
      { title: "Ghi chú của shop", fields: [{ id: "ghi_chu", name: "Chỉ shop thấy", type: "long", rows: 3, max: 500 }] },
      {
        title: "Khách này",
        only: (d, ui, b) => !!b,
        render(ctx) {
          const ds = donCua(ctx.before.sdt);
          const k = all("khach").find((x) => x.sdt === ctx.before.sdt);
          return [h("dl", { class: "qt-facts" }, h("div", {}, h("dt", {}, "Số đơn"), h("dd", {}, num(ds.length))), h("div", {}, h("dt", {}, "Đã mua"), h("dd", {}, money(sum(thuc(ds), tongDon))))), k && h("p", { class: "qt-more-link" }, h("a", { href: `#/khach/${k.id}` }, "Mở hồ sơ khách"))];
        },
      },
    ],
    names: { trang_thai: "Trạng thái", hang: "Món", da_tra: "Đã thu tiền", giam: "Giảm giá", phi_giao: "Phí giao" },
    beforeSave: (d) => ({ ...d, sdt: String(d.sdt).replace(/[\s.-]/g, "").replace(/^\+84/, "0"), hang: d.hang.map(({ chon, ...i }) => i) }),
  };
  const tenMon = (s, b) => `${s.ten}, ${b.ten.toLowerCase()}`;
  function chonMon(r) {
    const [id, mau, co] = String(r.chon).split("|");
    const s = spCua(id);
    if (!s) return;
    Object.assign(r, { sp: id, mau, co, gia: s.gia, ten: tenMon(s, bienThe(s).find((b) => b.mau === mau && b.co === co)) });
  }
  /** Phần tính tiền dưới bảng món, tự tính lại khi đổi món, mã hoặc phí giao. */
  function tien(ctx) {
    const { d } = ctx;
    const ma = h("input", { id: "qt-ma", value: d.giam?.ma ?? "", autocapitalize: "characters", autocomplete: "off", disabled: ctx.locked });
    const sai = h("p", { class: "qt-wrong", role: "alert" });
    const dung = () => {
      if (!ma.value.trim()) return (sai.textContent = ""), ctx.set("giam", null);
      const kq = kiemMa(all("ma_giam"), ma.value, tongHang(d));
      sai.textContent = kq.loi ?? "";
      if (!kq.loi) ctx.set("giam", kq);
    };
    const tong = h("dl", { class: "qt-facts" });
    ctx.on(() => {
      const hang = tongHang(d);
      const dong = (a, b, c) => h("div", { class: c }, h("dt", {}, a), h("dd", {}, b));
      tong.replaceChildren(dong("Tiền hàng", money(hang)), d.giam ? dong(`Mã ${d.giam.ma}`, `−${money(d.giam.so)}`) : "", dong("Phí giao", money(d.phi_giao)), dong("Tổng", money(tongDon(d)), "qt-sum"));
    });
    return h(
      "div",
      { class: "qt-money" },
      h("div", { class: "qt-fields" }, h("div", { class: "qt-f", "data-half": true }, h("label", { htmlFor: "qt-ma" }, "Mã giảm giá"), h("div", { class: "qt-join" }, ma, h("button", { type: "button", class: "qt-bare", disabled: ctx.locked, onclick: dung }, "Áp dụng")), sai), field({ id: "phi_giao", name: "Phí giao", type: "money", half: true, help: `Mức chung: ${money(phiGiao(cd(), tongHang(d)))}` }, ctx)),
      tong,
    );
  }

  const inDon = (d) => {
    const s = cd();
    const to = h(
      "div",
      { class: "qt-paper" },
      h("h1", {}, `${s.ten_shop}, phiếu giao ${d.id}`),
      h("p", {}, `${phoneText(s.sdt)}, ${s.dia_chi}`),
      h("p", {}, h("b", {}, `Giao cho: ${d.ten}, ${phoneText(d.sdt)}`), h("br"), d.dia_chi),
      d.loi_nhan && h("p", {}, `Khách dặn: ${d.loi_nhan}`),
      h("table", {}, h("tr", {}, h("th", {}, "Món"), h("th", {}, "Số lượng"), h("th", {}, "Thành tiền")), d.hang.map((i) => h("tr", {}, h("td", {}, i.ten), h("td", {}, i.sl), h("td", {}, money(i.gia * i.sl)))), d.giam && h("tr", {}, h("td", {}, `Mã ${d.giam.ma}`), h("td"), h("td", {}, `−${money(d.giam.so)}`)), h("tr", {}, h("td", {}, "Phí giao"), h("td"), h("td", {}, money(d.phi_giao)))),
      h("p", {}, h("b", {}, d.da_tra ? `Đã trả đủ ${money(tongDon(d))}` : `Thu khi giao: ${money(tongDon(d))}`)),
      h("p", {}, `In lúc ${timeText(new Date())}`),
    );
    document.body.append(to);
    addEventListener("afterprint", () => to.remove(), { once: true });
    print();
  };

  /* ---------- Sản phẩm ---------- */

  const san_pham = {
    name: "Sản phẩm",
    one_name: "sản phẩm",
    icon: "box",
    title: (s) => s.ten,
    note: (s) => `${money(s.gia)}, còn ${tongTon(s)}`,
    under: (s) => `${s.loai}, còn ${tongTon(s)}`,
    search: (s) => [s.ten, s.loai, s.id, all("nhom").find((n) => n.id === s.nhom)?.ten].join(" "),
    searchText: "Tên, loại, nhóm",
    sort: "thu_tu:tang",
    tabs: { field: "nhom", name: "nhóm", get options() { return all("nhom").map((n) => ({ id: n.id, name: n.ten })); } },
    filters: [{ id: "ban", name: "Mọi tình trạng", options: [{ id: "hien", name: "Đang bán" }, { id: "an", name: "Đang ẩn" }, { id: "het", name: "Hết hàng" }, { id: "sap", name: "Sắp hết" }], test: (s, v) => (v === "hien" ? s.hien : v === "an" ? !s.hien : v === "het" ? !tongTon(s) : bienThe(s).some((b) => b.ton <= cd().canh_bao_ton)) }],
    dim: (s) => !s.hien,
    columns: [
      { id: "ten", name: "Sản phẩm", sort: (s) => s.ten, cell: (s) => [img(anhCua(s)), two(s.ten, s.loai)] },
      { id: "nhom", name: "Nhóm", hide: "vua", sort: (s) => s.nhom, cell: (s) => all("nhom").find((n) => n.id === s.nhom)?.ten ?? "" },
      { id: "gia", name: "Giá", num: true, sort: (s) => s.gia, cell: (s) => money(s.gia) },
      { id: "ton", name: "Còn", num: true, sort: tongTon, cell: (s) => num(tongTon(s)) },
      { id: "ban", name: "Bán 30 ngày", num: true, hide: "vua", sort: (s) => daBan(s.id, 30), cell: (s) => num(daBan(s.id, 30)) },
      { id: "hien", name: "Ngoài web", cell: (s) => (!s.hien ? status({ tone: "mo", full: 0, name: "Đang ẩn" }) : tongTon(s) ? status({ tone: "tot", full: 1, name: "Đang bán" }) : status({ tone: "xau", full: 0, name: "Hết hàng" })) },
    ],
    bulk: [
      { name: "Hiện ngoài web", done: "Đã hiện", change: { hien: true } },
      { name: "Ẩn đi", done: "Đã ẩn", change: { hien: false } },
    ],
    csv: [["Mã", (s) => s.id], ["Tên", (s) => s.ten], ["Loại", (s) => s.loai], ["Giá", (s) => s.gia], ["Còn", tongTon], ["Bán 30 ngày", (s) => daBan(s.id, 30)], ["Hiện", (s) => (s.hien ? "Có" : "Không")]],
    view: (s) => s.hien && site.xem?.(s),
    blank: () => ({ hien: true, noi_bat: false, gia_cu: null, anh: [], mau: [], co: [], ton: {}, thong_so: [], nhom: all("nhom")[0]?.id, thu_tu: all("san_pham").length + 1 }),
    copy: (s) => ({ ...s, id: undefined, duong_dan: "", ten: `${s.ten} (bản sao)`, hien: false, tao_luc: undefined, sua_luc: undefined }),
    removeText: (ds) => {
      const n = ds.filter((s) => all("don").some((d) => d.hang.some((i) => i.sp === s.id))).length;
      return `${ds.length > 1 ? "Các sản phẩm này" : "Sản phẩm"} biến mất khỏi cửa hàng.${n ? " Đơn cũ vẫn giữ tên và giá. Chỉ muốn ngừng bán thì ẩn đi là đủ." : ""}`;
    },
    sections: [
      {
        title: "Giới thiệu",
        fields: [
          { id: "ten", name: "Tên", required: true, max: 60, half: true },
          { id: "loai", name: "Dòng chữ nhỏ dưới tên", required: true, max: 60, half: true, placeholder: site.loaiMau },
          { id: "duong_dan", name: "Đường dẫn", type: "slug", from: "ten", prefix: site.duong, required: true, show: (d) => !d.id, help: "Tự đặt theo tên. Thêm rồi thì không đổi, để link đã gửi khách vẫn mở được.", check: (v, d) => (!d.id && spCua(v) ? "Đã có sản phẩm dùng đường dẫn này." : "") },
          { id: "mo_ta", name: "Mô tả", type: "long", rows: 4, max: 600 },
          { id: "anh", name: "Ảnh", type: "images", help: "Ảnh đầu tiên là ảnh chính. Kéo để đổi chỗ." },
        ],
      },
      {
        title: site.coCo ? "Màu, cỡ và số còn" : "Màu và số còn",
        note: "Số còn tự trừ khi có đơn, tự cộng lại khi đơn bị hủy.",
        fields: [
          { id: "mau", name: "Màu", type: "rows", required: true, missing: "Cần ít nhất một màu.", none: "Chưa có màu nào.", addName: "Thêm màu", add: (d) => ({ id: `m${Date.now().toString(36)}`, ten: "", hex: "#888888", anh: [], moi: true, _: d.mau.length }), columns: [{ id: "ten", name: "Tên màu", placeholder: "Nâu bò" }, { id: "hex", name: "Ô màu", type: "color", width: "20%" }, { id: "anh", name: "Ảnh", type: "image", width: "15%" }], check: (v) => (v.some((m) => !m.ten?.trim()) ? "Mỗi màu cần có tên." : "") },
          site.coCo && { id: "co", name: "Cỡ", type: "tags", placeholder: "38, 39, 40", help: "Cách nhau bằng dấu phẩy. Bỏ trống nếu món này chỉ có một cỡ." },
        ].filter(Boolean),
        render: khoHang,
      },
      { title: "Thông số", fields: [{ id: "thong_so", name: "Các dòng hiện dưới mô tả", type: "rows", none: "Chưa có dòng nào.", addName: "Thêm dòng", add: () => ({ ten: "", noi_dung: "" }), columns: [{ id: "ten", name: "Tên", width: "34%", placeholder: "Chất liệu" }, { id: "noi_dung", name: "Nội dung", placeholder: "Da bò" }] }] },
    ],
    side: [
      { title: "Ngoài cửa hàng", fields: [{ id: "hien", name: "Đang bán", type: "toggle" }, { id: "noi_bat", name: "Đưa lên trang chủ", type: "toggle" }, { id: "nhom", name: site.nhomTen ?? "Nhóm", type: "choice", options: () => all("nhom").map((n) => ({ id: n.id, name: n.ten })) }, { id: "thu_tu", name: "Đứng thứ", type: "number", min: 1 }] },
      { title: "Giá", fields: [{ id: "gia", name: "Giá bán", type: "money", required: true, min: 1000, most: 1e8 }, { id: "gia_cu", name: "Giá trước khi giảm", type: "money", optional: true, help: "Có số này thì ngoài web hiện giá cũ gạch ngang.", check: (v, d) => (v && v <= d.gia ? "Phải cao hơn giá bán." : "") }] },
      {
        title: "30 ngày qua",
        only: (d, ui, b) => !!b,
        render: (ctx) => h("dl", { class: "qt-facts" }, h("div", {}, h("dt", {}, "Đã bán"), h("dd", {}, num(daBan(ctx.before.id, 30)))), ctx.ui.can("tien") && h("div", {}, h("dt", {}, "Thu về"), h("dd", {}, money(sum(donTrong(30), (d) => sum(d.hang.filter((i) => i.sp === ctx.before.id), (i) => i.gia * i.sl)))))),
      },
    ],
    names: { ton: "Số còn", anh: "Ảnh", thong_so: "Thông số", mau: "Màu" },
    beforeSave: (d) => {
      const o = new Set(bienThe({ ...d, co: (d.co ?? []).filter((x) => x.trim()) }).map((b) => (b.co ? `${b.mau}/${b.co}` : b.mau)));
      return { ...d, co: (d.co ?? []).map((x) => x.trim()).filter(Boolean), mau: d.mau.map(({ moi, _, ...m }) => m), ton: Object.fromEntries([...o].map((k) => [k, d.ton[k] ?? 0])), thong_so: d.thong_so.filter((t) => t.ten.trim() && t.noi_dung.trim()) };
    },
  };
  /** Bảng số còn: hàng là màu, cột là cỡ. */
  function khoHang(ctx) {
    const { d } = ctx;
    const box = h("div", { class: "qt-stock" });
    let last = "";
    ctx.on(() => {
      const co = site.coCo ? (d.co ?? []).filter((x) => x.trim()) : [];
      const key = JSON.stringify([d.mau.map((m) => [m.id, m.ten]), co]);
      if (key === last) return;
      last = key;
      if (!d.mau.length) return box.replaceChildren();
      const cols = co.length ? co : [""];
      const o = (m, c) => {
        const k = c ? `${m.id}/${c}` : m.id;
        const i = h("input", { inputmode: "numeric", class: "qt-num", value: d.ton[k] ?? 0, disabled: ctx.locked, "aria-label": `Số còn, ${m.ten || "màu chưa đặt tên"}${c ? `, cỡ ${c}` : ""}`, onfocus: () => i.select(), oninput: () => ((i.value = i.value.replace(/\D/g, "").slice(0, 5)), (d.ton = { ...d.ton, [k]: +i.value || 0 }), ctx.touch()) });
        return h("td", {}, i);
      };
      box.replaceChildren(h("p", { class: "qt-label" }, "Số còn"), h("div", { class: "qt-scroll", tabindex: co.length > 4 ? "0" : null, role: co.length > 4 ? "group" : null, "aria-label": co.length > 4 ? "Bảng số còn" : null }, h("table", {}, co.length > 0 && h("tr", {}, h("td"), co.map((c) => h("th", { scope: "col" }, c))), d.mau.map((m) => h("tr", {}, h("th", { scope: "row" }, m.ten || "Chưa đặt tên"), cols.map((c) => o(m, c)))))));
    });
    return box;
  }

  const nhom = {
    name: site.nhomTen ?? "Nhóm sản phẩm",
    one_name: "nhóm",
    icon: "folder",
    title: (n) => n.ten,
    search: (n) => n.ten,
    sort: "thu_tu:tang",
    dim: (n) => !n.hien,
    columns: [
      { id: "ten", name: "Nhóm", sort: (n) => n.ten, cell: (n) => two(n.ten, n.mo_ta || `/${n.id}`) },
      { id: "so", name: "Sản phẩm", num: true, sort: (n) => all("san_pham").filter((s) => s.nhom === n.id).length, cell: (n) => num(all("san_pham").filter((s) => s.nhom === n.id).length) },
      { id: "thu_tu", name: "Thứ tự", num: true, hide: "vua", sort: (n) => n.thu_tu, cell: (n) => n.thu_tu },
      { id: "hien", name: "Ngoài web", cell: (n) => status(n.hien ? { tone: "tot", full: 1, name: "Đang hiện" } : { tone: "mo", full: 0, name: "Đang ẩn" }) },
    ],
    blank: () => ({ hien: true, thu_tu: all("nhom").length + 1, mo_ta: "" }),
    sections: [{ fields: [{ id: "ten", name: "Tên nhóm", required: true, max: 40 }, { id: "duong_dan", name: "Đường dẫn", type: "slug", from: "ten", required: true, show: (d) => !d.id, check: (v, d) => (!d.id && all("nhom").some((n) => n.id === v) ? "Đã có nhóm này." : "") }, { id: "mo_ta", name: "Mô tả ngắn", type: "long", rows: 2, max: 160 }] }],
    side: [{ title: "Ngoài cửa hàng", fields: [{ id: "hien", name: "Hiện nhóm này", type: "toggle" }, { id: "thu_tu", name: "Đứng thứ", type: "number", min: 1 }] }],
  };

  /* ---------- Khách, mã giảm giá, ảnh ---------- */

  const khach = {
    name: "Khách hàng",
    one_name: "khách",
    icon: "people",
    title: (k) => k.ten,
    note: (k) => phoneText(k.sdt),
    under: (k) => phoneText(k.sdt),
    search: (k) => [k.ten, k.sdt, k.dia_chi, k.ghi_chu].join(" "),
    searchText: "Tên, số điện thoại, địa chỉ",
    sort: "cuoi:giam",
    filters: [{ id: "loai", name: "Mọi khách", options: [{ id: "lai", name: "Mua từ 2 đơn" }, { id: "mot", name: "Mua một đơn" }, { id: "lau", name: "60 ngày chưa mua lại" }], test: (k, v) => { const ds = thuc(donCua(k.sdt)); return v === "lai" ? ds.length > 1 : v === "mot" ? ds.length === 1 : ds.length > 0 && ds.every((d) => dayKey(d.tao_luc) < addDays(dayKey(), -60)); } }],
    columns: [
      { id: "ten", name: "Khách", sort: (k) => k.ten.split(" ").at(-1), cell: (k) => two(k.ten, phoneText(k.sdt)) },
      { id: "dia_chi", name: "Địa chỉ", hide: "vua", cell: (k) => k.dia_chi },
      { id: "don", name: "Số đơn", num: true, sort: (k) => thuc(donCua(k.sdt)).length, cell: (k) => num(thuc(donCua(k.sdt)).length) },
      { id: "mua", name: "Đã mua", num: true, can: "tien", sort: (k) => sum(thuc(donCua(k.sdt)), tongDon), cell: (k) => money(sum(thuc(donCua(k.sdt)), tongDon)) },
      { id: "cuoi", name: "Lần cuối", sort: (k) => donCua(k.sdt).reduce((a, d) => (d.tao_luc > a ? d.tao_luc : a), ""), cell: (k) => { const ds = donCua(k.sdt); return ds.length ? ago(ds.reduce((a, d) => (d.tao_luc > a ? d.tao_luc : a), "")) : "Chưa mua"; } },
    ],
    csv: [["Tên", (k) => k.ten], ["Số điện thoại", (k) => phoneText(k.sdt)], ["Địa chỉ", (k) => k.dia_chi], ["Số đơn", (k) => thuc(donCua(k.sdt)).length], ["Đã mua", (k) => sum(thuc(donCua(k.sdt)), tongDon)]],
    csvNote: "File có số điện thoại của khách, dùng xong nhớ xóa.",
    blank: () => ({ dia_chi: "", ghi_chu: "" }),
    removeText: () => "Hồ sơ khách mất, đơn cũ vẫn giữ nguyên.",
    sections: [
      { title: "Liên hệ", fields: [{ id: "ten", name: "Tên", required: true, max: 80, half: true }, { id: "sdt", name: "Số điện thoại", type: "tel", required: true, half: true, check: (v, d) => (!isPhone(v) ? "Số có 10 số, bắt đầu bằng 0." : all("khach").some((k) => k.id !== d.id && k.sdt === v) ? "Số này đã có trong danh sách." : "") }, { id: "dia_chi", name: "Địa chỉ", max: 200, optional: true }] },
      { title: "Các đơn đã đặt", only: (d, ui, b) => !!b, render: (ctx) => bangDon(donCua(ctx.before.sdt), "Khách này chưa đặt đơn nào.") },
    ],
    side: [
      { title: "Đã mua", only: (d, ui, b) => !!b, render(ctx) { const ds = thuc(donCua(ctx.before.sdt)); const t = sum(ds, tongDon); return h("dl", { class: "qt-facts" }, h("div", {}, h("dt", {}, "Số đơn"), h("dd", {}, num(ds.length))), ctx.ui.can("tien") && [h("div", {}, h("dt", {}, "Tổng tiền"), h("dd", {}, money(t))), h("div", {}, h("dt", {}, "Trung bình"), h("dd", {}, money(ds.length ? Math.round(t / ds.length) : 0)))]); } },
      { title: "Ghi chú", fields: [{ id: "ghi_chu", name: "Chỉ shop thấy", type: "long", rows: 4, max: 500 }] },
    ],
  };
  const bangDon = (ds, none) =>
    ds.length
      ? h("ol", { class: "qt-todo" }, [...ds].sort((a, b) => b.tao_luc.localeCompare(a.tao_luc)).map((d) => h("li", {}, h("a", { href: `#/don/${d.id}` }, two(d.id, `${ago(d.tao_luc)}, ${d.hang.length > 1 ? `${d.hang.length} món` : d.hang[0].ten}`), h("span", { class: "qt-todo-end" }, h("b", {}, money(tongDon(d))), status(tt(d.trang_thai)))))))
      : h("p", { class: "qt-quiet" }, none);

  const maTT = (m) => {
    const nay = dayKey();
    if (!m.bat) return { tone: "mo", full: 0, name: "Đang tắt" };
    if (m.het_han && nay > m.het_han) return { tone: "mo", full: 1, name: "Hết hạn" };
    if (m.gioi_han && m.da_dung >= m.gioi_han) return { tone: "mo", full: 1, name: "Hết lượt" };
    if (m.bat_dau && nay < m.bat_dau) return { tone: "cho", full: 0, name: "Chưa tới ngày" };
    return { tone: "tot", full: 1, name: "Đang chạy" };
  };
  const giamText = (m) => (m.kieu === "phan_tram" ? `Giảm ${m.gia_tri}%` : `Giảm ${money(m.gia_tri)}`);
  const ma_giam = {
    name: "Mã giảm giá",
    one_name: "mã giảm giá",
    icon: "tag",
    title: (m) => m.id,
    note: giamText,
    under: giamText,
    search: (m) => m.id,
    dim: (m) => maTT(m).tone === "mo",
    columns: [
      { id: "id", name: "Mã", sort: (m) => m.id, cell: (m) => two(m.id, giamText(m)) },
      { id: "toi_thieu", name: "Đơn từ", num: true, hide: "vua", sort: (m) => m.toi_thieu, cell: (m) => (m.toi_thieu ? money(m.toi_thieu) : "Mọi đơn") },
      { id: "da_dung", name: "Đã dùng", num: true, sort: (m) => m.da_dung, cell: (m) => (m.gioi_han ? `${m.da_dung} / ${m.gioi_han}` : num(m.da_dung)) },
      { id: "het_han", name: "Hết hạn", sort: (m) => m.het_han || "9", cell: (m) => (m.het_han ? dayText(m.het_han) : "Không hạn") },
      { id: "bat", name: "Tình trạng", cell: (m) => status(maTT(m)) },
    ],
    bulk: [{ name: "Tắt", done: "Đã tắt", change: { bat: false } }, { name: "Bật", done: "Đã bật", change: { bat: true } }],
    blank: () => ({ kieu: "phan_tram", gia_tri: 10, toi_thieu: 0, bat_dau: dayKey(), het_han: addDays(dayKey(), 30), gioi_han: 0, da_dung: 0, bat: true }),
    sections: [
      {
        title: "Mã giảm bao nhiêu",
        fields: [
          { id: "ma", name: "Mã khách gõ", required: true, max: 20, show: (d) => !d.id, help: "Chữ không dấu và số, viết hoa. Ví dụ CHAO10.", check: (v, d) => (d.id ? "" : !/^[A-Z0-9]{3,20}$/.test(v) ? "Từ 3 tới 20 chữ hoa không dấu hoặc số." : all("ma_giam").some((m) => m.id === v) ? "Đã có mã này." : "") },
          { id: "kieu", name: "Kiểu giảm", type: "pick", options: [{ id: "phan_tram", name: "Theo phần trăm" }, { id: "tien", name: "Trừ thẳng số tiền" }] },
          { id: "gia_tri", name: "Giảm", type: "money", suffix: " ", required: true, min: 1, half: true, check: (v, d) => (d.kieu === "phan_tram" && v > 90 ? "Tối đa 90%." : d.kieu === "tien" && v < 1000 ? "Ít nhất 1.000đ." : "") },
          { id: "toi_thieu", name: "Cho đơn từ", type: "money", half: true },
          { id: "thu", name: "Thử với đơn 1.000.000đ", type: "show", text: (d) => h("p", {}, d.gia_tri && (d.toi_thieu ?? 0) <= 1e6 ? `Khách được giảm ${money(maSo({ ...d }, 1e6))}, còn trả ${money(1e6 - maSo({ ...d }, 1e6))}.` : "Đơn này chưa đủ mức để dùng mã.") },
        ],
      },
    ],
    side: [{ title: "Khi nào dùng được", fields: [{ id: "bat", name: "Đang bật", type: "toggle" }, { id: "bat_dau", name: "Từ ngày", type: "date" }, { id: "het_han", name: "Tới hết ngày", type: "date", check: (v, d) => (v && d.bat_dau && v < d.bat_dau ? "Phải sau ngày bắt đầu." : "") }, { id: "gioi_han", name: "Số lượt", type: "number", help: "0 là không giới hạn." }] }],
  };

  const dungAnh = (a) => all("san_pham").filter((s) => s.anh.includes(a.duong_dan) || s.mau.some((m) => m.anh?.includes(a.duong_dan)));
  const anh = {
    name: "Kho ảnh",
    one_name: "ảnh",
    icon: "image",
    add: false,
    title: (a) => a.mo_ta || a.ten,
    search: (a) => `${a.ten} ${a.mo_ta}`,
    top: (ui) => ui.can("them", "anh") && uploader(ui),
    grid: (a) => h("a", { href: `#/anh/${a.id}` }, h("img", { src: a.duong_dan, alt: "", loading: "lazy" }), h("span", {}, a.ten), h("small", {}, dungAnh(a).length ? `Dùng ở ${dungAnh(a).map((s) => s.ten).join(", ")}` : "Chưa dùng")),
    under: (a) => `${a.rong} × ${a.cao}${a.nang ? `, ${num(Math.round(a.nang / 1024))} KB` : ""}`,
    removeText: (ds) => (ds.some((a) => dungAnh(a).length) ? "Ảnh này đang dùng cho sản phẩm. Xóa thì chỗ đó trống ảnh." : "Ảnh mất khỏi kho."),
    sections: [{ render: (ctx) => h("img", { class: "qt-full", src: ctx.d.duong_dan, alt: "" }) }],
    side: [{ title: "Chữ đi kèm", fields: [{ id: "ten", name: "Tên ảnh", required: true, max: 120 }, { id: "mo_ta", name: "Tả ảnh bằng lời", type: "long", rows: 3, max: 200, help: "Cho người dùng máy đọc màn hình và cho Google." }] }],
  };

  /* ---------- Nội dung, nhân viên, cài đặt ---------- */

  const noi_dung = { name: "Nội dung web", one_name: "nội dung web", one: true, icon: "page", title: () => "Nội dung web", sections: [{ title: "Dải chữ đầu trang", fields: [{ id: "thong_bao_bat", name: "Hiện dải chữ", type: "toggle" }, { id: "thong_bao", name: "Chữ", max: 120, show: (d) => d.thong_bao_bat }] }, ...(site.noiDung ?? [])] };
  const nhan_vien = {
    name: "Nhân viên",
    one_name: "nhân viên",
    icon: "person",
    title: (n) => n.ten,
    note: (n) => BAN[n.vai_tro].name,
    search: (n) => `${n.ten} ${n.tai_khoan}`,
    dim: (n) => !n.bat,
    about: "Nhân viên xem và xử lý đơn, sửa sản phẩm. Doanh thu, mã giảm giá, cài đặt và nút xóa chỉ chủ shop thấy.",
    columns: [
      { id: "ten", name: "Tên", sort: (n) => n.ten, cell: (n) => two(n.ten, n.tai_khoan) },
      { id: "vai_tro", name: "Vai trò", cell: (n) => BAN[n.vai_tro].name },
      { id: "vao", name: "Vào lần cuối", cell: (n) => { const v = all("nhat_ky").find((x) => x.viec === "vao" && x.doi_tuong === n.id); return v ? ago(v.luc) : "Chưa vào"; } },
      { id: "bat", name: "Tài khoản", cell: (n) => status(n.bat ? { tone: "tot", full: 1, name: "Đang mở" } : { tone: "mo", full: 0, name: "Đang khóa" }) },
    ],
    blank: () => ({ vai_tro: "nhan_vien", bat: true }),
    sections: [
      { fields: [{ id: "ten", name: "Tên", required: true, max: 60, half: true }, { id: "tai_khoan", name: "Tên đăng nhập", required: true, max: 30, half: true, check: (v) => (/^[a-z0-9.-]{3,30}$/.test(v) ? "" : "Chữ thường không dấu, số, dấu chấm hoặc gạch nối, từ 3 ký tự.") }, { id: "mat_khau_moi", name: "Mật khẩu mới", type: "password", help: "Ít nhất 8 ký tự. Đang sửa người cũ thì bỏ trống là giữ mật khẩu cũ.", check: (v, d) => ((v ?? "").length >= 8 || (!v && d.id) ? "" : "Ít nhất 8 ký tự.") }] },
    ],
    side: [{ title: "Quyền", fields: [{ id: "vai_tro", name: "Vai trò", type: "pick", options: Object.entries(BAN).map(([id, r]) => ({ id, name: r.name })) }, { id: "bat", name: "Cho đăng nhập", type: "toggle" }] }],
  };
  const cai_dat = {
    name: "Cài đặt",
    one_name: "cài đặt",
    one: true,
    icon: "gear",
    title: () => "Cài đặt",
    sections: [
      { title: "Cửa hàng", fields: [{ id: "ten_shop", name: "Tên cửa hàng", required: true, max: 60, half: true }, { id: "sdt", name: "Số điện thoại", type: "tel", required: true, half: true }, { id: "zalo", name: "Link Zalo", type: "url", half: true }, { id: "dia_chi", name: "Địa chỉ", max: 200, half: true }] },
      { title: "Giao hàng", fields: [{ id: "phi_giao", name: "Phí giao", type: "money", half: true }, { id: "mien_phi_tu", name: "Miễn phí cho đơn từ", type: "money", half: true, help: "0 là luôn tính phí." }] },
      { title: "Chuyển khoản", note: "Khách chọn chuyển khoản thì thấy các dòng này.", fields: [{ id: "ck_ngan_hang", name: "Ngân hàng", max: 60, third: true }, { id: "ck_so", name: "Số tài khoản", max: 30, third: true }, { id: "ck_ten", name: "Tên chủ tài khoản", max: 60, third: true }] },
      { title: "Báo sắp hết hàng", fields: [{ id: "canh_bao_ton", name: "Báo khi còn từ", type: "number", suffix: "trở xuống", min: 0, most: 100, half: true }] },
    ],
  };

  /* ---------- Tổng quan ---------- */

  const donTrong = (ngay, lui = 0) => {
    const den = addDays(dayKey(), -lui * ngay);
    const tu = addDays(den, -ngay + 1);
    return thuc(all("don")).filter((d) => dayKey(d.tao_luc) >= tu && dayKey(d.tao_luc) <= den);
  };
  const daBan = (id, ngay) => sum(donTrong(ngay), (d) => sum(d.hang.filter((i) => i.sp === id), (i) => i.sl));
  const viec = (ui) => {
    const n = (id) => all("don").filter((d) => d.trang_thai === id).length;
    const het = sapHet();
    const ck = all("don").filter((d) => d.tra === "ck" && !d.da_tra && d.trang_thai !== "huy").length;
    const ma = ui.can("xem", "ma_giam") ? all("ma_giam").filter((m) => maTT(m).name === "Đang chạy" && m.het_han && m.het_han <= addDays(dayKey(), 5)) : [];
    return [
      n("moi") && { text: `${n("moi")} đơn chờ xác nhận`, sub: "Gọi khách rồi bấm Xác nhận đơn", icon: "order", tone: "xau", path: "don?tab=moi" },
      n("chuan_bi") && { text: `${n("chuan_bi")} đơn cần gói`, sub: "Gói xong thì đưa cho bên giao", icon: "box", tone: "cho", path: "don?tab=chuan_bi" },
      ck && { text: `${ck} đơn chuyển khoản chưa thấy tiền`, sub: "Xem ngân hàng rồi bấm Đã thu tiền", icon: "money", tone: "cho", path: "don?tien=chua" },
      het.length && { text: `${het.length} màu${site.coCo ? ", cỡ" : ""} sắp hết`, sub: het.slice(0, 2).map((x) => `${x.s.ten} ${x.ten.toLowerCase()} còn ${x.ton}`).join("; "), icon: "warn", tone: "cho", path: "san_pham?ban=sap" },
      ...ma.map((m) => ({ text: `Mã ${m.id} sắp hết hạn`, sub: m.het_han <= addDays(dayKey(), 1) ? `Hết hạn ${dueText(m.het_han)}` : `${dueText(m.het_han).replace("còn", "Còn")} là hết hạn`, icon: "tag", path: `ma_giam/${m.id}` })),
      ...(alertsMore?.(ui) ?? []),
    ].filter(Boolean);
  };
  let ky = 30;
  const home = (ui) => {
    const tienDuoc = ui.can("tien");
    const box = h("div", { class: "qt-grid" });
    const block = (title, more, body, span) => h("section", { class: `qt-box${span ? ` qt-span-${span}` : ""}` }, h("div", { class: "qt-box-head" }, h("h2", {}, title), more && h("a", { class: "qt-link", href: `#/${more[1]}` }, more[0])), body);
    const delta = (a, b, fmt = num) => {
      if (!b) return h("dd", { class: "qt-delta" }, a ? "Kỳ trước chưa có" : "Chưa có");
      const p = Math.round(((a - b) / b) * 100);
      return h("dd", { class: "qt-delta" }, h("b", { "data-tone": p > 0 ? "tot" : p < 0 ? "xau" : "mo" }, p > 0 ? `Tăng ${p}%` : p < 0 ? `Giảm ${-p}%` : "Bằng"), ` so với ${fmt(b)} kỳ trước`);
    };
    const stat = (name, value, d, values, href) => h("div", {}, h("dt", {}, name), h("dd", {}, href ? h("a", { href }, value) : value), values && h("dd", { "aria-hidden": "true" }, spark(values)), d);
    const draw = () => {
      const nay = donTrong(ky);
      const truoc = donTrong(ky, 1);
      const theoNgay = (ds, lui, f) => {
        const m = new Map();
        for (const d of ds) m.set(dayKey(d.tao_luc), (m.get(dayKey(d.tao_luc)) ?? 0) + f(d));
        return Array.from({ length: ky }, (_, i) => m.get(addDays(dayKey(), -lui * ky - ky + 1 + i)) ?? 0);
      };
      const [t1, t0] = [sum(nay, tongDon), sum(truoc, tongDon)];
      const tb = (t, ds) => (ds.length ? Math.round(t / ds.length / 1000) * 1000 : 0);
      const lai = (ds) => {
        const s = new Set(ds.map((d) => d.sdt));
        return s.size ? Math.round(([...s].filter((x) => thuc(donCua(x)).length > 1).length / s.size) * 100) : 0;
      };
      const [dt1, dt0] = [theoNgay(nay, 0, tongDon), theoNgay(truoc, 1, tongDon)];
      const gom = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n).reduce((x, y) => x + y, 0));
      // 90 ngày mà vẽ từng ngày thì rối, nên gộp theo tuần
      const theoTuan = (a, b) => {
        const buoc = ky > 45 ? 7 : 1;
        const thua = ky % buoc;
        const [x, y] = [gom(a.slice(thua), buoc), b && gom(b.slice(thua), buoc)];
        return x.map((v, i) => {
          const k = addDays(dayKey(), -ky + 1 + thua + i * buoc);
          return { label: dayShort(k), full: buoc > 1 ? `Tuần từ ${dayText(k)}` : dayText(k), now: v, before: y?.[i] };
        });
      };
      const nho = Math.max(1, Math.ceil(ky / 12));
      const ban = all("san_pham").map((s) => ({ s, n: sum(nay, (d) => sum(d.hang.filter((i) => i.sp === s.id), (i) => i.sl)) })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
      const viecs = viec(ui);
      box.replaceChildren(
        h(
          "dl",
          { class: "qt-stats qt-span-3" },
          tienDuoc && stat("Doanh thu", money(t1), delta(t1, t0, money), gom(dt1, nho)),
          stat("Đơn hàng", num(nay.length), delta(nay.length, truoc.length, (n) => `${num(n)} đơn`), gom(theoNgay(nay, 0, () => 1), nho)),
          tienDuoc && stat("Trung bình một đơn", money(tb(t1, nay)), delta(tb(t1, nay), tb(t0, truoc), money)),
          stat("Khách mua lại", `${lai(nay)}%`, h("dd", { class: "qt-delta" }, `${num(new Set(nay.map((d) => d.sdt)).size)} khách đặt trong kỳ`)),
          !tienDuoc && stat("Đang chờ xử lý", num(all("don").filter((d) => ["moi", "chuan_bi"].includes(d.trang_thai)).length), h("dd", { class: "qt-delta" }, "Chờ xác nhận và chờ gói")),
        ),
        tienDuoc
          ? block(ky > 45 ? "Doanh thu theo tuần" : "Doanh thu theo ngày", null, line({ name: "Kỳ này", beforeName: "Kỳ trước", fmt: money, axis: short, height: 290, points: theoTuan(dt1, dt0) }), 2)
          : block(ky > 45 ? "Đơn theo tuần" : "Đơn theo ngày", null, line({ name: "Số đơn", height: 290, points: theoTuan(theoNgay(nay, 0, () => 1)) }), 2),
        block("Cần làm", null, viecs.length ? h("ul", { class: "qt-todo" }, viecs.map((v) => h("li", {}, h("a", { href: `#/${v.path}`, "data-tone": v.tone }, icon(v.icon), two(v.text, v.sub), icon("right", 16))))) : h("p", { class: "qt-quiet" }, "Hết việc rồi. Có đơn mới thì hiện ở đây.")),
        block("Đơn mới nhất", ["Xem mọi đơn", "don"], bangDon([...all("don")].sort((a, b) => b.tao_luc.localeCompare(a.tao_luc)).slice(0, 6), "Chưa có đơn nào."), 2),
        block("Bán chạy", ["Mọi sản phẩm", "san_pham"], bars(ban.map(({ s, n }) => ({ name: s.ten, value: n, img: anhCua(s), href: `#/san_pham/${s.id}`, note: `Còn ${tongTon(s)}` })), { fmt: (n) => `${n} ${site.donVi ?? "chiếc"}`, empty: "Chưa bán được món nào trong kỳ này." })),
        block("Đơn đang ở đâu", null, split(TT.map((x) => ({ ...x, value: all("don").filter((d) => d.trang_thai === x.id && dayKey(d.tao_luc) >= addDays(dayKey(), -ky + 1)).length, href: `#/don?tab=${x.id}` })), level)),
        block("Khách đặt từ đâu", null, bars(NGUON.map((x) => ({ name: x.name, value: nay.filter((d) => d.nguon === x.id).length, href: `#/don?nguon=${x.id}` })).sort((a, b) => b.value - a.value), { fmt: (n) => `${n} đơn` })),
        ui.can("xem", "nhat_ky") ? block("Vừa có gì", ["Xem nhật ký", "nhat_ky"], h("ol", { class: "qt-log" }, all("nhat_ky").slice(0, 4).map((n) => logLine(ui, n)))) : "",
      );
      since.textContent = `Từ ${dayText(addDays(dayKey(), -ky + 1))} tới hôm nay`;
      for (const b of seg.children) b.setAttribute("aria-pressed", +b.value === ky);
    };
    const since = h("p", { class: "qt-quiet" });
    const seg = h("div", { class: "qt-seg", role: "group", "aria-label": "Xem trong bao lâu" }, [7, 30, 90].map((n) => h("button", { type: "button", value: n, onclick: () => ((ky = n), draw()) }, `${n} ngày`)));
    draw();
    const gio = new Date().getHours();
    return [h("div", { class: "qt-head" }, h("div", {}, h("h1", { tabindex: "-1" }, `Chào buổi ${gio < 11 ? "sáng" : gio < 14 ? "trưa" : gio < 18 ? "chiều" : "tối"}, ${ui.me.ten.split(" ").at(-1)}`), since), seg), box];
  };

  return {
    brand,
    store,
    door: { user: true, title: "Đăng nhập", ...door },
    roles: BAN,
    notice,
    reset,
    findText: "Mã đơn, tên khách, số điện thoại, sản phẩm",
    imageEdge: 1000,
    home,
    alerts: viec,
    quick: [{ name: "Đơn hàng", res: "don", icon: "order" }, { name: "Sản phẩm", res: "san_pham", icon: "box" }, { name: "Khách", res: "khach", icon: "people" }, { name: "Mã giảm giá", res: "ma_giam", icon: "tag" }],
    menu: [{ items: ["home"] }, { name: "Bán hàng", items: ["don", "khach", "ma_giam"] }, { name: "Cửa hàng", items: ["san_pham", "nhom", "anh", "noi_dung"] }, { name: "Quản lý", items: ["nhan_vien", "nhat_ky", "cai_dat"] }],
    res: { don, san_pham, nhom, khach, ma_giam, anh, noi_dung, nhan_vien, cai_dat },
    pages: { nhat_ky: logPage },
  };
}
