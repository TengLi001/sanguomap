// Only unpacked in a same-origin srcdoc after the reader opens the film.
module.exports=function embedDream(read){
  const file=(name,enc)=>read('dream/'+name,enc);
  const css=file('dream.css').replace(/url\(([^)]+\.ttf)\)/g,(_,font)=>'url(data:font/ttf;base64,'+file(font,'base64')+')');
  function script(name){
    if(name==='world-data.js'){
      const world=JSON.parse(file(name).trim().slice('window.World='.length,-1));
      delete world.relief;
      return 'window.World='+JSON.stringify(world)+';World.relief=parent.Folio.landscape.relief;';
    }
    if(name==='../voyage.js')return 'window.Voyage=parent.Voyage;';
    return file(name).replace(/<\/script/gi,'<\\/script');
  }
  return file('index.html').replace(/\?v=[0-9a-f]+/g,'')
    .replace('<link rel="stylesheet" href="dream.css">',()=>'<style>'+css+'</style>')
    .replace(/<script src="(.*?)"><\/script>/g,(_,name)=>'<script>'+script(name)+'</script>')
    .replace(/href="([^"]*OFL.txt)"/g,(_,name)=>'download="OFL.txt" href="data:text/plain;base64,'+file(name,'base64')+'"');
};
