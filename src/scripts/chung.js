// Phần chung của mọi trang: vẽ lại vùng nào khác dữ liệu gốc, và số trong giỏ.
import { dem, ngheGio } from "../gio.mjs";
import { GOC } from "../goc.mjs";
import { banNgoai, store } from "../kho.mjs";
import { VUNG } from "../ve.mjs";

const nut = (chuoi) => document.createRange().createContextualFragment(chuoi).firstElementChild;

/** Thay các thẻ con của el từ danh sách chuỗi cu sang moi. Thẻ nào chuỗi không đổi thì giữ nguyên. */
export function thay(el, cu, moi) {
  if (cu.length === moi.length && cu.every((s, i) => s === moi[i])) return false;
  const san = new Map();
  cu.forEach((s, i) => san.set(s, [...(san.get(s) ?? []), el.children[i]]));
  el.replaceChildren(...moi.map((s) => san.get(s)?.shift() ?? nut(s)));
  return true;
}

const maTrenDuong = new URLSearchParams(location.search).get("ma") ?? "";
const vung = [...document.querySelectorAll("[data-vung]")].map((el) => {
  const ve = (k, ma) => VUNG[el.dataset.vung](k, ma).map(String);
  return { el, moi: (k) => ve(k, el.dataset.ma ?? maTrenDuong), dang: ve(GOC, el.dataset.ma ?? "") };
});
const veLai = () => {
  const k = banNgoai();
  let doi = false;
  for (const v of vung) {
    const moi = v.moi(k);
    doi = thay(v.el, v.dang, moi) || doi;
    v.dang = moi;
  }
  if (doi) dispatchEvent(new Event("quai-ve"));
};
veLai();
store.watch(veLai);
document.documentElement.removeAttribute("data-cho");
document.querySelector("main[data-wait]")?.removeAttribute("data-wait");

let truoc = null;
const demLai = () => {
  const n = dem();
  for (const el of document.querySelectorAll("[data-count]")) {
    el.textContent = n;
    if (truoc !== null && n > truoc) {
      const link = el.closest("a");
      link.classList.remove("swing");
      void link.offsetWidth; // chạy lại hiệu ứng khi thêm liên tiếp
      link.classList.add("swing");
    }
  }
  truoc = n;
};
demLai();
ngheGio(demLai);
