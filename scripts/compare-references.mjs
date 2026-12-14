import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const out = "test-results/comparisons";
await mkdir(out, { recursive: true });
// Application frames only: exclude the design-board background and selection outlines.
const frames = [
  {
    name: "dashboard",
    reference: "../references/01-admin-dashboard.webp",
    crop: { left: 30, top: 41, width: 1003, height: 564 },
  },
  {
    name: "users",
    reference: "../references/05-admin-users.webp",
    crop: { left: 42, top: 38, width: 819, height: 461 },
  },
];
for (const { name, reference, crop } of frames) {
  const ref = await sharp(reference)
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
  const difference = Buffer.alloc(ref.length);
  for (let index = 0; index < ref.length; index++)
    difference[index] = Math.abs(ref[index] - actual[index]);
  const options = { raw: { width: 1440, height: 810, channels: 3 } };
  const referencePng = await sharp(ref, options).png().toBuffer();
  const actualPng = await sharp(actual, options).png().toBuffer();
  await sharp({
    create: { width: 2880, height: 810, channels: 3, background: "#ffffff" },
  })
    .composite([
      { input: referencePng, left: 0, top: 0 },
      { input: actualPng, left: 1440, top: 0 },
    ])
    .png()
    .toFile(`${out}/${name}-side-by-side.png`);
  await sharp(difference, options)
    .png()
    .toFile(`${out}/${name}-difference.png`);
}
// Compare each popup independently at its reference aspect ratio.
const popups = [
  { name: "add-user", left: 880, top: 38, width: 266, height: 209 },
  { name: "update-user", left: 1165, top: 38, width: 266, height: 209 },
  { name: "view-user", left: 1450, top: 38, width: 266, height: 209 },
  { name: "delete-user", left: 880, top: 270, width: 266, height: 166 },
];
for (const { name, ...crop } of popups) {
  const ref = await sharp("../references/05-admin-users.webp")
    .extract(crop)
    .resize(532, crop.height * 2)
    .png()
    .toBuffer();
  const actual = await sharp(`test-results/visual/${name}.png`)
    .resize(532, crop.height * 2, { fit: "fill" })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: 1064,
      height: crop.height * 2,
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite([
      { input: ref, left: 0, top: 0 },
      { input: actual, left: 532, top: 0 },
    ])
    .png()
    .toFile(`${out}/${name}-side-by-side.png`);
}
console.log(
  `Reference comparisons written to ${out}. Fictional text differs; these are review artifacts, not approved baselines.`,
);
