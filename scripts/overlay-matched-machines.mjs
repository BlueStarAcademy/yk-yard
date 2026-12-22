import sharp from "sharp";

const places = {
  yanmar: { scale: 0.51, x: 14, y: 472 },
  johndeere: { scale: 0.49, x: 254, y: 472 },
  manitou: { scale: 0.45, x: 464, y: 472 },
  wirtgen: { scale: 0.47, x: 684, y: 512 },
  voegle: { scale: 0.46, x: 20, y: 722 },
  gehl: { scale: 0.43, x: 250, y: 730 },
  hamm: { scale: 0.44, x: 458, y: 726 },
  kleemann: { scale: 0.47, x: 686, y: 702 },
};

const layers = [];
for (const [name, place] of Object.entries(places)) {
  const size = Math.round(512 * place.scale);
  const buf = await sharp(`public/images/play/${name}.png`).resize(size, size).png().toBuffer();
  layers.push({ input: buf, left: place.x, top: place.y, blend: "over" });
}
await sharp("public/images/play/keyart.png")
  .composite(layers)
  .extract({ left: 0, top: 450, width: 941, height: 520 })
  .png()
  .toFile("art/world/machine-overlay.png");
console.log("overlay");
