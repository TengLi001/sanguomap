// Preserve pg23950-v1 IDs, including the digitisation credit at c120-p048.
// Line breaks have no text content, so passage offsets and saved quotes survive.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Bookends=api;
})(globalThis,function(){
  const credit='c120-p048',verse='c120-p047',lyric='c001-p002';
  const edges=[
    {chapter:1,p:3,id:'c001-p003',label:'第一回',quote:'天下大勢，分久必合，合久必分'},
    {chapter:120,p:45,id:'c120-p045',label:'第一百二十回',quote:'天下大勢，合久必分，分久必合'}
  ];
  function total(ch){
    return ch.paragraphs.length-Number(ch.paragraphs.at(-1)?.id===credit);
  }
  function label(ch,id){
    return id===credit?'卷末 · 版本说明':'第'+Number(id.split('p')[1])+'/'+total(ch)+'段';
  }
  function lineBreaks(id,raw){
    if(id!==verse&&id!==lyric)return [];
    return Array.from(raw.matchAll(/[，。！？：]/g),m=>({at:m.index+1,half:m[0]==='，'})).filter(b=>b.at<raw.length);
  }
  function typeset(p,id){
    if(!p||p.classList.contains('bookVerse'))return;
    const breaks=lineBreaks(id,p.textContent);
    if(!breaks.length)return;
    p.classList.add('bookVerse');
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    const targets=[];
    let offset=0,index=0;
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      const end=offset+node.length;
      while(index<breaks.length&&breaks[index].at<=end){
        const {at,half}=breaks[index++];
        targets.push({node,local:at-offset,half});
      }
      offset=end;
    }
    for(const {node,local,half} of targets.reverse()){
      const br=document.createElement('br');
      if(half)br.className='verseCaesura';
      node.splitText(local).before(br);
    }
  }
  function version(container){
    const details=container.querySelector('.bookEnd details');
    if(!details)return;
    details.open=!details.open;
    details.querySelector('summary').focus({preventScroll:true});
    if(details.open)details.scrollIntoView({block:'nearest'});
  }
  function ending(raw,show){
    const links=edges.map((edge,i)=>'<button data-book-edge="'+i+'"><small>'+edge.label+' · 第 '+edge.p+' 段　↗</small>'+
      '<span data-original-script>'+show(edge.quote)+'</span></button>').join('');
    return '<div class="bookEnd"><div class="bookSeal" aria-hidden="true">終</div><strong>三国演义</strong>'+
      '<p class="closingNote">隔了一百一十九回，再读这两句话。</p>'+links+
      '<details><summary>版本说明　·　Project Gutenberg #23950</summary>'+
      '<p>原书的最后一联在第 47 段。旧链接中的第 48 段是电子底本的结束标记，保留在这里。</p>'+
      '<p class="editionMarker" data-original-script lang="en">'+show(raw)+'</p></details></div>';
  }
  return {credit,verse,lyric,edges,total,label,lineBreaks,typeset,ending,version};
});
