// Every job has a small set of legal crossings. Search only after the day ends,
// so the reader can first discover conflicts and make their own trade-offs.
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./engine'):root.FerryGame);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.FerryPlanner=api;
})(globalThis,function(E){
  const side=turn=>turn%2?'W':'E';
  const eligible=j=>E.CAP.flatMap((cap,i)=>cap>=j.size&&side(i+1)===j.bank&&i+1>=j.ready&&i+1<=j.due?[i+1]:[]);
  const loadSize=ids=>ids.reduce((n,id)=>n+E.job(id).size,0);
  const finalCall=s=>E.JOBS.filter(j=>E.status(s,j)==='候船'&&j.due===s.turn&&!s.load.includes(j.id));
  function rewind(s,turn){
    if(!s.ending||!Number.isInteger(turn)||turn<1||turn>s.manifest.length)throw Error('这一班还没有走完');
    return E.restore({version:s.version,manifest:s.manifest.slice(0,turn-1),load:s.manifest[turn-1]});
  }
  function possible(fixed){
    const delivered=new Set(fixed.flat());
    const pending=E.JOBS.filter(j=>!delivered.has(j.id)).map(j=>({size:j.size,
      turns:eligible(j).filter(i=>i>fixed.length)})).sort((a,b)=>a.turns.length-b.turns.length||b.size-a.size);
    const capacity=[...E.CAP];
    function place(index){
      if(index===pending.length)return true;
      const {size,turns}=pending[index];
      for(const n of turns){
        if(capacity[n-1]<size)continue;
        capacity[n-1]-=size;
        if(place(index+1))return true;
        capacity[n-1]+=size;
      }
      return false;
    }
    return place(0);
  }
  function review(s){
    if(!s.ending)return null;
    if(!s.missed.length){
      const tools=s.manifest.findIndex(ids=>ids.includes('tools'))+1;
      return {turn:2,heading:'八件都过了河，还有第二种排法吗？',text:'你把修车工具放在第 '+tools+' 班。若把它换到第 '+
        (tools===2?4:2)+' 班，还能让每件托付都赶上吗？'};
    }
    let turn=1;
    while(turn<6&&possible(s.manifest.slice(0,turn)))turn++;
    const fixed=s.manifest.slice(0,turn).flat();
    const left=E.JOBS.filter(j=>j.bank===side(turn)&&!fixed.includes(j.id));
    const counts=left.reduce((n,j)=>n+j.size,0);
    const space=E.CAP.reduce((n,c,i)=>n+(i+1>turn&&side(i+1)===side(turn)?c:0),0);
    const late=left.find(j=>j.due===turn);
    const detail=late?late.name+'最晚只能搭第 '+turn+' 班。':
      counts>space?'这一班开走后，'+(side(turn)==='W'?'西':'东')+'岸还有 '+counts+' 格的托付，之后的船却只剩 '+space+' 格。':
      '托付不能拆开运。看看后来上船的那一件，能否提前一班带走。';
    return {turn,heading:'从第 '+turn+' 班重排，还能接齐八件',text:detail};
  }
  return {eligible,loadSize,finalCall,rewind,possible,review};
});
