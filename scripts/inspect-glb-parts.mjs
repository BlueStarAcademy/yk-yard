import fs from "node:fs";
function nodes(file) {
  const buf = fs.readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  return (json.nodes || []).map((n) => n.name).filter(Boolean);
}
for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const list = nodes(`public/models/${name}.glb`);
  const keys = list.filter((n) => /boom|arm|bucket|drum|conveyor|hopper|eye|cab|fork/i.test(n));
  console.log(name, keys.join(", "));
}
