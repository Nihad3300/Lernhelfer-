// Erzeugt die Ausgangsbilder für @capacitor/assets aus zeichen.svg.
// Aufruf im Projektordner: node assets/quelle/bauen.js  (danach: npx capacitor-assets generate)
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..");
const mark = fs.readFileSync(path.join(__dirname, "zeichen.svg"), "utf8");
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const BLUE = "#2f4bff";
// Zeichen kleiner und mittig, s = Größe in Pixeln
// translate(-2 23): die Karten sitzen im Entwurf etwas zu tief, so stehen sie genau in der Mitte.
const placed = (cx, cy, s) => `<g transform="translate(${cx - s / 2} ${cy - s / 2}) scale(${s / 1024}) translate(2 -23)">${mark}</g>`;
const jobs = {
  // iOS und ältere Android-Geräte: fertiges Icon mit blauem Hintergrund
  "icon-only.png": svg(1024, 1024, `<rect width="1024" height="1024" fill="${BLUE}"/>${placed(512, 512, 1120)}`),
  // Android (adaptive Icons): Vordergrund und Hintergrund getrennt, Zeichen in der sicheren Mitte
  "icon-foreground.png": svg(1024, 1024, placed(512, 512, 950)),
  "icon-background.png": svg(1024, 1024, `<rect width="1024" height="1024" fill="${BLUE}"/>`),
  // Startbildschirm hell und dunkel: das Icon in der Mitte
  "splash.png": svg(2732, 2732, `<rect width="2732" height="2732" fill="#f3f6ff"/><rect x="1086" y="1086" width="560" height="560" rx="128" fill="${BLUE}"/>${placed(1366, 1366, 680)}`),
  "splash-dark.png": svg(2732, 2732, `<rect width="2732" height="2732" fill="#0b1129"/><rect x="1086" y="1086" width="560" height="560" rx="128" fill="${BLUE}"/>${placed(1366, 1366, 680)}`),
};
(async () => {
  for (const [name, buf] of Object.entries(jobs)) {
    await sharp(buf).png().toFile(path.join(dir, name));
    console.log("✔ assets/" + name);
  }
})();
