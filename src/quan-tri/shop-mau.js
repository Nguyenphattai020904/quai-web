// Đơn và khách mẫu để trang quản trị có gì mà xem. Tên ghép ngẫu nhiên, số dạng 0900 000 xxx nên không trúng ai.
// Cùng một hạt giống thì luôn ra cùng bộ đơn, chỉ ngày là tính lùi từ hôm nay.
import { bienThe, kiemMa, phiGiao, tongHang } from "./shop-kho.js";

const HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Võ", "Đặng", "Bùi", "Huỳnh", "Đỗ", "Phan"];
const TEN = ["Hạnh", "Thảo", "Linh", "Mai", "Quân", "Tuấn", "Phúc", "Trâm", "Yến", "Khoa", "Ngân", "Duy", "Thư", "Hải", "Vy", "Long", "Nhi", "Sơn", "Trinh", "Bảo"];
const CHO = ["Phường An Hội, Bến Tre", "Quận 3, TP. Hồ Chí Minh", "Bình Thạnh, TP. Hồ Chí Minh", "Ninh Kiều, Cần Thơ", "Hải Châu, Đà Nẵng", "Cầu Giấy, Hà Nội", "Mỹ Tho, Tiền Giang", "Biên Hòa, Đồng Nai", "Vĩnh Long, Vĩnh Long", "Nha Trang, Khánh Hòa"];
const DAN = ["", "", "", "", "Giao giờ hành chính giúp mình", "Gọi trước khi giao", "Gói làm quà giúp mình", "Giao sau 18 giờ"];

export function donMau({ san_pham, ma_giam = [], cai_dat, ngay = 150, soDon = 170, soKhach = 150, hat = 7, chu = "Tài" }) {
  let s = hat;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const lay = (ds) => ds[Math.floor(rnd() * ds.length)];
  const nay = Date.now();
  const khach = Array.from({ length: soKhach }, (_, i) => ({ id: `K${100 + i}`, ten: `${HO[(i * 7 + 3) % HO.length]} ${TEN[(i * 11 + 5) % TEN.length]}`, sdt: `0900000${String(100 + i)}`, dia_chi: lay(CHO), ghi_chu: i % 17 === 4 ? "Hay hỏi kỹ, nhắn Zalo dễ gặp hơn gọi" : "" }));
  const nang = san_pham.map((_, i) => 1 / (i + 1.6)); // đôi đầu bán chạy hơn đôi cuối
  const sp = () => {
    let r = rnd() * nang.reduce((a, b) => a + b, 0);
    return san_pham.find((_, i) => (r -= nang[i]) <= 0) ?? san_pham[0];
  };
  const luc = [];
  while (luc.length < soDon) {
    const lui = Math.floor(rnd() ** 1.25 * ngay * 1e3) / 1e3; // gần đây nhiều đơn hơn
    const t = new Date(nay - lui * 864e5);
    const cuoiTuan = [0, 6].includes(t.getDay());
    if (!cuoiTuan && rnd() < 0.25) continue;
    t.setHours(8 + Math.floor(rnd() * 14), Math.floor(rnd() * 60), Math.floor(rnd() * 60), 0);
    if (t < nay) luc.push(t);
  }
  luc.sort((a, b) => a - b);
  const don = luc.map((t, i) => {
    const k = khach[Math.floor(rnd() ** 1.7 * soKhach)];
    const hang = [];
    const n = rnd() < 0.76 ? 1 : 2;
    while (hang.length < n) {
      const p = sp();
      const b = lay(bienThe(p));
      if (hang.some((x) => x.sp === p.id)) continue;
      hang.push({ sp: p.id, mau: b.mau, co: b.co, ten: `${p.ten}, ${b.ten.toLowerCase()}`, gia: p.gia, sl: rnd() < 0.93 ? 1 : 2 });
    }
    const tien = tongHang({ hang });
    const ma = ma_giam[0] && rnd() < 0.16 ? kiemMa([{ ...ma_giam[0], bat: true, bat_dau: "", het_han: "", gioi_han: 0 }], ma_giam[0].id, tien) : null;
    const tuoi = (nay - t) / 864e5;
    const r = rnd();
    const tt = tuoi < 0.6 ? "moi" : tuoi < 1.6 ? (r < 0.3 ? "moi" : "chuan_bi") : tuoi < 4 ? (r < 0.25 ? "chuan_bi" : r < 0.9 ? "giao" : "huy") : r < 0.93 ? "xong" : "huy";
    const buoc = ["moi", "chuan_bi", "giao", "xong"];
    const qua = tt === "huy" ? ["moi", "huy"] : buoc.slice(0, buoc.indexOf(tt) + 1);
    const at = (h) => new Date(Math.min(nay, +t + h * 36e5)).toISOString();
    const r2 = rnd();
    const nguon = r2 < 0.52 ? "web" : r2 < 0.74 ? "facebook" : r2 < 0.92 ? "zalo" : "tai_shop";
    const tra = nguon === "tai_shop" ? "tien_mat" : rnd() < 0.62 ? "cod" : "ck";
    const lich_su = qua.map((x, j) => ({ luc: at([0, 5, 26, 70][j]), tt: x }));
    return { id: `${cai_dat.dau_don ?? "D"}${1001 + i}`, ten: k.ten, sdt: k.sdt, dia_chi: nguon === "tai_shop" ? "" : k.dia_chi, loi_nhan: lay(DAN), nguon, tra, da_tra: tt === "xong" || nguon === "tai_shop" || (tra === "ck" && tt !== "huy" && rnd() < 0.8), trang_thai: nguon === "tai_shop" && tt !== "huy" ? "xong" : tt, hang, giam: ma?.ma ? ma : null, phi_giao: nguon === "tai_shop" ? 0 : phiGiao(cai_dat, tien), ghi_chu: "", lich_su, tao_luc: t.toISOString(), sua_luc: lich_su.at(-1).luc };
  });
  const dau = new Map();
  for (const d of don) dau.has(d.sdt) || dau.set(d.sdt, d.tao_luc);
  const co = khach.filter((k) => dau.has(k.sdt)).map((k) => ({ ...k, tao_luc: dau.get(k.sdt), sua_luc: dau.get(k.sdt) }));
  const nhat_ky = don.slice(-14).flatMap((d) => d.lich_su.map((l, j) => ({ luc: l.luc, ai: !j && d.nguon === "web" ? "Khách ngoài web" : chu, viec: j ? "sua" : "them", bang: "don", doi_tuong: d.id, ten: d.id, ghi: j ? "trang_thai" : "" }))).sort((a, b) => b.luc.localeCompare(a.luc)).map((n, i) => ({ id: i + 1, ...n }));
  return { don: don.reverse(), khach: co, nhat_ky };
}
