// Single-file, network-independent study copy, using the same data and rendering code.
const writeEdition=require('./scripts/atomic-build.cjs');
const fs=require('node:fs'),path=require('node:path');
const root=__dirname;
require('./build-jingzhou.cjs');
const read=(name,encoding='utf8')=>fs.readFileSync(path.join(root,'site',name),encoding);
const jz=fs.readFileSync(path.join(root,'artifacts/jingzhou-offline.html'),'utf8');
// Keep notices with the portable file, including the electronic edition's terms.
const source = read('data/reading/source.txt');
const end = source.indexOf('*** END OF THE PROJECT GUTENBERG EBOOK');
if (end < 0) throw new Error('Missing source license');
const notices = ['../LICENSE','vendor/mashanzheng/OFL.txt',
  'dream/OFL.txt','vendor/opencc/LICENSE','vendor/opencc/THIRD_PARTY_LICENSES.md',
  'vendor/opencc/Apache-2.0.txt'].map(name=>read(name))
  .concat(source.slice(end)).join('\n\n');
const archive={notices,jz,pics:{},credits:read('vendor/mashanzheng/OFL.txt')};
for(const key of ['jieting','riverwatch','xicheng','watercamp','study','baidi-fair','jianye-lane','farewell','grove','snow','springlight','spring','dusk','plums','scroll','crossing','king','delivery','news','depart','mist','letter','oldfriend','city']){
  archive.pics[key]='data:image/webp;base64,'+read('images/'+(key==='city'?'jingzhou/':'atlas/')+key+'.webp','base64');
}
for(const key of ['road','camp','outside'])archive.pics[key]='data:image/webp;base64,'+read('images/jingzhou/'+key+'.webp','base64');
for(const key of ['atlas','territory_gis','annual','reading/event-links','reading/index',...Array.from({length:120},(_,i)=>'reading/'+String(i+1).padStart(3,'0'))]){
  archive[key]=JSON.parse(read('data/'+key+'.json'));
}
archive.dream=require('./creative/embed-dream.cjs')(read);
archive.landscape={};
for(const name of [0,1,2,3,4,5,6,7,8,"relief","river"]) archive.landscape[name]="data:image/webp;base64,"+read("images/landscape/"+name+".webp","base64");
const css=['atlas','frontispiece','interludes','river-plate','geo-sketch','water-run','oars','qin','quest','localities','duet','stars','stars-duet','stars-reel','stars-resonance','stars-tide','people','reading-room','visits','riddle','river','homes','bookends','notebook','access','river-scroll','atlas-choices','year-group','year-map','pair-reading','book-stars','chronicle'].map(name=>read(name+'.css')).join('\n').replaceAll('vendor/mashanzheng/atlas.ttf','data:font/ttf;base64,'+read('vendor/mashanzheng/atlas.ttf','base64'));
const html=read('atlas.html').replace(/\?v=[0-9a-f]+/g,'')
  .replace('<link rel="stylesheet" href="atlas.css">',()=>'<style>'+css+'</style>')
  .replace(/<link rel="stylesheet" href="(frontispiece|interludes|river-plate|geo-sketch|water-run|oars|qin|quest|localities|duet|stars|stars-duet|stars-reel|stars-resonance|stars-tide|people|reading-room|visits|riddle|river|homes|bookends|notebook|access|river-scroll|atlas-choices|year-group|year-map|pair-reading|book-stars|chronicle).css">/g,'')
  .replace('href="./#view=home"','href="#world=208"')
  .replace(/<script src="(.*?)"><\/script>/g,(_,name)=>{
    const prelude=name==='activity.js'?'<script>window.Folio='+JSON.stringify(archive).replaceAll('<','\\u003c')+'</script>':'';
    return prelude+'<script>'+read(name).replace(/<\/script/gi,'<\\/script')+'</script>';
  });
writeEdition(path.join(root,'artifacts/sanguo-atlas.html'),html);


writeEdition(path.join(root,'artifacts/sanguomap.html'),html.replace('<body>','<body data-portable>'));
