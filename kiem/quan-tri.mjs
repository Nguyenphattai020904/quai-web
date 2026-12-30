// Kiểm trang quản trị của cửa hàng bằng Chrome thật, trên bản đã build: node kiem/quan-tri.mjs
// File này giống nhau ở mọi web có trang quản trị.
// Bao gồm: đăng nhập, thêm, sửa, xóa, hoàn tác, kho hàng theo đơn, mã giảm giá, phân quyền, đổi mật khẩu, tràn ngang, axe, chuyển động, CSP.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
const AXE = import.meta.dirname + "/axe.min.js";
const out = import.meta.dirname.replaceAll("\\", "/") + "/hinh";

// Phục vụ dist kèm _headers, như Cloudflare
const root = path.resolve(import.meta.dirname, "../dist");
const KIEU = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".json": "application/json", ".wasm": "application/wasm" };
const headers = Object.fromEntries(fs.readFileSync(root + "/_headers", "utf8").split(/\r?\n/).filter((l) => /^\s+[\w-]+:/.test(l)).map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
const sv = http.createServer((q, s) => {
  let f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (f.endsWith(path.sep)) f += "index.html";
  const co = f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile();
  if (!co) f = path.join(root, "404.html");
  s.writeHead(co ? 200 : 404, { ...headers, "Content-Type": KIEU[path.extname(f)] ?? "application/octet-stream" }).end(fs.readFileSync(f));
});
await new Promise((r) => sv.listen(0, r));
const url = `http://localhost:${sv.address().port}/quan-tri/`;
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const res = [];
const say = (ok, name, more = "") => res.push([!!ok, name, ok ? "" : more]);
async function open(w, hh, who = 0) {
  const c = await browser.newContext({ viewport: { width: w, height: hh }, locale: "vi-VN", hasTouch: w < 700, isMobile: w < 700, acceptDownloads: true });
  const p = await c.newPage();
  p.setDefaultTimeout(5000);
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.stack.slice(0, 300)));
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text().slice(0, 300)));
  await p.goto(url);
  await p.waitForSelector(".qt-login");
  p.to = async (x) => (await p.evaluate((x) => (location.hash = x), `#/${x}`), await p.waitForTimeout(150));
  p.lab = (t) => p.locator(".qt-room .qt-f").filter({ has: p.locator("label, .qt-label", { hasText: new RegExp(`^${t}( \\(|$)`) }) }).first().locator("input:not([type=radio]), select, textarea").first();
  p.save = async () => (await p.click(".qt-savebar [type=submit]"), await p.waitForTimeout(250));
  p.toast = () => p.locator(".qt-toasts").innerText();
  p.over = () => p.evaluate((w) => { const trong = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible" && p.getBoundingClientRect().right <= w + 1) return true; return false; }; return (document.documentElement.scrollWidth > w ? [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 1 && !trong(e)).slice(0, 3).map((e) => `${e.tagName}.${e.className}`).join(" ") : ""); }, w);
  p.axe = async () => {
    if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(fs.readFileSync(AXE, "utf8"));
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
    return r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`).join("; ");
  };
  if (who !== null) (await p.locator(".qt-tries button").nth(who).click(), await p.waitForSelector(".qt-room h1"));
  return p;
}
const PAGES = ["", "don", "san_pham", "khach", "ma_giam", "nhom", "anh", "noi_dung", "nhan_vien", "nhat_ky", "cai_dat", "san_pham/moi", "don/moi", "ma_giam/moi"];
const one = async (p, bang) => (await p.to(bang), decodeURIComponent((await p.locator(".qt-row").first().getAttribute("href")).split("/").at(-1)));

const jobs = {
  async "đăng nhập"() {
    const p = await open(1280, 800, null);
    await p.screenshot({ path: path.join(out, "vao.png") });
    say(!(await p.axe()), "axe trang đăng nhập", await p.axe());
    await p.fill("#qt-tk", "khong-co");
    await p.fill("#qt-mk", "sai-mat-khau");
    await p.click(".qt-login [type=submit]");
    await p.waitForTimeout(400);
    say((await p.locator(".qt-login .qt-wrong").innerText()).length > 5 && !(await p.$(".qt-side")), "sai mật khẩu thì không vào được, có câu báo");
    const cu = (await p.locator(".qt-tries code").first().innerText()).split(" / ")[1];
    await p.locator(".qt-tries button").first().click();
    await p.waitForSelector(".qt-room h1");
    await p.reload();
    await p.waitForSelector(".qt-room h1");
    say(true, "tải lại trang vẫn còn đăng nhập");
    // đổi mật khẩu rồi vào bằng mật khẩu mới
    await p.click(".qt-face");
    await p.click('.qt-menu :text("Đổi mật khẩu")');
    
    const o = p.locator("dialog[open] input:not([type=checkbox])");
    await o.nth(0).fill(cu);
    for (let i = 1; i < (await o.count()); i++) await o.nth(i).fill("mat-khau-moi-1");
    await p.click("dialog[open] [type=submit], dialog[open] .qt-main");
    await p.waitForTimeout(600);
    say(!(await p.locator("dialog[open]").count()), "đổi mật khẩu", (await p.locator("dialog[open]").count()) ? await p.locator("dialog[open]").innerText() : "");
    await p.click(".qt-face");
    await p.click('.qt-menu :text("Đăng xuất")');
    await p.waitForSelector(".qt-login");
    say(!(await p.$(".qt-side")), "đăng xuất về lại trang đăng nhập");
    await p.fill("#qt-tk", await p.locator(".qt-tries code").first().innerText().then((t) => t.split(" / ")[0]));
    await p.fill("#qt-mk", "mat-khau-moi-1");
    await p.click(".qt-login [type=submit]");
    await p.waitForTimeout(600);
    say(await p.$(".qt-side"), "vào được bằng mật khẩu mới");
    say(!p.errors.length, "console sạch khi đăng nhập", p.errors.join(" / "));
  },
  async "sản phẩm"() {
    const p = await open(1280, 900);
    await p.to("san_pham/moi");
    await p.save();
    say(/chưa đúng/.test(await p.toast()) && (await p.locator("[data-wrong]").count()) >= 3, "thêm sản phẩm trống thì báo ô thiếu");
    await p.lab("Tên").fill("Mẫu Thử Đặc Biệt");
    await p.lab("Dòng chữ nhỏ dưới tên").fill("Hàng thử");
    await p.lab("Giá bán").fill("555000");
    await p.click('.qt-room button:has-text("Thêm màu")');
    await p.locator('.qt-rows input[placeholder="Nâu bò"]').last().fill("Đỏ gạch");
    await p.locator(".qt-stock input").first().fill("7");
    await p.save();
    say((await p.evaluate(() => location.hash)) === "#/san_pham/mau-thu-dac-biet", "thêm sản phẩm, đường dẫn tự đặt theo tên", await p.evaluate(() => location.hash));
    await p.lab("Giá bán").fill("600000");
    await p.keyboard.press("Control+s");
    await p.waitForTimeout(250);
    await p.reload();
    await p.waitForSelector(".qt-room h1");
    say((await p.lab("Giá bán").inputValue()) === "600.000", "sửa giá, Ctrl+S, tải lại vẫn còn");
    say((await p.locator(".qt-stock input").first().inputValue()) === "7", "số còn lưu đúng");
    await p.lab("Tên").fill("Đang gõ dở");
    await p.to("don");
    say(await p.locator('dialog[open]:has-text("Chưa lưu")').count(), "rời trang khi chưa lưu thì hỏi lại");
    await p.click('dialog[open] button:has-text("Bỏ phần")');
    await p.to("san_pham");
    await p.fill(".qt-search input", "mau thu dac");
    await p.waitForTimeout(150);
    say((await p.locator(".qt-row").count()) === 1, "tìm không dấu ra đúng một sản phẩm");
    await p.locator(".qt-pick input").last().check();
    await p.click('.qt-bulk button:has-text("Ẩn đi")');
    await p.waitForTimeout(250);
    say(/Đang ẩn/.test(await p.locator("tbody tr").first().innerText()), "chọn dòng rồi ẩn hàng loạt");
    await p.click(".qt-end .qt-more");
    await p.click('.qt-menu :text-is("Xóa")');
    await p.click("dialog[open] .qt-danger, dialog[open] button:has-text('Xóa')");
    await p.waitForTimeout(250);
    say((await p.locator(".qt-row").count()) === 0, "xóa sản phẩm");
    await p.click('.qt-toasts button:has-text("Hoàn tác")');
    await p.waitForTimeout(250);
    say((await p.locator(".qt-row").count()) === 1, "hoàn tác lấy lại được");
    say(!p.errors.length, "console sạch ở sản phẩm", p.errors.join(" / "));
  },
  async "đơn hàng"() {
    const p = await open(1280, 900);
    // thêm một đơn cho sản phẩm đầu tiên còn hàng
    await p.to("don/moi");
    await p.click('.qt-room button:has-text("Thêm món")');
    const chon = await p.locator(".qt-rows select").first().inputValue();
    const text = () => p.locator(".qt-rows select option:checked").first().innerText();
    const con = +(await text()).match(/còn (\d+)/)[1];
    await p.lab("Tên khách").fill("Khách Kiểm Thử");
    await p.lab("Số điện thoại").fill("0900 000 999");
    await p.save();
    const id = (await p.evaluate(() => location.hash)).split("/").at(-1);
    say(/\d{4}/.test(id), "thêm đơn, có mã đơn", id + " " + (await p.toast()));
    say(+(await text()).match(/còn (\d+)/)[1] === con - 1, "đặt đơn thì kho trừ một", `${con} → ${await text()} (${chon})`);
    for (const t of ["Xác nhận đơn", "Đã đưa cho bên giao", "Khách đã nhận"]) (await p.click(`.qt-lead button:has-text("${t}")`), await p.waitForTimeout(250));
    say((await p.locator(".qt-steps [data-done=true], .qt-steps [data-done='']").count()) === 4, "đi hết các bước của đơn", String(await p.locator(".qt-steps [data-done]").count()));
    await p.locator('.qt-picks input[value="huy"]').check();
    await p.save();
    say(+(await text()).match(/còn (\d+)/)[1] === con, "hủy đơn thì kho cộng lại", `${con} → ${await text()}`);
    await p.to("khach?q=0900000999");
    say((await p.locator(".qt-row").count()) === 1, "khách của đơn tự vào danh sách khách");
    await p.to("don");
    const [d] = await Promise.all([p.waitForEvent("download"), p.click('.qt-room button:has-text("Tải CSV")')]);
    const csv = fs.readFileSync(await d.path(), "utf8");
    say(csv.charCodeAt(0) === 0xfeff && csv.includes("Khách Kiểm Thử"), "tải CSV có dấu, mở được bằng Excel");
    await p.keyboard.press("Control+k");
    await p.keyboard.type(id);
    await p.waitForTimeout(150);
    await p.keyboard.press("Enter");
    await p.waitForTimeout(250);
    say((await p.locator(".qt-room h1").innerText()) === id, "Ctrl+K tìm mã đơn rồi Enter mở đúng đơn", await p.locator(".qt-room h1").innerText());
    say(!p.errors.length, "console sạch ở đơn hàng", p.errors.join(" / "));
  },
  async "mã giảm giá"() {
    const p = await open(1280, 900);
    await p.to("ma_giam/moi");
    await p.lab("Mã khách gõ").fill("thu");
    await p.save();
    say((await p.locator("[data-wrong]").count()) >= 1, "mã chữ thường thì báo lỗi");
    await p.lab("Mã khách gõ").fill("THU50");
    await p.lab("Giảm").fill("50");
    await p.save();
    say((await p.evaluate(() => location.hash)) === "#/ma_giam/THU50", "thêm mã giảm giá", await p.evaluate(() => location.hash) + (await p.toast()));
    const don = await one(p, "don?tab=moi");
    await p.to(`don/${don}`);
    const tong = () => p.locator(".qt-money .qt-sum dd").innerText();
    const truoc = await tong();
    await p.fill("#qt-ma", "thu50");
    await p.click('.qt-money button:has-text("Áp dụng")');
    await p.waitForTimeout(100);
    say((await tong()) !== truoc && /THU50/.test(await p.locator(".qt-money").innerText()), "áp mã vào đơn thì tổng giảm", `${truoc} → ${await tong()}`);
  },
  async "nhân viên"() {
    const p = await open(1280, 900, 1);
    const menu = await p.locator(".qt-side nav").innerText();
    say(!/Nhân viên|Cài đặt|Mã giảm giá|Nhật ký/.test(menu), "nhân viên không thấy mục của chủ", menu.replace(/\n/g, " "));
    say(!/Doanh thu/.test(await p.locator(".qt-room").innerText()), "nhân viên không thấy doanh thu");
    await p.to("cai_dat");
    say(/chủ shop/.test(await p.locator(".qt-room").innerText()), "gõ thẳng địa chỉ mục cấm thì bị chặn");
    await p.to(`don/${await one(p, "don")}`);
    say(!(await p.locator('.qt-head button:has-text("Xóa")').count()), "nhân viên không có nút xóa đơn");
    say(!p.errors.length, "console sạch ở vai nhân viên", p.errors.join(" / "));
  },
  async "cài đặt"() {
    const p = await open(1280, 900);
    await p.to("cai_dat");
    await p.lab("Phí giao").fill("45000");
    await p.save();
    await p.to("don");
    await p.to("cai_dat");
    say((await p.lab("Phí giao").inputValue()) === "45.000", "sửa cài đặt, rời đi quay lại vẫn còn");
    await p.to("nhan_vien");
    await p.locator(".qt-row").first().click();
    await p.waitForTimeout(150);
    say(await p.locator(".qt-room h1").count(), "mở được hồ sơ nhân viên");
    await p.click(".qt-face");
    await p.click('.qt-menu :text("Trả lại dữ liệu mẫu")');
    await p.click("dialog[open] button:has-text('Trả lại')");
    await p.waitForTimeout(400);
    await p.to("cai_dat");
    say((await p.lab("Phí giao").inputValue()) !== "45.000", "trả lại dữ liệu mẫu");
    say(!p.errors.length, "console sạch ở cài đặt", p.errors.join(" / "));
  },
  async "máy tính, axe"() {
    const p = await open(1440, 900);
    const bad = [];
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, "tong-quan.png"), fullPage: true });
    for (const x of [...PAGES, `don/${await one(p, "don")}`, `san_pham/${await one(p, "san_pham")}`, `khach/${await one(p, "khach")}`]) {
      await p.to(x);
      const a = await p.axe();
      if (a) bad.push(`${x || "tổng quan"}: ${a}`);
      if (["don", "san_pham"].includes(x)) await p.screenshot({ path: path.join(out, `${x}.png`) });
      if (/^(don|san_pham|khach)\/(?!moi)/.test(x)) await p.screenshot({ path: path.join(out, `${x.split("/")[0]}-mot.png`), fullPage: true });
    }
    say(!bad.length, "axe mọi trang", bad.join("\n      "));
    say(!p.errors.length, "console sạch khi đi hết các trang", p.errors.join(" / "));
  },
};
for (const w of [188, 320, 390, 768, 1024])
  jobs[`tràn ngang ${w}`] = async () => {
    const p = await open(w, 800);
    const bad = [];
    for (const x of [...PAGES, `don/${await one(p, "don")}`, `san_pham/${await one(p, "san_pham")}`]) {
      await p.to(x);
      const o = await p.over();
      if (o) bad.push(`${x || "tổng quan"}: ${o}`);
      if (w === 390 && ["", "don", "san_pham/moi"].includes(x)) await p.screenshot({ path: path.join(out, `dt-${x.replace("/", "-") || "tong-quan"}.png`), fullPage: x !== "don" });
    }
    say(!bad.length, `không tràn ngang ở ${w} px`, bad.join("\n      "));
    if (w === 390) {
      await p.click(".qt-burger");
      await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(out, "dt-danh-muc.png") });
      await p.click('.qt-side a:has-text("Sản phẩm")');
      await p.waitForTimeout(300);
      say((await p.locator(".qt-room h1").innerText()) === "Sản phẩm", "danh mục trên điện thoại mở và đi được");
    }
  };
const todo = Object.entries(jobs).filter(([name]) => !process.env.CHI || name.includes(process.env.CHI));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let j; (j = todo.shift()); ) await j[1]().catch((e) => say(false, `${j[0]}: dừng giữa chừng`, e.message.split("\n").slice(0, 6).join(" ").slice(0, 500)));
}));
await browser.close();
sv.close();
const hong = res.filter((r) => !r[0]);
for (const [, name, more] of hong) console.log(`HỎNG  ${name}\n      ${more}`);
console.log(`${res.length - hong.length} đạt, ${hong.length} hỏng. Hình ở ${path.resolve(out)}`);
process.exitCode = hong.length ? 1 : 0;
