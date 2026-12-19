// Refresh only local, versioned script and stylesheet references, never data or vendor files.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const site = path.resolve(__dirname, '../site');
for (const file of ['atlas.html', 'index.html']) {
  const target = path.join(site, file);
  const before = fs.readFileSync(target, 'utf8');
  const after = before.replace(/(src|href)="([\w./-]+\.(?:js|css))\?v=[0-9a-f]+"/g, (_, attr, name) => {
    const hash = createHash('sha256').update(fs.readFileSync(path.join(site, name))).digest('hex');
    return attr + '="' + name + '?v=' + hash.slice(0, 12) + '"';
  });
  if (before !== after) fs.writeFileSync(target, after);
}
