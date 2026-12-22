// Makes smaller WebP copies of the site photos in server/public, so phones and
// small screens don't download the full-size originals.
//
//   cd server && node scripts/imageVariants.js
//
// For every JPG/PNG in server/public (not uploads/) it writes
// public/variants/<name>.<width>.webp for each width below that is smaller than
// the original, and records them in client/src/utils/imageVariants.json. The
// client only offers a variant that is listed there, so a photo added later
// still shows (at full size) until this script is run again.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const OUT_DIR = path.join(PUBLIC_DIR, 'variants');
const MANIFEST = path.join(__dirname, '..', '..', 'client', 'src', 'utils', 'imageVariants.json');
const WIDTHS = [640, 1280];
const IMAGE_EXT = /\.(jpe?g|png)$/i;

const run = async () => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const manifest = {};
    const files = fs.readdirSync(PUBLIC_DIR).filter((name) => IMAGE_EXT.test(name)).sort();

    for (const name of files) {
        try {
            const source = sharp(path.join(PUBLIC_DIR, name), { failOn: 'none' }).rotate();
            const { width, height, orientation } = await source.metadata();
            const turned = orientation >= 5;
            const w = turned ? height : width;
            const h = turned ? width : height;
            const stem = name.replace(IMAGE_EXT, '');
            const made = [];

            for (const target of WIDTHS.filter((size) => size < w)) {
                const out = path.join(OUT_DIR, `${stem}.${target}.webp`);
                if (!fs.existsSync(out)) {
                    await source.clone().resize({ width: target }).webp({ quality: 78, effort: 5 }).toFile(out);
                }
                made.push(target);
            }
            manifest[`/${name}`] = { w, h, v: made };
        } catch (error) {
            console.warn(`skipped ${name}: ${error.message}`);
        }
    }

    fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
    // One photo per line keeps the file short and its diffs readable.
    const lines = Object.entries(manifest).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
    fs.writeFileSync(MANIFEST, `{\n${lines.join(',\n')}\n}\n`);
    console.log(`${Object.keys(manifest).length} photos listed in ${path.relative(process.cwd(), MANIFEST)}`);
};

run().catch((error) => {
    console.error(error);
    process.exit(1);
});
