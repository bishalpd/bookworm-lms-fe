import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const out = "test-results/comparisons";
await mkdir(out, { recursive: true });
const frames = [
  {
    name: "member-dashboard",
    file: "07-user-dashboard",
    crop: { left: 43, top: 63, width: 588, height: 330 },
  },
  {
    name: "member-borrowed",
    file: "08-user-borrowed",
    crop: { left: 44, top: 39, width: 588, height: 330 },
  },
  {
    name: "member-returned",
    file: "09-user-returned",
    crop: { left: 40, top: 44, width: 588, height: 331 },
  },
  {
    name: "member-inventory",
    file: "10-user-inventory",
    crop: { left: 40, top: 46, width: 588, height: 331 },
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
  const difference = Buffer.alloc(reference.length);
  for (let i = 0; i < difference.length; i++)
    difference[i] = Math.abs(reference[i] - actual[i]);
  await sharp(difference, options)
    .png()
    .toFile(`${out}/${name}-difference.png`);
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
for (const { name, file, crop } of [
  {
    name: "member-return",
    file: "08-user-borrowed",
    crop: { left: 646, top: 39, width: 349, height: 223 },
  },
  {
    name: "member-returned-details",
    file: "09-user-returned",
    crop: { left: 640, top: 44, width: 349, height: 223 },
  },
  {
    name: "member-acquire",
    file: "10-user-inventory",
    crop: { left: 643, top: 79, width: 345, height: 187 },
  },
]) {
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
  `Member frame differences and popup comparisons written to ${out}; not approved baselines.`,
);
