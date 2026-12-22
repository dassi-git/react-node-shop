// srcset/sizes for photos that have smaller WebP copies in server/public/variants
// (made by server/scripts/imageVariants.js). A photo without copies, such as a new
// upload, gets nothing extra and keeps loading its original.
import variants from './imageVariants.json';

const base = process.env.REACT_APP_API_URL ?? 'http://localhost:8888';

// encodeURI leaves commas alone, but a comma would split a srcset entry.
const toUrl = (path) => encodeURI(`${base}${path}`).replace(/,/g, '%2C');

export const responsiveProps = (path, sizes) => {
    if (!path || /^https?:/i.test(path)) return {};
    const key = path.startsWith('/') ? path : `/${path}`;
    const entry = variants[key];
    if (!entry || !entry.v.length) return {};
    const stem = key.replace(/\.(jpe?g|png)$/i, '');
    const srcSet = [
        ...entry.v.map((width) => `${toUrl(`/variants${stem}.${width}.webp`)} ${width}w`),
        `${toUrl(key)} ${entry.w}w`,
    ].join(', ');
    return { srcSet, sizes };
};
