import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const originals = {
  "lineup-search.css": "f83ec9c7adb1b1610285c6e0c3194328d6a78283d18f07b2ae4fa13fac2cef43",
  "lyrics-detail.css": "8fd951d3564ba0b6298dfb4096629b01d0b088106aa98b3fcd73397f4d0bed43",
  "lyrics-search.css": "3b2fe64d4cacf4cb0697462861f1b447342109c3eb849b8b015afbc8ebbddeb7",
  "music-search.css": "7ca8155569fdfb9b37e7f8a7decf85ec2c2ac87ff717d55f18cf7a2973c78130",
  "nyarphy.css": "ccc954b7a101ae4607dfb3531f94e1a2d341a94bdca7c3d29fb9a2c10314e705",
  "portal.css": "9987f9d56bbd6f86f430685ce7144b6b5f97b2d59fff3cf2f506aad3b65e7ee2",
  "portfolio-search.css": "704b12ddc3e05fd7bc25a0bb9bd9e85a6c724cc7a44d9ea14213bc0f79c6d60c",
  "recruit-tags.css": "7764b7e37bc4a2f104ea421a68569963d2824789f25c08cd4c67971ea7dc13bf",
  "responsive.css": "2f81c87d2b18a0c2451df3f39572b9d81585789c46f78e61ca13955fe15b31e4",
  "style.css": "8ade729a3d2ddf239d39a2290fe9ed6114ff40ec7e5a7eeda15f24de284bbb93",
  "style2.css": "7bfaea172238d5494d6de459936d66ac1d9a50f3c2b8e553b63a3f43a12eb820"
};
const apply = process.argv.includes("--apply");
const refs = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const p = path.join(dir,entry.name);
    if (entry.isDirectory()) {
      if (![".git","node_modules"].includes(entry.name)) scan(p);
    } else if (/\\.(html?|js|mjs|cjs|json|css|svg|xml|ts|php)$/i.test(entry.name) && p !== fileURLToPath(import.meta.url) && !(path.dirname(p)===path.join(root,"css") && Object.hasOwn(originals,entry.name))) {
      const text=fs.readFileSync(p,"utf8");
      for(const name of Object.keys(originals)) {
        // Ignore historical source names in CSS comments.
        const content = entry.name.endsWith(".css") ? text.replace(/\\/\\*[\\s\\S]*?\\*\\//g,"") : text;
        if (content.includes(name)) refs.push(`${path.relative(root,p)}: ${name}`);
      }
    }
  }
}
scan(root);
if(refs.length) { console.error("参照が残っています:",refs); process.exit(1); }
if(!fs.existsSync(path.join(root,"css","site.css"))) throw Error("site.css がありません");
for(const [name,hash] of Object.entries(originals)) {
 const p=path.join(root,"css",name);
 if(!fs.existsSync(p)) continue;
 if(createHash("sha256").update(fs.readFileSync(p)).digest("hex")!==hash) throw Error("変更済みのため削除中止: "+name);
}
for(const name of Object.keys(originals)) {
 const p=path.join(root,"css",name);
 if(fs.existsSync(p)) { console.log(apply?"削除:":"削除候補:",name); if(apply) fs.unlinkSync(p); }
}
