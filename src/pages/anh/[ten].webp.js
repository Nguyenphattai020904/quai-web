// Thu ảnh trong src/anh ra các cỡ webp. Địa chỉ cố định, vì kho dữ liệu của khách xem nhớ địa chỉ này.
import path from "node:path";
import sharp from "sharp";
import { ANH, CO_ANH } from "../../anh.mjs";

export const getStaticPaths = () =>
  Object.entries(ANH).flatMap(([ten, [ngang]]) => [
    { params: { ten }, props: { goc: ten, w: 640 } },
    ...CO_ANH.filter((w) => w <= ngang).map((w) => ({ params: { ten: `${ten}-${w}` }, props: { goc: ten, w } })),
  ]);

export const GET = async ({ props }) =>
  new Response(await sharp(path.resolve("src/anh", `${props.goc}.jpg`)).resize(props.w).webp({ quality: 76 }).toBuffer(), { headers: { "content-type": "image/webp" } });
