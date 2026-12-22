import sharp from "sharp";
const { data, info } = await sharp("public/images/play/keyart.png").extract({ left: 8, top: 1036, width: 90, height: 120 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const i = (19 * info.width + 60) * 4;
console.log("center", data[i], data[i+1], data[i+2], data[i+3]);
const j = (5 * info.width + 71) * 4;
console.log("sample", data[j], data[j+1], data[j+2], data[j+3], "channels", info.channels);
