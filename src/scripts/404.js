// Đường dẫn /tui/<mã>/ của túi thêm trong trang quản trị không có file riêng, đưa sang trang xem chung.
import { store } from "../kho.mjs";
import { duongTui } from "../ve.mjs";

const s = store.get("san_pham", location.pathname.match(/^\/tui\/([a-z0-9-]+)\/?$/)?.[1]);
if (s) location.replace(duongTui(s));
