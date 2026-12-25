// Kho nằm trong trình duyệt người xem, dùng cho website mẫu: không có máy chủ, không gửi gì đi đâu.
// Cửa hàng và trang quản lý cùng đọc kho này, nên sửa bên này thì bên kia đổi theo.
import { clone, same } from "./chung.js";

const HOUR = 36e5;

/**
 * key: tên ô nhớ. version: đổi số khi đổi dạng dữ liệu, dữ liệu cũ được thay bằng dữ liệu mẫu mới.
 * seed(): dữ liệu mẫu ban đầu, dạng { bảng: [bản ghi] }, mỗi bản ghi có id.
 * hooks: { bảng: { save(moi, cu, data), remove(cu, data) } } chạy trước khi cất; ném { o } hoặc { loi } để từ chối.
 * newId: { bảng: (ban_ghi, data) => id }, không có thì đánh số.
 */
export function khoMay({ key, version = 1, seed, hooks = {}, newId = {}, nameOf = {} }) {
  let memory = null; // dùng khi trình duyệt chặn localStorage
  const listeners = new Set();
  const tell = () => listeners.forEach((run) => run());

  const fresh = () => ({ v: version, res: { nhat_ky: [], ...seed() }, next: 5000 });
  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return (memory = put(fresh()));
      const d = JSON.parse(raw);
      if (d?.v === version && d.res) return (memory = d);
      return (memory = put(fresh()));
    } catch {
      return (memory ??= fresh());
    }
  };
  const put = (d) => {
    try {
      localStorage.setItem(key, JSON.stringify(d));
    } catch (e) {
      if (e?.name === "QuotaExceededError") throw { loi: "Trình duyệt hết chỗ chứa. Bạn xóa bớt ảnh đã tải lên rồi lưu lại." };
    }
    return d;
  };
  let data = read();
  const write = (d) => {
    data = memory = put(d);
    tell();
  };
  addEventListener("storage", (e) => (e.key === key || e.key === null) && ((data = read()), tell()));
  addEventListener("pageshow", (e) => e.persisted && ((data = read()), tell()));

  /* ---------- Đăng nhập thử ---------- */

  const seat = `${key}:phien`;
  const box = () => [sessionStorage, localStorage];
  const session = () => {
    for (const b of box())
      try {
        const s = JSON.parse(b.getItem(seat));
        if (s?.until > Date.now()) return s;
      } catch {}
    return null;
  };
  const digest = async (text, salt) => {
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(text.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 60000 }, k, 256);
    return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
  };
  const lock = async (password) => {
    const salt = crypto.randomUUID();
    return `${salt}:${await digest(password, salt)}`;
  };
  const fits = async (password, saved) => {
    if (!saved.includes(":")) return password === saved; // mật khẩu của tài khoản thử có sẵn, in ngay trên trang đăng nhập
    const [salt, hash] = saved.split(":");
    return (await digest(password, salt)) === hash;
  };

  const store = {
    kind: "may",
    async load() {
      data = read();
    },
    me() {
      const s = session();
      const user = s && data.res.nhan_vien?.find((n) => n.id === s.id && n.bat);
      return user ? { id: user.id, ten: user.ten, vai_tro: user.vai_tro, tai_khoan: user.tai_khoan } : null;
    },
    async login({ tai_khoan, mat_khau, nho }) {
      const user = data.res.nhan_vien?.find((n) => n.tai_khoan === tai_khoan.trim().toLowerCase());
      if (!user || !(await fits(mat_khau, user.mat_khau))) throw { loi: "Tên đăng nhập hoặc mật khẩu chưa đúng." };
      if (!user.bat) throw { loi: "Tài khoản này đang bị khóa. Chủ shop mở lại trong mục Nhân viên." };
      const s = JSON.stringify({ id: user.id, until: Date.now() + (nho ? 720 : 12) * HOUR });
      try {
        (nho ? localStorage : sessionStorage).setItem(seat, s);
      } catch {}
      store.note("vao", "nhan_vien", user.id, "");
    },
    async logout() {
      for (const b of box())
        try {
          b.removeItem(seat);
        } catch {}
    },
    async password({ cu, moi }) {
      const me = data.res.nhan_vien.find((n) => n.id === store.me().id);
      if (!(await fits(cu, me.mat_khau))) throw { o: { cu: "Mật khẩu đang dùng chưa đúng." } };
      const mat_khau = await lock(moi);
      const d = clone(data);
      d.res.nhan_vien.find((n) => n.id === me.id).mat_khau = mat_khau;
      write(d);
      store.note("doi_mat_khau", "nhan_vien", me.id, "");
    },

    /* ---------- Đọc và ghi ---------- */

    all: (res) => data.res[res] ?? [],
    get: (res, id) => store.all(res).find((r) => String(r.id) === String(id)),
    async save(res, record, before) {
      const d = clone(data);
      const list = (d.res[res] ??= []);
      const old = before && list.find((r) => r.id === before.id);
      if (before && !old) throw { loi: "Mục này vừa bị xóa ở nơi khác." };
      const now = new Date().toISOString();
      const next = { ...old, ...clone(record), sua_luc: now };
      if (next.mat_khau_moi) next.mat_khau = await lock(next.mat_khau_moi);
      delete next.mat_khau_moi;
      if (!old) {
        next.id = newId[res]?.(next, d.res) ?? d.next++;
        next.tao_luc ??= now;
        if (list.some((r) => r.id === next.id)) throw { loi: "Đã có mục trùng mã này." };
      }
      hooks[res]?.save?.(next, old, d.res);
      if (old) list[list.indexOf(old)] = next;
      else list.unshift(next);
      const changed = Object.keys(next).filter((k) => k !== "sua_luc" && !same(next[k], old?.[k]));
      if (old && !changed.length) return old;
      log(d, old ? "sua" : "them", res, next, old ? changed.join(",") : "");
      write(d);
      return next;
    },
    async remove(res, ids) {
      const d = clone(data);
      const gone = d.res[res].filter((r) => ids.includes(r.id));
      for (const r of gone) hooks[res]?.remove?.(r, d.res);
      d.res[res] = d.res[res].filter((r) => !ids.includes(r.id));
      for (const r of gone) log(d, "xoa", res, r, "");
      const back = clone(data);
      write(d);
      return () => write({ ...back, res: { ...back.res, nhat_ky: data.res.nhat_ky } }); // hoàn tác
    },
    async upload({ blob, rong, cao, ten }) {
      const url = await new Promise((ok) => {
        const r = new FileReader();
        r.onload = () => ok(r.result);
        r.readAsDataURL(blob);
      });
      return store.save("anh", { ten, mo_ta: "", duong_dan: url, rong, cao, nang: blob.size });
    },
    note(viec, bang, id, ghi) {
      const d = clone(data);
      log(d, viec, bang, { id }, ghi);
      write(d);
    },
    reset: () => write(fresh()),
    watch(run) {
      listeners.add(run);
      return () => listeners.delete(run);
    },
    /** Sửa nhiều bảng cùng lúc từ phía cửa hàng: khách đặt đơn, trừ kho. */
    change(edit) {
      const d = clone(data);
      const out = edit(d.res, (viec, res, r) => log(d, viec, res, r, "", "Khách ngoài web"));
      write(d);
      return out;
    },
  };
  const log = (d, viec, bang, r, ghi, ai) => {
    if (bang === "nhat_ky") return;
    d.res.nhat_ky.unshift({ id: d.next++, luc: new Date().toISOString(), ai: ai ?? store.me()?.ten ?? "Khách", viec, bang, doi_tuong: r.id, ten: nameOf[bang]?.(r) ?? r.ten ?? String(r.id), ghi });
    d.res.nhat_ky.length = Math.min(d.res.nhat_ky.length, 300);
  };
  return store;
}
