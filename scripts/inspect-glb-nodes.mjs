import fs from "node:fs";

function readGlb(file) {
  const buf = fs.readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  const nodes = (json.nodes || []).map((n) => n.name).filter(Boolean);
  const meshes = (json.meshes || []).map((m) => m.name).filter(Boolean);
  const anims = (json.animations || []).map((a) => a.name || "anim");
  return { nodes, meshes, anims, images: (json.images || []).length, materials: (json.materials || []).length };
}

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const info = readGlb(`public/models/${name}.glb`);
  console.log("\n==", name, "nodes", info.nodes.length, "meshes", info.meshes.length, "anims", info.anims.join(",") || "-", "images", info.images, "mats", info.materials);
  console.log(info.nodes.slice(0, 40).join(", "));
}
