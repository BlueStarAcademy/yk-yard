import sharp from "sharp";

async function sample(file, points) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  console.log(file, info.width, info.height, "ch", info.channels);
  for (const [x, y] of points) {
    const i = (y * info.width + x) * info.channels;
    console.log(" ", x, y, data[i], data[i + 1], data[i + 2], info.channels === 4 ? data[i + 3] : 255);
  }
}

await sample("art/world/crops/sky-left.png", [[2, 2], [10, 80], [100, 40], [190, 10]]);
await sample("art/world/crops/bush-bottom-l.png", [[200, 10], [180, 40], [20, 90], [100, 100]]);
await sample("art/world/crops/flower-bottom.png", [[5, 5], [60, 40], [100, 20]]);
await sample("art/world/crops/dirt-0.png", [[10, 10], [35, 18], [60, 8]]);
await sharp("public/images/play/keyart.png").extract({ left: 0, top: 452, width: 210, height: 64 }).png().toFile("art/world/crops/hz-l2.png");
await sharp("public/images/play/keyart.png").extract({ left: 760, top: 452, width: 181, height: 70 }).png().toFile("art/world/crops/hz-r2.png");
await sharp("public/images/play/keyart.png").extract({ left: 400, top: 500, width: 140, height: 50 }).png().toFile("art/world/crops/hz-m2.png");
