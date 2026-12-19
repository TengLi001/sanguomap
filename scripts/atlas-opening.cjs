'use strict';
// The first response can show an actual annual heading even when the map
// scripts are still in transit. The light river silhouettes share the atlas CRS.
const data=require('../site/data/atlas.json');
const rivers=require('../site/reading-region').channels(data.rivers);
const annual=require('../site/data/annual.json');
function render(html){
  const points=p=>[Math.round(250+(p.lng-111)*17),Math.round(155+(33-p.lat)*20)].join(',');
  const line=['长江','黄河','汉水','湘江','赣江','渭河','岷江'].flatMap(key=>rivers.get(key)||[])
    .map(p=>'M'+p.map(points).join(' ')).join('');
  const headings=annual.map(([,where,title])=>[where,title]);
  return html.replace(/<path id="firstRivers" d="[^"]*"/,'<path id="firstRivers" d="'+line+'"')
    .replace(/const firstYears=.*;/,'const firstYears='+JSON.stringify(headings).replaceAll('<','\\u003c')+';');
}
module.exports={render};
