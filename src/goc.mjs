// Dữ liệu gốc của cửa hàng, theo dạng ghi ở D:/TAI/quan-tri/SHOP.md.
// HTML dựng sẵn vẽ từ đây. Kho trong trình duyệt cũng bắt đầu từ đây, nên lần mở đầu tiên hai bên khớp nhau.
import { ANH, duongAnh } from "./anh.mjs";
import { BAGS, KINDS } from "./tui.mjs";

const TA_ANH = {
  "so-hai-mau": "Hai chiếc túi Sở màu xanh rêu và hồng đất đứng cạnh nhau",
  "pho-hai-mau": "Túi Phố màu nâu xếp trên túi Phố màu đen",
  "cho-ba-mau": "Ba chiếc túi Chợ màu xám, nâu bò và be",
};

const san_pham = BAGS.map((b, i) => ({
  id: b.id,
  ten: b.name,
  loai: b.type,
  nhom: b.kind,
  gia: b.price,
  gia_cu: b.was ?? null,
  mo_ta: b.text,
  anh: [duongAnh(b.photo ?? b.colors[0].photos[0])],
  mau: b.colors.map((c) => ({ id: c.id, ten: c.name, hex: c.hex, anh: c.photos.map(duongAnh) })),
  co: [],
  ton: Object.fromEntries(b.colors.map((c) => [c.id, c.left])),
  hien: true,
  noi_bat: true,
  thu_tu: i + 1,
  thong_so: [
    { ten: "Đựng vừa", noi_dung: b.fits },
    { ten: "Quai và dây", noi_dung: b.strap },
    { ten: "Kích thước", noi_dung: `Rộng ${b.size[0]} cm, cao ${b.size[1]} cm, dày ${b.size[2]} cm, quai cao ${b.handle} cm` },
  ],
}));

const anh = Object.keys(ANH).map((ten, i) => {
  const b = BAGS.find((x) => ten.startsWith(`${x.id}-`));
  const c = b.colors.find((x) => ten.startsWith(`${b.id}-${x.id}-`));
  const so = ten.match(/\d$/)?.[0];
  const mau = c ? c.name.toLowerCase() : `${ten.match(/-(hai|ba)-/)[1]} màu`;
  return { id: i + 1, ten: `${b.name} ${mau}${so ? `, ảnh ${so}` : ""}`, mo_ta: TA_ANH[ten] ?? `Túi ${b.name} màu ${mau}, ảnh ${so}`, duong_dan: duongAnh(ten), rong: 640, cao: 800, nang: ANH[ten][1] };
});

// Thứ tự nơi đến trong câu hỏi ở trang chủ, và ảnh hiện ra khi chỉ vào từng nơi.
const NOI = [["pho", "pho-den-2"], ["cho", "cho-nau-1"], ["so", "so-xanh-3"], ["ga", "ga-nau-1"], ["truong", "truong-be-1"], ["quan", "quan-than-1"], ["tiec", "tiec-do-1"], ["hen", "hen-be-1"]];

export const GOC = {
  san_pham,
  anh,
  nhom: Object.entries(KINDS).map(([id, ten], i) => ({ id, ten, mo_ta: ["Cầm tay hoặc khoác khuỷu tay", "Dây dài, hai tay rảnh", "Quai dài khoác vai"][i], hien: true, thu_tu: i + 1 })),
  noi_dung: [
    {
      id: 1,
      thong_bao_bat: true,
      thong_bao: "Nhập mã CHAO10 trong giỏ hàng để giảm 10%.",
      cau_hoi: "Hôm nay bạn",
      noi: NOI.map(([sp, ten]) => ({ chu: BAGS.find((b) => b.id === sp).go, sp, anh: [duongAnh(ten)], dau: sp === "quan" })), // mở đầu bằng ảnh bàn tay cầm quai túi
      loi_dan: "Tám chiếc túi, mỗi chiếc đặt tên theo nơi nó đi cùng bạn.",
      chu_nut: "Xem đủ các màu",
      hua_ten: "Mua trước, hối hận sau vẫn kịp",
      hua: [
        { ten: "2 đến 4 ngày", noi_dung: "túi tới tay bạn, ở tỉnh nào cũng vậy." },
        { ten: "Mở ra xem", noi_dung: "rồi mới trả tiền cho người giao." },
        { ten: "7 ngày", noi_dung: "để đổi màu, đổi kiểu, hoặc trả lại." },
      ],
    },
  ],
  cai_dat: [
    {
      id: 1,
      dau_don: "Q",
      ten_shop: "Quai",
      sdt: "0900000001",
      zalo: "https://zalo.me/0900000001",
      dia_chi: "12 Đường Mẫu, Phường An Hội, Bến Tre",
      phi_giao: 30000,
      mien_phi_tu: 1000000,
      ck_ngan_hang: "Ngân hàng Mẫu",
      ck_so: "000 000 0000",
      ck_ten: "Cửa hàng Quai",
      canh_bao_ton: 2,
    },
  ],
};
