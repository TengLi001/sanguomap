'use strict';
const fs=require('node:fs'),path=require('node:path');
// Readers may have the previous edition open while a fresh one is built.
// Only make a fully written file visible, on the same filesystem.
module.exports=function writeEdition(file,contents){
  const temporary=fs.mkdtempSync(path.join(path.dirname(file),'.edition-'));
  const copy=path.join(temporary,path.basename(file));
  try{
    fs.writeFileSync(copy,contents);
    fs.renameSync(copy,file);
  }finally{
    fs.rmSync(temporary,{recursive:true,force:true});
  }
};
