// Script ponctuel : rasterise l'icône source SVG en PNG aux tailles requises par
// le manifest PWA. À relancer si icon-source.svg / icon-maskable-source.svg changent
// (ex. remplacement par un vrai logo de marque).
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.join(__dirname, "..", "public", "icons");
const source = path.join(iconsDir, "icon-source.svg");
const maskableSource = path.join(iconsDir, "icon-maskable-source.svg");

async function run() {
    await sharp(source).resize(192, 192).png().toFile(path.join(iconsDir, "icon-192.png"));
    await sharp(source).resize(512, 512).png().toFile(path.join(iconsDir, "icon-512.png"));
    await sharp(maskableSource).resize(512, 512).png().toFile(path.join(iconsDir, "icon-512-maskable.png"));
    await sharp(source).resize(180, 180).png().toFile(path.join(iconsDir, "apple-touch-icon.png"));
    console.log("Icônes PWA générées dans public/icons/");
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
