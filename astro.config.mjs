import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://quai.nguyenphattai.id.vn",
  // CSS và JavaScript luôn ra file riêng để dùng được CSP chặt trong public/_headers
  // concurrency: hơn trăm bản ảnh webp được làm song song, build nhanh hơn
  build: { inlineStylesheets: "never", concurrency: 6 },
  // cssTarget: không có thì bộ nén gộp animation-timeline vào animation, Chrome bỏ cả dòng, cảnh theo tay cuộn đứng im
  vite: { build: { assetsInlineLimit: 0, cssTarget: ["chrome111", "safari16.4", "firefox115"] } },
  devToolbar: { enabled: false },
});
