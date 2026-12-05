import sharp from "sharp";
const [out, cols, W, H, ...files] = process.argv.slice(2);
const c = +cols, rows = Math.ceil(files.length / c);
const comps = await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(+W, +H).toBuffer(), left: (i % c) * (+W + 6), top: Math.floor(i / c) * (+H + 6) })));
await sharp({ create: { width: c * (+W + 6), height: rows * (+H + 6), channels: 3, background: "#ff00ff" } }).composite(comps).png().toFile(out);
