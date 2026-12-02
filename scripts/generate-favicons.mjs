import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";

// Wrap PNG images in an ICO container. Each image is { size, png } where `png`
// is a square PNG buffer. Vista and later (and every current browser) read
// PNG data inside an ICO, so no BMP conversion is needed.
//   ICONDIR       6 bytes  reserved(0), type(1 = icon), image count
//   ICONDIRENTRY 16 bytes  per image: width, height, colours, reserved,
//                          planes, bits per pixel, byte size, byte offset
//   Image data    the PNG buffers, in entry order
function pngsToIco(images) {
  const headerSize = 6 + 16 * images.length;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = headerSize;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    // 0 means 256 in an ICONDIRENTRY; larger images aren't valid in ICO.
    if (size < 1 || size > 256) throw new RangeError(`ICO size must be 1-256, got ${size}`);
    header.writeUInt8(size === 256 ? 0 : size, entry); // width
    header.writeUInt8(size === 256 ? 0 : size, entry + 1); // height
    header.writeUInt8(0, entry + 2); // colour count (0 = no palette)
    header.writeUInt8(0, entry + 3); // reserved
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8); // image size in bytes
    header.writeUInt32LE(offset, entry + 12); // image offset
    offset += png.length;
  });

  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const svg = await readFile("src/app/icon.svg");

// Apple home-screen icon (iOS requires PNG, minimum 180x180)
await sharp(svg).resize(180, 180).png().toFile("src/app/apple-icon.png");

// Classic .ico (32x32 is sufficient for legacy fallback)
const size = 32;
const png = await sharp(svg).resize(size, size).png().toBuffer();
await writeFile("src/app/favicon.ico", pngsToIco([{ size, png }]));

console.log("Favicons generated: src/app/apple-icon.png, src/app/favicon.ico");
