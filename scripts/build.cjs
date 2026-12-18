// Output an offline single file and, optionally, an HTTP site with cacheable textures.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const source = name => read('src/' + name);
const dist = path.join(root, 'dist');
const shaders = Object.fromEntries([
  'sphere.frag', 'eclipse.frag', 'bg.frag', 'path.vert', 'path.frag', 'particles.vert', 'particles.frag'
].map(k => [k, source(k)]));
const textures = [
  'sol', 'mer', 'ven', 'rock', 'earth', 'night', 'cloud', 'moon',
  'mars', 'jup', 'sat', 'ura', 'nep', 'sky', 'fire', 'ring'
];
const icons = read('assets/icons.json');
if (Object.keys(JSON.parse(icons)).length !== 10) throw Error('Missing navigation icons');
const app = [
  'world', 'renderer', 'camera', 'compare', 'events', 'eclipse', 'controls', 'pointer', 'app'
].map(key => source(key + '.js')).join('\n').replace('/*icons*/{}', () => icons);
new Function(app); // Parse before writing any output.

function build(online) {
  const folder = online ? path.join(dist, 'site') : dist;
  const out = path.join(folder, online ? 'index.html' : 'solar-atlas.html');
  fs.mkdirSync(online ? path.join(folder, 'assets') : folder, {recursive: true});
  const assets = {};
  for (const key of textures) {
    const ext = key === 'ring' ? 'png' : 'webp';
    const data = fs.readFileSync(path.join(root, 'assets', key + '.' + ext));
    if (online) {
      const digest = crypto.createHash('sha256').update(data).digest('hex').slice(0, 12);
      assets[key] = 'assets/' + key + '-' + digest + '.' + ext;
      fs.writeFileSync(path.join(folder, assets[key]), data);
    } else {
      assets[key] = 'data:image/' + ext + ';base64,' + data.toString('base64');
    }
  }
  const boot = "(()=>{\n'use strict';const manual=location.hash==='#frame',host=window.chrome?.webview,desktop=!!host;const assets=";
  const code = boot + JSON.stringify(assets) + ';const shaders=' + JSON.stringify(shaders) + ';\n' + app + '\n})();';
  let html = source('index.html').replace('@css@', () => source('style.css')).replace('@code@', () => code);
  if (online) {
    const home = process.env.SITE_URL || 'https://song884444.github.io/solar-atlas/';
    const base = new URL(home);
    if (!['https:', 'http:'].includes(base.protocol)) throw Error('Expected an HTTP site');
    const cover = new URL('preview.jpg', base).href;
    html = html.replace('img-src data:', "img-src 'self' data:")
      .replace('</head>', [
        '<meta name="description" content="点击行星探索太阳系。观察地球夜景、土星光环、月相与日全食，比较天体大小，查看内部构造。">',
        '<meta property="og:title" content="太阳系漫游 · Solar Atlas">',
        '<meta property="og:description" content="从太阳到海王星，开启一次互动星际旅行。">',
        '<meta property="og:image" content="' + cover + '">',
        '<meta name="theme-color" content="#040710">',
        '<link rel="icon" href="atlas.ico">',
        '<style>.downloads a{color:#f6d395;text-underline-offset:.25em}</style>',
        '</head>'
      ].join('\n'))
      .replace('<h2>资料与署名</h2>', '<h2>下载</h2><p class="downloads"><a href="https://github.com/song884444/solar-atlas/releases/latest" target="_blank" rel="noopener noreferrer">桌面版、离线版和视频</a>　·　<a href="https://github.com/song884444/solar-atlas" target="_blank" rel="noopener noreferrer">源代码</a></p><h2>资料与署名</h2>');
    fs.copyFileSync(path.join(root, 'assets/atlas.ico'), path.join(folder, 'atlas.ico'));
    fs.copyFileSync(path.join(root, 'docs/screenshots/solar-system.jpg'), path.join(folder, 'preview.jpg'));
    fs.writeFileSync(path.join(folder, '.nojekyll'), '');
  }
  if (/@css@|@code@|\/\*icons\*\/\{\}/.test(html)) throw Error('Unresolved placeholder');
  fs.writeFileSync(out, html);
  console.log('Built ' + path.relative(root, out) + ' (' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB)');
}
build(false);
if (process.argv.includes('--site')) build(true);
