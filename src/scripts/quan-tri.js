// Trang quản trị của Quai: phần riêng của cửa hàng này, còn lại là bộ dùng chung.
import { store } from "../kho.mjs";
import { h } from "../quan-tri/chung.js";
import { start } from "../quan-tri/khung.js";
import { shop } from "../quan-tri/shop.js";
import { duongTui } from "../ve.mjs";

const tui = () => store.all("san_pham").map((s) => ({ id: s.id, name: s.hien ? s.ten : `${s.ten} (đang ẩn)` }));

/** Những chữ và ảnh ở trang chủ mà chủ shop tự đổi được. */
const noiDung = [
  {
    title: "Câu hỏi mở đầu trang chủ",
    note: "Mỗi nơi là một cụm chữ bấm được, dẫn tới một chiếc túi. Túi đang ẩn thì nơi đó cũng ẩn theo.",
    fields: [
      { id: "cau_hoi", name: "Mở đầu câu", required: true, max: 40 },
      {
        id: "noi",
        name: "Các nơi",
        type: "rows",
        required: true,
        missing: "Cần ít nhất một nơi.",
        addName: "Thêm một nơi",
        most: 10,
        add: () => ({ chu: "", sp: store.all("san_pham").find((s) => s.hien)?.id, anh: [], dau: false }),
        columns: [
          { id: "chu", name: "Chữ", placeholder: "đi phố" },
          { id: "sp", name: "Dẫn tới túi", type: "choice", options: tui },
          { id: "anh", name: "Ảnh", type: "image", width: "13%" },
          { id: "dau", name: "Hiện đầu", type: "check", width: "13%" },
        ],
        check: (ds) => (ds.some((n) => !n.chu?.trim()) ? "Mỗi nơi cần có chữ." : ""),
      },
    ],
  },
  {
    title: "Dưới dãy túi",
    fields: [
      { id: "loi_dan", name: "Lời dẫn", type: "long", rows: 2, max: 160, required: true },
      { id: "chu_nut", name: "Chữ trên nút xem hết", max: 40, required: true, half: true },
    ],
  },
  {
    title: "Lời hứa với khách",
    fields: [
      { id: "hua_ten", name: "Tiêu đề", max: 60, required: true },
      { id: "hua", name: "Các lời hứa", type: "rows", most: 3, addName: "Thêm lời hứa", none: "Chưa có lời hứa nào.", add: () => ({ ten: "", noi_dung: "" }), columns: [{ id: "ten", name: "Chữ to", width: "34%", placeholder: "7 ngày" }, { id: "noi_dung", name: "Nói thêm", placeholder: "để đổi màu, đổi kiểu" }], check: (ds) => (ds?.some((x) => !x.ten.trim()) ? "Mỗi lời hứa cần có chữ to." : "") },
    ],
  },
];

start(
  document.getElementById("quan-tri"),
  shop({
    brand: { name: "Quai", site: "/", siteName: "Xem cửa hàng", mark: () => h("span", { class: "quai-chu" }, "Quai ") }, // dấu cách để máy đọc màn hình không dính vào chữ đứng sau
    store,
    reset: store.reset,
    notice: h("span", { role: "complementary", "aria-label": "Về bản mẫu này" }, "Bản mẫu để bạn thử tay: thêm, sửa, xóa thoải mái. Dữ liệu chỉ nằm trong trình duyệt này."),
    door: {
      title: "Đăng nhập",
      text: "Trang quản trị của cửa hàng túi Quai.",
      art: () => h("div", { class: "quai-vom" }, h("img", { src: "/anh/quan-than-1.webp", srcset: "/anh/quan-than-1.webp 640w, /anh/quan-than-1-900.webp 900w", sizes: "(min-width: 60rem) 34vw, 100vw", alt: "", width: 640, height: 800 })),
      accounts: [
        { name: "Chủ shop", note: "Làm được mọi thứ", tai_khoan: "chu", mat_khau: "chu-quai" },
        { name: "Nhân viên", note: "Lo đơn và hàng, không thấy doanh thu", tai_khoan: "nhanvien", mat_khau: "nhan-vien" },
      ],
    },
    site: { mon: "túi", coCo: false, duong: "/tui/", xem: duongTui, loaiMau: "Túi đeo chéo", noiDung },
  }),
);
