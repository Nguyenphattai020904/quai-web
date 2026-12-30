# Quai, cửa hàng túi xách

**Xem demo: https://quai.nguyenphattai.id.vn**

[![Quai, cửa hàng túi xách](public/chia-se.jpg)](https://quai.nguyenphattai.id.vn)

Website bán hàng mẫu: xem túi, bỏ giỏ, đặt thử, có trang quản trị đăng nhập được.

- **Công nghệ:** Astro, CSS thuần, JavaScript, Cloudflare Workers
- **Người làm:** Nguyễn Phát Tài, https://nguyenphattai.id.vn
- **Bản mẫu:** thương hiệu, giá và thông tin cửa hàng là giả định, không bán hàng thật
- **Bản quyền:** mã để xem và tham khảo. Muốn dùng lại thì hỏi tôi trước. Phông, ảnh, mẫu 3D của người khác theo giấy phép riêng của họ

Lệnh nào có đường dẫn `D:/TAI/...` thì dùng công cụ trên máy của tôi, không nằm trong kho này. Chạy và build web thì không cần tới.

---

Website bán hàng mẫu, kèm trang quản trị có đăng nhập. Không bán hàng thật. Mọi thứ người xem thêm, sửa hay đặt chỉ nằm trong trình duyệt của họ.

## Chạy

```
npm install
npm run dev        # xem lúc đang sửa
npm run build      # ra thư mục dist/
```

`npm run dev` và `astro preview` không gửi header trong `public/_headers`. Muốn thử đúng CSP thì phải phục vụ `dist/` kèm file đó.

## Đăng nhập thử ở `/quan-tri/`

| Vai trò | Tài khoản | Mật khẩu |
| --- | --- | --- |
| Chủ shop | `chu` | `chu-quai` |
| Nhân viên | `nhanvien` | `nhan-vien` |

Hai tài khoản này in sẵn trên trang đăng nhập cho người xem thử, không mở được gì khác.

## Dữ liệu đi thế nào

1. `src/tui.mjs` là danh sách túi gốc. `src/goc.mjs` xếp lại thành các bảng: sản phẩm, nhóm, ảnh, nội dung, cài đặt.
2. `src/ve.mjs` vẽ từng vùng của trang ra HTML. Lúc build, `Vung.astro` gọi nó với dữ liệu gốc.
3. `src/kho.mjs` là kho trong trình duyệt, cả cửa hàng và trang quản trị cùng đọc. Lúc mở trang, `src/scripts/chung.js` gọi lại đúng `ve.mjs` với dữ liệu trong kho và chỉ thay phần khác bản gốc.

Đổi dữ liệu gốc trong `tui.mjs` hay `goc.mjs` thì tăng `version` trong `kho.mjs`, nếu không máy nào từng đăng nhập hoặc đặt thử vẫn thấy dữ liệu cũ.

Túi người xem tự thêm không có trang dựng sẵn, xem ở `/tui/xem/?ma=<mã>`.

Các ô trong `localStorage`: `quai-kho` (kho), `quai-gio` (giỏ hàng), `quai-da-sua` (kho khác bản gốc, để trang chờ vẽ lại rồi mới hiện, khỏi nháy giá cũ).

## Trang quản trị

`src/quan-tri/` là bản chép của bộ dùng chung ở `D:\TAI\quan-tri`. Không sửa ở đây, lần chép sau sẽ ghi đè. Phần riêng của Quai:

- `src/scripts/quan-tri.js`: tên, tài khoản thử, các ô nội dung trang chủ
- `src/quan-tri-quai.css`: màu, chữ, trang đăng nhập

Kiểm trang quản trị trên bản đã build:

```
node D:\TAI\quan-tri\kiem-shop.mjs http://localhost:4322/quan-tri/ <thư mục để hình>
```

## Ảnh

Ảnh của Muneeb Malhotra trên Pexels, nằm trong `src/anh/`. Địa chỉ `/anh/<tên>.webp` phải giữ nguyên vì kho trong trình duyệt nhớ địa chỉ này.
