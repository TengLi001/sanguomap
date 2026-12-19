// Choices and resources always come from replaying the original engine.
// A shared cart contains its shape and cargo only, never decisions or storage.
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./engine'):root.CartGame);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CartRoad=api;
})(globalThis,function(E){
  const names=['村外泥坡','断沟边','借宿村舍'];
  const cargo=['grain','water','quilt','shoes','rope','tools','token','salt','lamp'];
  function pack(s){
    return s.placements.map(p=>[cargo.indexOf(p.id),p.row,p.col,p.rotation].join('')).join('')||'empty';
  }
  function unpack(weather,code){
    if(!Object.hasOwn(E.WEATHER,weather)||typeof code!=='string')return null;
    if(code==='empty')return E.create(weather);
    if(!/^(?:[0-8][0-3]{3}){1,9}$/.test(code))return null;
    try{
      let s=E.create(weather);
      for(let i=0;i<code.length;i+=4)
        s=E.place(s,cargo[code[i]],Number(code[i+1]),Number(code[i+2]),Number(code[i+3]));
      return s;
    }catch{return null}
  }
  function rewind(s,index){
    if(!s.ending||!Number.isInteger(index)||index<0||index>=s.log.length)throw Error('还没有走到这一程。');
    return E.restore({...E.save(s),choices:s.choices.slice(0,index)});
  }
  function companion(s){
    if(s.flags.rescued)return '沟边那位老妇脱下失而复得的鞋，挨着阿禾的小鞋摆好，一大一小，鞋尖都朝着门。';
    if(s.flags.shared)return '修篱笆的人托人捎来一句话，沟边的老妇已经过了沟。阿禾松开了一直捏着的衣角。';
    if(s.flags.reported)return '阿禾问，路口的人找着那位婆婆了吗？你还不知道。过了一会儿，她又朝外面看了一眼。';
    return '';
  }
  function words(s){
    const {id}=s.ending, has=item=>s.placements.some(p=>p.id===item);
    if(id==='pause'){
      const missing=s.log.reduce((a,r)=>a+r.missing,0);
      const detail=missing?'这一程缺了 '+missing+' 份粮水，额外耗去 '+(2*missing)+' 点精力。':'粮水没有短缺，推车和赶路耗尽了力气。';
      return {text:'你停下小车，去敲最近的一扇门。娘接过车把，让你先坐到门槛上。你才发觉，松了手，指头还弯着。'+
        (s.flags.rescued?'从沟边扶过来的老妇，伸手替你揉了揉掌心。':s.flags.family?'门内传来姨母喊娘的声音。':companion(s)),tip:detail};
    }
    const stop={
      family:'门上的刻痕和木牌严丝合缝。姨母开门。娘站了好久，问的却是「你家那棵枣树，还结果吗？」',
      barter:'盐包和粮食换来一领草席。娘把四角抻平，替你们把湿衣裳搭在车辕上。',
      repair:'门闩推过去，咔哒一声，风小了。主人抱来一床旧被。你把工具收回车上，一件一件摸过。',
      light:'灯照见看门人的手，他往背风处一指。阿禾先钻进棚里，回过头来喊娘。',
      shed:'你把车靠在路边的空棚里。娘挪开一个木箱子，露出一小块干地。'
    }[s.choices[2]];
    const cold=s.weather==='rain'&&!s.flags.warm&&!has('quilt');
    const night=cold?'雨气从袖口钻进来，娘把外衣往你们身上又拉了一拉。':
      id==='tired'?'娘叫你喝口水。你已经靠着车睡着了。':
      s.flags.family?'那块旧木牌，终于有了放回桌上的地方。':
      has('quilt')?(s.weather==='rain'?'薄被晒得不透，好在还有一面是干的。':'阿禾把薄被折了两折，垫在娘的膝下。'):'车终于停住了。';
    const tip=cold?'雨夜虽有落脚处，还得想办法取暖。薄被、修门换来的旧被或一领草席都能派上用场。':
      s.flags.rescued?(has('rope')?'长绳帮你把人接过了沟，省下力气赶最后一程。':'没带长绳，光下沟接人就用了 3 点精力。'):
      s.flags.shared?'你把一份粮留在沟边，又请来修篱笆的人帮忙。':
      s.flags.family?'旧木牌占了两格，换来一扇认得的门。':
      '同一车家当，回到路上换一处决定，看看这一夜有什么不同。';
    return {text:stop+night+companion(s),tip};
  }
  function compare(old,s){
    if(!old?.ending||!s?.ending||old.weather!==s.weather||pack(old)!==pack(s))return null;
    const index=s.choices.findIndex((c,i)=>old.choices[i]!==c);
    if(index<0||!old.log[index])return null;
    return {index,name:names[index],before:old.log[index].choice,now:s.log[index].choice,
      oldTitle:old.ending.title,title:s.ending.title,oldEnergy:Math.max(0,old.energy),energy:Math.max(0,s.energy)};
  }
  return {names,pack,unpack,rewind,words,compare};
});
