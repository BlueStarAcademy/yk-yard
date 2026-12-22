import sharp from "sharp";

const src = "public/images/play/keyart.png";
const crops = {
  yanmar: { left: 0, top: 450, width: 280, height: 280 },
  johndeere: { left: 230, top: 470, width: 280, height: 250 },
  kleemann: { left: 690, top: 700, width: 251, height: 250 },
};

for (const [name, crop] of Object.entries(crops)) {
  const { data, info } = await sharp(src).extract(crop).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pts =
    name === "yanmar"
      ? [
          [140, 250],
          [160, 260],
          [250, 200],
          [40, 250],
          [200, 160],
        ]
      : name === "johndeere"
        ? [
            [140, 210],
            [20, 80],
            [260, 160],
            [10, 20],
          ]
        : [
            [200, 140],
            [180, 180],
            [80, 180],
            [40, 40],
          ];
  console.log("==", name, info.width, info.height);
  for (const [x, y] of pts) {
    const i = (y * info.width + x) * 4;
    console.log(x, y, data[i], data[i + 1], data[i + 2]);
  }
}
