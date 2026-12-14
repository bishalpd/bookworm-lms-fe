import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const out = "test-results/comparisons";
await mkdir(out, { recursive: true });
const frames = [
  {
    name: "books",
    file: "04-admin-books",
    crop: { left: 53, top: 38, width: 907, height: 510 },
  },
  {
    name: "branches",
    file: "06-admin-branches",
    crop: { left: 55, top: 40, width: 822, height: 461 },
  },
  {
    name: "catalog",
    file: "02-admin-borrowed",
    crop: { left: 9, top: 42, width: 720, height: 405 },
  },
  {
    name: "overdue",
    file: "03-admin-overdue",
    crop: { left: 58, top: 45, width: 999, height: 561 },
  },
];
for (const { name, file, crop } of frames) {
  const reference = await sharp(`../references/${file}.webp`)
    .extract(crop)
    .resize(1440, 810)
    .removeAlpha()
    .raw()
    .toBuffer();
  const actual = await sharp(`test-results/visual/${name}.png`)
    .resize(1440, 810)
    .removeAlpha()
    .raw()
    .toBuffer();
  const options = { raw: { width: 1440, height: 810, channels: 3 } };
  const diff = Buffer.alloc(reference.length);
  for (let i = 0; i < diff.length; i++)
    diff[i] = Math.abs(reference[i] - actual[i]);
  await sharp(diff, options).png().toFile(`${out}/${name}-difference.png`);
  await sharp({
    create: { width: 2880, height: 810, channels: 3, background: "white" },
  })
    .composite([
      {
        input: await sharp(reference, options).png().toBuffer(),
        left: 0,
        top: 0,
      },
      {
        input: await sharp(actual, options).png().toBuffer(),
        left: 1440,
        top: 0,
      },
    ])
    .png()
    .toFile(`${out}/${name}-side-by-side.png`);
}
const popups = [
  {
    name: "add-book",
    file: "04-admin-books",
    crop: { left: 1000, top: 51, width: 132, height: 191 },
  },
  {
    name: "view-book",
    file: "04-admin-books",
    crop: { left: 1290, top: 51, width: 199, height: 184 },
  },
  {
    name: "add-branch",
    file: "06-admin-branches",
    crop: { left: 894, top: 40, width: 267, height: 210 },
  },
  {
    name: "view-branch",
    file: "06-admin-branches",
    crop: { left: 1464, top: 40, width: 267, height: 210 },
  },
  {
    name: "loan-details",
    file: "02-admin-borrowed",
    crop: { left: 745, top: 42, width: 427, height: 273 },
  },
];
for (const { name, file, crop } of popups) {
  const width = 500;
  const height = Math.round((crop.height * width) / crop.width);
  const reference = await sharp(`../references/${file}.webp`)
    .extract(crop)
    .resize(width, height)
    .png()
    .toBuffer();
  const actual = await sharp(`test-results/visual/${name}.png`)
    .resize(width, height, { fit: "fill" })
    .png()
    .toBuffer();
  await sharp({
    create: { width: width * 2, height, channels: 3, background: "white" },
  })
    .composite([
      { input: reference, left: 0, top: 0 },
      { input: actual, left: width, top: 0 },
    ])
    .png()
    .toFile(`${out}/${name}-side-by-side.png`);
}
console.log(
  `Library frame and popup comparisons written to ${out}; not approved baselines.`,
);
