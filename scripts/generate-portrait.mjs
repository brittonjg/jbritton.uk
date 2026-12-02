import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

// The hero portrait shows at 160px (144px on phones). These widths cover 1x,
// 2x and 3x screens. Re-run after replacing src/assets/images/selfie.jpg. That
// file is the build-time source only and doesn't ship. The share image embeds
// the 480px JPEG made here.
const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "src/assets/images/selfie.jpg");
const outDir = path.join(root, "public/images/portrait");
const widths = [160, 320, 480];

await mkdir(outDir, { recursive: true });

for (const width of widths) {
  // rotate() with no argument applies the EXIF orientation, so a photo straight
  // from a phone comes out upright.
  const resized = sharp(source).rotate().resize(width, width, { fit: "cover" });
  await Promise.all([
    resized.clone().avif({ quality: 55, effort: 9 }).toFile(`${outDir}/selfie-${width}.avif`),
    resized.clone().webp({ quality: 72, effort: 6 }).toFile(`${outDir}/selfie-${width}.webp`),
    resized.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(`${outDir}/selfie-${width}.jpg`),
  ]);
}

console.log(`Portrait generated: ${path.relative(root, outDir)}/selfie-{${widths.join(",")}}.{avif,webp,jpg}`);
