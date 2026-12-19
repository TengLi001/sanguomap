'use strict';
// The original table mostly mapped each unit to itself. Keep the exceptions
// for older or revised art, while shipping only files present in this edition.
const fs=require('node:fs'),path=require('node:path');
const aliases=require('../creative/story-filenames.json');
const guides=require('../site/story-scenes');
const units=guides.groups.flatMap(group=>group.units.map(u=>u.id));
function catalog(files){
  const result={};
  for(const id of units){
    const filename=aliases[id]||id;
    if(files.has(filename+'-v1.webp'))result[id]=filename;
  }
  return result;
}
function render(source,files){
  const match=/^  const illustrations = .*;$/m;
  if(!match.test(source))throw Error('Story image table not found');
  return source.replace(match,'  const illustrations = '+JSON.stringify(catalog(files))+';');
}
function sync(site){
  const file=path.join(site,'story-guide.js');
  const source=fs.readFileSync(file,'utf8');
  const updated=render(source,new Set(fs.readdirSync(path.join(site,'images/story'))));
  if(updated!==source)fs.writeFileSync(file,updated);
}
module.exports={catalog,render,sync};
