import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const projectDir = process.argv[2];
if (!projectDir || !fs.existsSync(projectDir)) {
  throw new Error('Usage: node extract_bundle.mjs <project-directory> [bundle-filename]');
}

// Find the bundle file — an explicit filename argument wins, otherwise
// accept index.html, index.php, or any .html/.php in the project directory
const candidates = process.argv[3]
  ? [process.argv[3]]
  : ['index.html', 'index.php'].concat(
      fs.readdirSync(projectDir).filter(f => /\.(php|html)$/i.test(f))
    );
const bundleFile = candidates.find(f => {
  const p = path.join(projectDir, f);
  if (!fs.existsSync(p)) return false;
  const content = fs.readFileSync(p, 'utf8');
  return content.includes('__bundler/manifest');
});
if (!bundleFile) throw new Error('No Claude Design bundle found in ' + projectDir);

const bundlePath = path.join(projectDir, bundleFile);
const src = fs.readFileSync(bundlePath, 'utf8');
console.log('Bundle file:', bundleFile, '(' + (src.length / 1024).toFixed(0) + ' KB)');

// Back up the original before anything is overwritten — an extraction bug
// must not destroy the only copy of the export
const backupPath = path.join(projectDir, '_original_bundle' + path.extname(bundleFile) + '.bak');
fs.copyFileSync(bundlePath, backupPath);
console.log('Backup:', path.basename(backupPath));

// Parse manifest
const manifestMatch = src.match(/<script type="__bundler\/manifest">([\s\S]*?)<\/script>/);
if (!manifestMatch) throw new Error('No manifest found');
const manifest = JSON.parse(manifestMatch[1]);

function decode(entry) {
  const buf = Buffer.from(entry.data, 'base64');
  return entry.compressed ? zlib.gunzipSync(buf) : buf;
}

// Extract fonts (generic names — the typeface is not always Inter)
fs.mkdirSync(path.join(projectDir, 'fonts'), { recursive: true });
const uuidToFont = {};
let fontIndex = 1;
for (const [uuid, entry] of Object.entries(manifest)) {
  if (entry.type === 'font/woff2') {
    const name = `font-${fontIndex++}.woff2`;
    fs.writeFileSync(path.join(projectDir, 'fonts', name), decode(entry));
    uuidToFont[uuid] = `fonts/${name}`;
    console.log('Font:', name);
  }
}

// Parse template (it is JSON-encoded)
const templateMatch = src.match(/<script type="__bundler\/template">([\s\S]*?)<\/script>/);
if (!templateMatch) throw new Error('No template found');
let html = JSON.parse(templateMatch[1].trim());

// Replace UUID font references with relative paths
for (const [uuid, fontPath] of Object.entries(uuidToFont)) {
  html = html.split(uuid).join(fontPath);
}

// Extract <style> blocks into css/app.css
fs.mkdirSync(path.join(projectDir, 'css'), { recursive: true });
const styleBlocks = [];
html = html.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, css) => {
  styleBlocks.push(css);
  return '';
});
const css = styleBlocks.join('\n\n');
fs.writeFileSync(path.join(projectDir, 'css', 'app.css'), css);
console.log('CSS:', (css.length / 1024).toFixed(1) + ' KB');

// Strip all <script> tags (Claude Design runtime — not user content)
html = html.replace(/<script[\s\S]*?<\/script>/gi, '');

// Remove Google Fonts preconnect hints (no longer needed)
html = html.replace(/<link[^>]*fonts\.googleapis[^>]*>/gi, '');
html = html.replace(/<link[^>]*fonts\.gstatic[^>]*>/gi, '');

// Inject CSS link in <head>
html = html.replace(/<\/head>/i, '  <link rel="stylesheet" href="css/app.css">\n</head>');

// Write output — overwrite the bundle file with clean HTML
fs.writeFileSync(bundlePath, html);
console.log('Output HTML:', (html.length / 1024).toFixed(1) + ' KB');
console.log('Done. Script tags remaining:', (html.match(/<script/gi) || []).length);
