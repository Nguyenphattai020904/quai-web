import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://quai.nguyenphattai.id.vn",
  // CSS và JavaScript luôn ra file riêng để dùng được CSP chặt trong public/_headers
  build: { inlineStylesheets: "never" },
  vite: { build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false },
});
