// Self-contained reading copy. The live atlas and full-book links stay in site/.
const writeEdition=require('./scripts/atomic-build.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { scenes, sources } = require('./site/jingzhou-data.js');
const read = (name, format='utf8') => fs.readFileSync(path.join(__dirname,'site',name),format);
const bundle = { pictures:{}, books:{} };
for (const {id} of scenes)
  bundle.pictures[id] = 'data:image/webp;base64,' + read('images/jingzhou/'+id+'.webp','base64');
for (const [id] of Object.values(sources)) {
  const ch = id.slice(1,4);
  bundle.books[ch] ??= JSON.parse(read('data/reading/'+ch+'.json'));
}
const licenses = ['mashanzheng/OFL.txt','opencc/LICENSE','opencc/THIRD_PARTY_LICENSES.md','opencc/Apache-2.0.txt']
  .map(name=>read('vendor/'+name)).join('\n');
const css = read('jingzhou.css').replace('vendor/mashanzheng/jingzhou.ttf','data:font/ttf;base64,'+read('vendor/mashanzheng/jingzhou.ttf','base64'));
const code = ['vendor/opencc/reader.js','reader-script.js','jingzhou-data.js','jingzhou.js']
  .map(name=>'<script>'+read(name).replace(/<\/script/gi,'<\\/script')+'</script>').join('\n');
const html = read('jingzhou.html')
  .replace(/  <link rel="preload"[\s\S]*?<\/head>/,()=>'<style>'+css+'</style>\n</head>')
  .replace('src="images/jingzhou/city.webp"','')
  .replace('href="./#view=home"','href="#at=city"')
  .replace(/<noscript>.*?<\/noscript>/,'<noscript>请开启 JavaScript 阅读本篇。</noscript>')
  .replace('</body>',()=>'<script type="application/json" id="licenses">'+JSON.stringify(licenses).replaceAll('<','\\u003c')+'</script>\n<script>window.JingzhouBundle='+JSON.stringify(bundle).replaceAll('<','\\u003c')+';</script>\n'+code+'\n</body>');
fs.mkdirSync(path.join(__dirname,'artifacts'),{recursive:true});
writeEdition(path.join(__dirname,'artifacts/jingzhou-offline.html'),html);
