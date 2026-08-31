var fs = require('fs');
var path = require('path');
var root = 'g:/10 Day/waishi-game';
var files = ['game.js', 'stories_part1.js', 'stories_part2.js', 'stories_part3.js', 'stories_part4.js', 'index.html'];
var missing = {};
var re = /['"]((?:assets)\/[^'"]+?\.(?:jpg|jpeg|png|webp|gif))['"]/g;
files.forEach(function (f) {
  var fp = path.join(root, f);
  if (!fs.existsSync(fp)) return;
  var c = fs.readFileSync(fp, 'utf8');
  var m;
  while ((m = re.exec(c))) {
    var rel = m[1];
    if (!fs.existsSync(path.join(root, rel))) {
      missing[rel] = missing[rel] || [];
      if (missing[rel].indexOf(f) === -1) missing[rel].push(f);
    }
  }
});
var keys = Object.keys(missing);
if (!keys.length) { console.log('ALL-ASSETS-OK'); }
else {
  keys.sort().forEach(function (k) {
    console.log('MISSING: ' + k + '  <- ' + missing[k].join(', '));
  });
}
