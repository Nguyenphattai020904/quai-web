// Phần chung của mọi trang: số trong giỏ, giá đã sửa, màu hết hàng.
import { count, isOut, priceOf, read, watch } from "../kho.mjs";
import { money } from "../tui.mjs";

let last = null;

watch(() => {
  const d = read();
  const n = count(d);
  for (const el of document.querySelectorAll("[data-count]")) {
    el.textContent = n;
    if (last !== null && n > last) {
      const link = el.closest("a");
      link.classList.remove("swing");
      void link.offsetWidth; // chạy lại hiệu ứng khi thêm liên tiếp
      link.classList.add("swing");
    }
  }
  last = n;
  for (const el of document.querySelectorAll("[data-price]")) el.textContent = money(priceOf(el.dataset.price, d));
  for (const el of document.querySelectorAll("[data-out]")) {
    const [id, c] = el.dataset.out.split("/");
    el.hidden = !isOut(id, c, d);
  }
});
