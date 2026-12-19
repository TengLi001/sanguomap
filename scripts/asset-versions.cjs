// Refresh the local image inventory, then version script and stylesheet references.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const site = path.resolve(__dirname, '../site');
require('./story-pictures.cjs').sync(site);
for (const file of fs.readdirSync(site, {recursive: true}).filter(name => name.endsWith('.html'))) {
  const target = path.join(site, file);
  const before = fs.readFileSync(target, 'utf8');
  const source = file === 'atlas.html' ? require('./atlas-opening.cjs').render(before) : before;
  const after = source.replace(/(src|href)="([\w./-]+\.(?:js|css))\?v=[0-9a-f]+"/g, (_, attr, name) => {
    const hash = createHash('sha256').update(fs.readFileSync(path.resolve(path.dirname(target), name))).digest('hex');
    return attr + '="' + name + '?v=' + hash.slice(0, 12) + '"';
  });
  if (before !== after) fs.writeFileSync(target, after);
}
