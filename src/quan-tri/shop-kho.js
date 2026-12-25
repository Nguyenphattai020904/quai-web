// Luật bán hàng, cửa hàng và trang quản trị cùng dùng: tính tiền, còn hàng, mã giảm giá, đặt đơn.
import { dayKey, sum } from "./chung.js";

export const tongHang = (don) => sum(don.hang ?? [], (i) => i.gia * i.sl);
export const tongDon = (don) => Math.max(0, tongHang(don) - (don.giam?.so ?? 0) + (don.phi_giao ?? 0));

const o = (mau, co) => (co ? `${mau}/${co}` : mau);
export const tonCua = (sp, mau, co) => sp?.ton?.[o(mau, co)] ?? 0;
export const tongTon = (sp) => sum(Object.values(sp.ton ?? {}), (n) => n);
export const conHang = (sp) => tongTon(sp) > 0;
/** Mọi biến thể của một sản phẩm: { mau, co, ten, ton }. */
export const bienThe = (sp) => (sp.mau ?? []).flatMap((m) => (sp.co?.length ? sp.co : [""]).map((co) => ({ mau: m.id, co, ten: co ? `${m.ten}, cỡ ${co}` : m.ten, ton: tonCua(sp, m.id, co) })));

export const maSo = (m, tien) => (m.kieu === "phan_tram" ? Math.round((tien * m.gia_tri) / 100 / 1000) * 1000 : Math.min(tien, m.gia_tri));
/** Mã còn dùng được không. Trả { ma, so } hoặc { loi }. */
export function kiemMa(ds, ma, tien) {
  const m = ds.find((x) => x.id === String(ma ?? "").trim().toUpperCase());
  const nay = dayKey();
  if (!m || !m.bat) return { loi: "Không có mã này." };
  if (m.bat_dau && nay < m.bat_dau) return { loi: "Mã này chưa tới ngày dùng." };
  if (m.het_han && nay > m.het_han) return { loi: "Mã này đã hết hạn." };
  if (m.gioi_han && m.da_dung >= m.gioi_han) return { loi: "Mã này đã hết lượt." };
  if (tien < m.toi_thieu) return { loi: `Mã này dùng cho đơn từ ${m.toi_thieu.toLocaleString("vi-VN")}đ.` };
  return { ma: m.id, so: maSo(m, tien) };
}
export const phiGiao = (cd, tien) => (cd.mien_phi_tu && tien >= cd.mien_phi_tu ? 0 : (cd.phi_giao ?? 0));

/* ---------- Giữ hàng ---------- */

const giu = (don) => (don && don.trang_thai !== "huy" ? don.hang : []);
/** Trừ kho theo đơn mới, trả kho theo đơn cũ. Thiếu hàng thì ném { loi }. */
function chuyenKho(moi, cu, res) {
  const doi = new Map();
  for (const [ds, dau] of [[giu(cu), 1], [giu(moi), -1]])
    for (const i of ds) {
      const k = `${i.sp}|${o(i.mau, i.co)}`;
      doi.set(k, (doi.get(k) ?? 0) + dau * i.sl);
    }
  for (const [k, n] of doi) {
    if (!n) continue;
    const [id, bt] = k.split("|");
    const sp = res.san_pham.find((s) => s.id === id);
    if (!sp) continue; // sản phẩm đã xóa thì đơn cũ vẫn giữ nguyên chữ
    const con = (sp.ton[bt] ?? 0) + n;
    if (n < 0 && con < 0) {
      const mon = `${sp.ten} ${bienThe(sp).find((b) => o(b.mau, b.co) === bt)?.ten.toLowerCase() ?? ""}`.trim();
      throw { loi: sp.ton[bt] > 0 ? `${mon} chỉ còn ${sp.ton[bt]}, không đủ cho đơn này.` : `${mon} vừa hết hàng.` };
    }
    sp.ton[bt] = con;
  }
}
/** Mã giảm giá tính một lượt cho mỗi đơn còn sống: hủy, xóa hoặc gỡ mã thì trả lại lượt. */
function chuyenLuot(moi, cu, res) {
  const ma = (don) => (don && don.trang_thai !== "huy" ? don.giam?.ma : undefined);
  if (ma(moi) === ma(cu)) return;
  for (const [id, n] of [[ma(cu), -1], [ma(moi), 1]]) {
    const m = id && res.ma_giam?.find((x) => x.id === id);
    if (m) m.da_dung = Math.max(0, (m.da_dung ?? 0) + n);
  }
}
const nhoKhach = (don, res) => {
  if (!don.sdt || res.khach.some((k) => k.sdt === don.sdt)) return;
  const nay = new Date().toISOString();
  res.khach.unshift({ id: `K${Date.now()}`, ten: don.ten, sdt: don.sdt, dia_chi: don.dia_chi, ghi_chu: "", tao_luc: nay, sua_luc: nay });
};

