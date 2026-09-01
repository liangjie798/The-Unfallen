// 生成 assets_manifest.js：递归扫描 assets/ 下全部图片，供加载界面预载。
// 用法：node _gen_asset_manifest.js（新增/删除图片后需重新运行）
var fs = require('fs');
var path = require('path');

var root = __dirname;
var assetsDir = path.join(root, 'assets');
var exts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    var fp = path.join(dir, e.name);
    if (e.isDirectory()) walk(fp, out);
    else if (exts.indexOf(path.extname(e.name).toLowerCase()) >= 0) out.push(fp);
  });
}

var files = [];
walk(assetsDir, files);
files.sort();

var rels = files.map(function (fp) { return 'assets/' + path.relative(assetsDir, fp).replace(/\\/g, '/'); });

var banner =
  '// 本文件由 _gen_asset_manifest.js 自动生成，请勿手工编辑。\n' +
  '// 图片资源有增删时，重新运行 node _gen_asset_manifest.js。\n';

var js = banner + 'window.ASSET_MANIFEST = ' + JSON.stringify(rels, null, 1) + ';\n';
fs.writeFileSync(path.join(root, 'assets_manifest.js'), js, 'utf8');

console.log('assets_manifest.js written: ' + rels.length + ' images');
if (rels.length === 0) { console.error('ERROR: no images found under assets/'); process.exit(1); }
