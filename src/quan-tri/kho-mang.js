// Kho nằm trên máy chủ, gọi qua JSON. Nạp hết một lần lúc mở trang, sau đó mỗi thao tác chỉ gửi phần đổi.
// Cùng cách gọi với kho-may.js, nên giao diện không cần biết dữ liệu nằm ở đâu.
import { clone, same } from "./chung.js";

export function khoMang({ base, readonly = [] }) {
  let data = {};
  let who = null;
  const listeners = new Set();
  const tell = () => listeners.forEach((run) => run());

  async function call(method, path, body, raw) {
    let reply;
    try {
      reply = await fetch(`${base}${path}`, {
        method,
        credentials: "same-origin",
        headers: { Accept: "application/json", ...(body !== undefined && !raw && { "Content-Type": "application/json" }) },
        body: raw ? body : body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw { loi: "Mất mạng, chưa lưu được. Chữ bạn gõ vẫn còn, có mạng lại thì bấm Lưu lần nữa." };
    }
    const out = await reply.json().catch(() => ({}));
    if (reply.ok) return out;
    if (reply.status === 401 && path !== "vao") {
      who = null;
      dispatchEvent(new Event("het-phien"));
      throw { loi: "Phiên đăng nhập đã hết. Bạn đăng nhập lại, chữ đang gõ vẫn còn.", het: true };
    }
    throw { ma: reply.status, loi: out.o ? undefined : (out.loi ?? "Máy chủ đang lỗi. Thử lại sau ít phút."), o: out.o, ban_ghi: out.ban_ghi };
  }
  const swap = (res, r) => {
    const list = (data[res] ??= []);
    const at = list.findIndex((x) => x.id === r.id);
    at < 0 ? list.unshift(r) : (list[at] = r);
  };
  /** Nhật ký do máy chủ ghi, nên lấy lại sau mỗi lần sửa; lỗi thì thôi, lần sau có. Câu trả lời tới trễ thì bỏ, kẻo bản cũ đè bản mới. */
  let turn = 0;
  const fetchLog = () => {
    const mine = ++turn;
    return call("GET", "tat-ca").then((d) => mine === turn && ((data = d), tell()), () => {});
  };

  const store = {
    kind: "mang",
    async load() {
      try {
        who = await call("GET", "toi");
      } catch (e) {
        if (!e.het) throw e;
        return;
      }
      data = await call("GET", "tat-ca");
    },
    me: () => who && { ten: who.ten, vai_tro: "chu", phien: who.phien },
    async login({ mat_khau, nho }) {
      await call("POST", "vao", { mat_khau, nho });
      await store.load();
      if (!who) throw { loi: "Trình duyệt chặn cookie nên chưa vào được. Bạn cho phép cookie của trang này rồi thử lại." };
    },
    async logout() {
      await call("POST", "ra", {});
      turn++;
      who = null;
      data = {};
    },
    password: ({ cu, moi }) => call("POST", "mat-khau", { cu, moi }).then(fetchLog),
    all: (res) => data[res] ?? [],
    get: (res, id) => store.all(res).find((r) => String(r.id) === String(id)),
    extra: (name) => data[name],
    async save(res, record, before) {
      const body = Object.fromEntries(Object.entries(record).filter(([k, v]) => !["id", "tao_luc", "sua_luc", ...readonly].includes(k) && (!before || !same(v, before[k]))));
      if (before && !Object.keys(body).length) return before;
      const { ban_ghi } = before ? await call("PUT", `${res}/${before.id}`, { ...body, sua_luc: before.sua_luc }) : await call("POST", res, body);
      turn++;
      swap(res, ban_ghi);
      tell();
      fetchLog();
      return clone(ban_ghi);
    },
    async remove(res, ids) {
      await call("DELETE", res, { ids });
      turn++;
      data[res] = store.all(res).filter((r) => !ids.includes(r.id));
      tell();
      fetchLog();
      return null; // trên máy chủ xóa là xóa thật, không hoàn tác
    },
    async upload({ blob, rong, cao, ten }) {
      const { ban_ghi } = await call("POST", `anh?${new URLSearchParams({ ten, mo_ta: "", rong, cao })}`, blob, true);
      turn++;
      swap("anh", ban_ghi);
      tell();
      return ban_ghi;
    },
    refresh: fetchLog,
    watch(run) {
      listeners.add(run);
      return () => listeners.delete(run);
    },
  };
  return store;
}