export const hooks = {
  don: {
    save(moi, cu, res) {
      if (!moi.hang?.length) throw { o: { hang: "Đơn cần ít nhất một món." } };
      chuyenKho(moi, cu, res);
      chuyenLuot(moi, cu, res);
      nhoKhach(moi, res);
      moi.lich_su ??= [];
      if (moi.trang_thai !== cu?.trang_thai) moi.lich_su = [...moi.lich_su, { luc: new Date().toISOString(), tt: moi.trang_thai }];
      if (moi.trang_thai === "xong") moi.da_tra = true;
    },
    remove(don, res) {
      const huy = { ...don, trang_thai: "huy" };
      chuyenKho(huy, don, res);
      chuyenLuot(huy, don, res);
    },
  },
  nhom: {
    remove(n, res) {
      const co = res.san_pham.filter((s) => s.nhom === n.id).length;
      if (co) throw { loi: `Nhóm ${n.ten} đang có ${co} sản phẩm. Chuyển chúng sang nhóm khác rồi xóa.` };
    },
  },
  nhan_vien: {
    save(moi, cu, res) {
      if (res.nhan_vien.some((n) => n.id !== moi.id && n.tai_khoan === moi.tai_khoan)) throw { o: { tai_khoan: "Tên đăng nhập này đã có người dùng." } };
      const chu = res.nhan_vien.filter((n) => n.id !== cu?.id && n.vai_tro === "chu" && n.bat).length + (moi.vai_tro === "chu" && moi.bat ? 1 : 0);
      if (!chu) throw { loi: "Phải còn ít nhất một chủ shop đang mở, không thì không ai vào sửa được." };
    },
    remove(n, res) {
      if (n.vai_tro === "chu" && !res.nhan_vien.some((x) => x.id !== n.id && x.vai_tro === "chu" && x.bat)) throw { loi: "Không xóa được chủ shop cuối cùng." };
    },
  },
};
const donMoi = (_, res) => `${res.cai_dat[0].dau_don ?? "D"}${Math.max(1000, ...res.don.map((d) => +String(d.id).replace(/\D/g, "") || 0)) + 1}`;
export const newId = {
  don: donMoi,
  san_pham: (s) => s.duong_dan || s.id,
  nhom: (n) => n.duong_dan || n.id,
  ma_giam: (m) => m.ma,
  khach: () => `K${Date.now()}`,
};
export const nameOf = { don: (d) => d.id, ma_giam: (m) => m.id, noi_dung: () => "", cai_dat: () => "" };

/** Khách bấm đặt ngoài web. Trả đơn vừa tạo, hoặc ném { loi }. */
export function datDon(store, { ten, sdt, dia_chi, loi_nhan = "", tra = "cod", hang, ma = "" }) {
  return store.change((res, log) => {
    const cd = res.cai_dat[0];
    const nay = new Date().toISOString();
    const mon = hang.map((i) => {
      const sp = res.san_pham.find((s) => s.id === i.sp);
      if (!sp?.hien) throw { loi: `${sp?.ten ?? "Có món"} vừa ngừng bán. Bạn bỏ món đó khỏi giỏ rồi đặt lại.` };
      return { sp: i.sp, mau: i.mau, co: i.co ?? "", ten: [sp.ten, sp.mau.find((m) => m.id === i.mau)?.ten.toLowerCase(), i.co && `cỡ ${i.co}`].filter(Boolean).join(", "), gia: sp.gia, sl: i.sl };
    });
    const tien = tongHang({ hang: mon });
    let giam = null;
    if (ma) {
      const kq = kiemMa(res.ma_giam, ma, tien);
      if (kq.loi) throw kq;
      giam = kq;
    }
    const don = { id: donMoi(null, res), ten, sdt, dia_chi, loi_nhan, nguon: "web", tra, da_tra: false, trang_thai: "moi", hang: mon, giam, phi_giao: phiGiao(cd, tien), ghi_chu: "", lich_su: [{ luc: nay, tt: "moi" }], tao_luc: nay, sua_luc: nay };
    chuyenKho(don, null, res);
    chuyenLuot(don, null, res);
    nhoKhach(don, res);
    res.don.unshift(don);
    log("them", "don", don);
    return don;
  });
}
