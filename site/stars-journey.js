// The first beat is a promise. The last one returns to the seats in the tent.
// Captions are editorial. Only a single witnessed group can produce a solid link.
(function(root){
 const script=[
  ['oath','spring','三个人，一句誓言','刘备、关羽、张飞说好，此生同尽。多年以后，他们会在哪里道别？','六年后，三人挤进了诸侯的大帐。','liu guan zhang'],
  ['seats','spring','帐中最后一个座位','刘备坐在末席，关张站在身后。席上有一人，日后会单独请他喝酒。','曹操把满帐诸侯，减到两个人。','liu cao'],
  ['wine','summer','一杯酒，两个英雄','曹操指指刘备，又指自己。刘备手里的匙箸落了地，恰好响起一声雷。','七年后，荆州的刘表也把刘备请到席间。','','rain'],
  ['screen','autumn','屏风后多了一个人','刘表想对刘备说说两个儿子的事。蔡夫人一到屏后，他低下头，话停在了半截。','说不出口的家事，会落到一位还没出山的人面前。'],
  ['welcome','autumn','两兄弟，一同出迎','襄阳城外，长子刘琦和次子刘琮一起迎接刘备。过不了多久，兄弟俩就要各自求一条出路。','刘备去隆中请来的先生，后来也替刘琦想过出路。','qi cong liu'],
  ['cottage','winter','等一个人睡醒','刘备在阶下等了半晌。十六年后，他还要把最难开口的一件事托给眼前人。','先生出山后，刘表的长子也有一事相求。'],
  ['stairs','spring','楼下的梯子不见了','刘琦撤梯求计。诸葛亮劝他远去江夏，避开家中是非。等到父亲病危，他又赶了回来。',''],
  ['waiting','autumn','一扇门，两边等','刘琦在门外大哭，没能见到父亲。刘表还在等长子来，直到咽下最后一口气。','','','','closed'],
  ['writeletter','autumn','十四岁，接下荆州','长子回了江夏。接过荆州的刘琮下定决心，写信向曹操请降。信使出了襄阳。','','','','fourteen'],
  ['receipt','autumn','这封信，曹操先读到','宛城，曹操收下降书，叫宋忠带口信回去。刘琮的叔父刘备还蒙在鼓里。',''],
  ['news','autumn','新野才知道','回程的宋忠在渡口遇到关羽。等关羽把他带到刘备面前，荆州已经许给了别人。','','','','catch'],
  ['crowd','autumn','若我走，百姓怎么办','诸葛亮劝刘备离开樊城。刘备叫人传话，愿同行的百姓都可渡江。要挡住曹操，还得有人去江东。',''],
  ['cross','autumn','同船的说客','鲁肃和诸葛亮同船东去。船还没靠岸，鲁肃先叮嘱他，见了孙权，别把曹军说得太强。','到了柴桑，鲁肃又要引他去见一位故人。'],
  ['debate','autumn','谁能说动周瑜','鲁肃把诸葛亮引到周瑜面前。三人谈到深夜，江东肯不肯与刘备联手？','三人之中，有两人要同上一条小船。'],
  ['fog','winter','一船人，两种心思','鲁肃担心曹军出寨，诸葛亮却请他安心喝酒。隔着江雾，曹操也听到了鼓声。','雾中鲁肃担心的那个人，正等着周瑜。','','rain'],
  ['wake','winter','雾散，江面红了','周瑜的船到了江心。赤壁这一夜之后，他和诸葛亮还要为荆州各费心思。','两年后，周瑜最后喊出的还是孔明的名字。','','fire'],
  ['baqiu','autumn','最后留下一封信','周瑜临终长叹。写给孙权的信里，他把自己的位置留给当年引孔明来见他的鲁肃。','信还在路上，荆州有人猜到了信里的名字。','','','legacy'],
  ['watch','autumn','隔江猜中一个名字','周瑜死后谁来领兵？刘备一问，诸葛亮便答，必是鲁肃。当年把他领进门的人，如今要守住江东。',''],
  ['sealjing','summer','印还没有放下','诸葛亮要入蜀，关羽伸出双手接印。诸葛亮还有八个字要他记住。北拒曹操，东和孙权。','东边那位盟友，很快派来了诸葛亮的亲哥哥。','','','letter'],
  ['intheinn','spring','哥哥来访，弟弟不请他回家','诸葛亮把哥哥接到宾馆。诸葛瑾一见面就哭了。孙权扣住他一家老小，等他来讨荆州。','兄弟没能谈妥的事，鲁肃要摆一席酒再谈。'],
  ['pavilion','summer','桃园里的人又来了','鲁肃请关羽赴宴，席间索还荆州。当年促成同盟的人，如今得替江东把话挑明。','四年后，陆口又来了一位客人，这次是来探病的。'],
  ['ill','autumn','来探病的人','陆逊夜里到陆口看吕蒙。面前的人毫无病色。这位来客，恰好猜中了主人为何称病。',''],
  ['relay','autumn','第三次荐人','孙权问吕蒙，周瑜荐了鲁肃，鲁肃又荐了你。如今陆口要换人，你举荐谁？',''],
  ['young','autumn','偏要一个生面孔','吕蒙看中陆逊名声未显，关羽对他戒心轻。孙权让陆逊接任陆口，年轻人先谦称自己年幼。','关羽的目光仍在北边的樊城。'],
  ['courtesy','autumn','隔阵先问故人','关羽唤了一声徐公明。徐晃欠身问候，叙过旧，仍得替曹操解樊城之围。','回到荆州，等关羽使者的却是吕蒙。'],
  ['homemail','autumn','城里的人托一句平安','荆州已换了主人。吕蒙让关羽的使者进城，出征将士的家人纷纷赶来，请他捎一封家书。',''],
  ['lettersback','autumn','将士先想到了家','使者回营，把信一封封分下去。听说家里平安，众人喜出望外，再没有心思留在军中。',''],
  ['smallcity','winter','儿子替父亲找一座城','人越走越少。关平在夜里接应父亲，劝他先去麦城。城虽小，总还能等一等援兵。',''],
  ['escort','winter','我送你出城','廖化愿去上庸求援，关平答应送他出围。关羽当即写好书信，交给廖化藏在身上。','送走廖化，关平又回到了父亲身边。'],
  ['followfather','winter','天亮前，他又折返','父亲被擒的消息传来，关平立刻回身去救。天亮时，父子两人的消息一同送到孙权那里。',''],
  ['autumn','winter','桃园，第一颗星落了','关羽父子遇害。许多年前站在刘备身后的两个人，只剩下一个。','远在阆中，张飞夜夜思念二哥。'],
  ['night','summer','又空了一个位置','张飞也没能等到兄弟重聚。桃园那天说要同去的三个人，如今只剩刘备。','桃园的三个人只剩刘备，帐外却来了两个白袍少年。'],
  ['brothersagain','summer','张苞大了一岁','父亲们的誓约，儿子又许了一遍。刘备问过年纪，叫关兴拜张苞为兄。两人在帐前折箭立誓。',''],
  ['nephews','summer','这一声贤侄','到了夷陵，刘备把关兴、张苞一同叫到面前，请他们去接应黄忠。这次两个人一起出发。',''],
  ['command','summer','当年探病的年轻人','江东要迎战刘备，孙权又叫来陆逊。三年前接手陆口的年轻人，如今要接过大都督之任。','夷陵之后，刘备退到白帝城，等候一位老朋友。'],
  ['trust','spring','十六年后，再握一次手','当年是刘备在草庐外等候。如今诸葛亮跪在榻前，刘备将儿子托付给他。','手松开了，桃园那句话还在。'],
  ['echo','spring','桃花又开了','三颗星，落在三处。那年一同许下的誓言，终究没能照着原话兑现。','接过托付的诸葛亮，也在寻找一个人。'],
  ['phoenix','spring','今遇伯约，吾愿足矣','诸葛亮终于等到姜维。这一声伯约，替六年后榻前的告别埋下了伏笔。','又是病榻，这一回换了托付的人。'],
  ['pages','autumn','二十四篇，交到你手里','诸葛亮把平生所学写成二十四篇。姜维从他手中接过的，还有未走完的路。','帐外起风了。'],
  ['wind','autumn','五丈原，天低了一寸','将士近前看时，诸葛亮已经离世。人声歇了，山脚下的水还在流。','二十九年后，接书的那个人还在守蜀。'],
  ['late','winter','伯约，何迟也','蜀汉已降。又有人叫他伯约。这一声从魏将钟会口中传来，姜维听罢，落下泪来。','短暂的联手，把两个人带到同一座城。'],
  ['fall','winter','同在成都，先后离去','钟会、姜维先后身亡。蜀地的故事收了尾，江东还有一席，留给孙权的孙子。','十六年过去，轮到孙皓出城。','wei'],
  ['loose','spring','为他松绑','孙皓走到王濬军前。王濬替他解开绳索，烧掉棺木，仍以王礼相待。','洛阳还有一个座位，等了他许多年。'],
  ['chair','spring','天下只剩一席','司马炎说，这个位子留给你很久了。孙皓答，我在南方也给你留了一个。','还记得大帐里坐在末席的那个人吗？']
 ];
 const legacy=typeof module==='object'?require('./stars-inheritance'):root.StarInheritance;
 // The text reports the death after the fact in these passages. Keep the
 // scene in the reading sequence, without adding a stop to the person's map.
 const reported=g=>g.kind==='death'&&(g.place?.includes('追叙')||g.ref==='33.28'||g.ref==='117.15');
 const physical=g=>['meet','solo','death'].includes(g.kind)&&!reported(g);
 function geography(events,locations){
  const byEvent=new Map(events.map(e=>[e.id,e.locationId])),places=new Map(locations.map(p=>[p.id,p]));
  const named=locations.filter(p=>p.name.length>=2).sort((a,b)=>b.name.length-a.name.length);
  return (scene,g)=>{
   const site=g.place.split(' · ')[0].replace(/(?:一带|途中)$/,'');
   const exact=physical(g)&&!g.place.includes('据纪事')&&named.find(p=>site===p.name||site===p.name+'外'||site===p.name+'城外'||site===p.name+'城');
   return {city:exact||places.get(byEvent.get(scene.event)),approx:!exact};
  };
 }
 function create(model,events,locations){
  const locate=geography(events,locations);
  const tracks=new Map(),cities=new Map();
  function frame(scene,g,order){
   const {city,approx}=locate(scene,g);
   const seed=order+1,season=['spring','summer','autumn','winter'][seed%4];
   return {scene,g,city,approx,seed,season,tiers:city.type==='capital'?4:1+seed%3,meet:g.kind==='meet',
    fall:g.kind==='death'?.58:null,ids:g.ids.slice(0,3),title:scene.title,line:scene.note,bridge:'',seconds:Math.max(8,Math.ceil(scene.note.length/6))};
  }
  const frames=[];
  for(const s of model.scenes)for(const g of s.groups){
   const c=frame(s,g,frames.length);frames.push(c);
   if(!physical(g))continue;
   if(!cities.has(c.city.id))cities.set(c.city.id,[]);
   cities.get(c.city.id).push(c);
   for(const id of g.ids){
    if(!tracks.has(id))tracks.set(id,[]);
    tracks.get(id).push(c);
   }
  }
  const main=script.map(([key,season,title,line,bridge,ids,weather,more],i)=>{
   const f=frames.find(c=>c.scene.id===key&&(!ids||ids.split(' ').every(k=>c.g.ids.includes(k))));
   return {...f,title,line,bridge,season,weather,more,ids:ids?ids.split(' '):f.ids,seconds:f.fall?10:9,
    seed:frames.length+i+1,drum:key==='fog'||weather==='fire',notes:[[0,4,5,7,4],[4,5,3,1,0],[2,4,7,6,4],[7,5,4,1,0]][i%4]};
  });
  function track(id){
   return (tracks.get(id)||[]).map(f=>({...f,ids:[id,...f.g.ids.filter(other=>other!==id)].slice(0,3)}));
  }
  const book={main,track,cities,frames};
  legacy.enrich(book,model);
  return book;
 }
 const api={create,physical,reported,geography};
 if(typeof module==='object')module.exports=api;else root.StarJourney=api;
})(globalThis);
