// Editorial connections and display geometry for the atlas. Source records remain separate.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Localities=api;
})(globalThis,function(){
  const pairs={xudu:'xuchang',xuchang:'xudu',hanjin:'hanjinkou',hanjinkou:'hanjin'};
  // Two names for one crossing in the same episode. Keep old article
  // addresses while grouping the person and river directories by place.
  const canonical=id=>id==='hanjinkou'?'hanjin':id;
  const types={city:'城邑',capital:'都城',pass:'关津',region:'地域',battle:'战地',other:'古迹'};
  // Connections draw on the existing place notes and the novel's reading itineraries.
  // They are juxtaposed for reading, never treated as a travel route.
  const selections={
    hanjin:['changbanpo jiangling xiakou','从长坂折向汉津，刘备遇到关羽的船。江陵在西南，夏口在汉水下游。汉津与汉津口同读，古渡位置未定。'],
    xiakou:['hanjin chibi fankou','向西沿汉水回看汉津。沿长江往上游是赤壁，往下游是樊口。刘备到了夏口，哪一边是曹军来的方向，哪一边可以派人去见孙权？'],
    jingzhou:['yiling xiangyang chibi','西去夷陵，东望赤壁。把目光从长江移向北面的襄阳，就看见了关羽离家越来越远的方向。'],
    nanjun:['yiling xiangyang chibi','把南郡与荆州、江陵对照着读。图上三处相挨，书里有时写一郡，有时写一城。'],
    jiangling:['yiling xiangyang chibi','离开襄阳时，孔明说要取江陵为家。看一看它和襄阳之间，隔着多远。'],
    xuchang:['luoyang guandu gucheng','洛阳在西北，官渡在北。青梅煮酒之后，刘备与兄弟重逢的古城却在南边。'],
    chibi:['jingzhou chaisang jiangxia','向东看柴桑，鲁肃和孔明曾同船去见孙权。向西看荆州，江上的故事起于那封降书。'],
    baidicheng:['chengdu yiling hanzhong','东边的夷陵传来败讯，西边的成都再也没能回去。刘备最后停在了两地之间。'],
    chengdu:['hanzhong baidicheng luocheng','沿着群山向北看汉中，再向东找白帝城。刘备受贺称王和托孤的地方，都在成都之外。'],
    xiangyang:['wancheng jingzhou jiangxia','北有宛城，南有荆州。读刘备携民南下这一段，别漏看城边隔水相望的樊城。'],
    longzhong:['xinye jingzhou jiangxia','刘备从北面的新野来访。站在草庐附近往南看，孔明口中的「家」就在荆州。'],
    xinye:['wancheng xiangyang gucheng','宋忠先把降书送到宛城，回程才被关羽带到新野。再往南看，刘备将经过襄阳。'],
    guandu:['xuchang yecheng luoyang','许昌在南，邺城在北。把曹操和袁绍各自的立足之地，放回同一张图上。'],
    hanzhong:['chengdu changan qishan','北望长安，西北见祁山，向西南是成都。读北伐时，先找横在汉中和长安之间的秦岭。'],
    yiling:['baidicheng jingzhou changsha','从荆州逆江而上，先到夷陵，再到白帝城。顺着这个方向，读刘备最后一次西归。'],
    chaisang:['chibi jianye jiangxia','鲁肃从江夏带孔明到柴桑。视线往西折回赤壁，才是江面上出现帆影的地方。'],
    jianye:['hefei jingkou kuiji','北岸是合肥的方向，江边还有京口。翻到最后一回，书中的降书就交在建业。']
  };
  const rad=Math.PI/180;
  function measure(a,b){
    const dy=(b.lat-a.lat)*rad,dx=(b.lng-a.lng)*rad;
    const z=Math.sin(dy/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dx/2)**2;
    const km=12742*Math.asin(Math.sqrt(z));
    const angle=Math.atan2(dx*Math.cos((a.lat+b.lat)*rad/2),dy);
    const direction=['北','东北','东','东南','南','西南','西','西北'][(8+Math.round(angle*4/Math.PI))%8];
    return {km,direction,angle};
  }
  function create(locations,events){
    const byId=Object.fromEntries(locations.map(p=>[p.id,p]));
    const cache=new Map();
    function read(id){
      if(cache.has(id))return cache.get(id);
      const p=byId[id],pair=byId[pairs[id]];
      const list=events.filter(e=>e.locationId===id||e.locationId===pair?.id).sort((a,b)=>a.year-b.year);
      const ranked=locations.filter(t=>t!==p&&t!==pair)
        .map(t=>({p:t,...measure(p,t)})).sort((a,b)=>a.km-b.km);
      const close=ranked.filter(t=>t.km<12);
      const special=selections[id==='xudu'?'xuchang':canonical(id)];
      const nearby=special?special[0].split(' ').map(key=>ranked.find(t=>t.p.id===key)):[];
      // Prefer a spread of bearings and readable distances. Do not silently merge near points.
      if(!special){
        const pool=ranked.filter(t=>t.km>=22&&t.p.id!=='xudu'&&canonical(t.p.id)===t.p.id);
        while(nearby.length<3){
          let best,score=-Infinity;
          for(const t of pool){
            if(nearby.some(u=>measure(t.p,u.p).km<22))continue;
            const separation=Math.min(1.65,...nearby.map(u=>Math.acos(Math.cos(t.angle-u.angle))));
            const merit=separation*.78+Math.log(1+t.p.eventCount)*.31-Math.log(t.km/60)-Math.abs(Math.log(t.km/100))*.85;
            if(merit>score){best=t;score=merit}
          }
          nearby.push(best);
        }
      }
      const item={p,pair,list,nearby,close,type:types[p.type],lead:special?.[1]||p.note};
      cache.set(id,item);return item;
    }
    function search(term){
      const match=(p)=>[p.name,p.modern,...p.alias||[]].some(t=>t.includes(term));
      return locations.filter(p=>match(p)||(pairs[p.id]&&match(byId[pairs[p.id]])))
        .sort((a,b)=>Number(b.name===term)-Number(a.name===term)||Number(match(b))-Number(match(a)));
    }
    return {read,search};
  }

  // Labels are displaced, never the coordinates. Testable without a browser.
  function fit(points,frame,sizes,fallback=true){
    const {l,t,r,b}=frame,gap=5;
    const boxes=[];
    for(const [i,[x,y]] of points.entries()){
      const [width,height]=sizes[i];
      const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
      const xs=[x-width/2,x-width-9,x+9].map(left=>clamp(left,l,r-width));
      const ys=[y-height-8,y-height/2,y+8].map(top=>clamp(top,t,b-height));
      xs.push(l,r-width);ys.push(t,b-height);
      for(const box of boxes){
        xs.push(box.l-width-gap,box.r+gap);
        ys.push(box.t-height-gap,box.b+gap);
      }
      let best,cost=Infinity;
      for(const left of xs)for(const top of ys){
        const right=left+width,bottom=top+height;
        if(left<l||right>r||top<t||bottom>b)continue;
        if(boxes.some(q=>left<q.r+gap&&right>q.l-gap&&top<q.b+gap&&bottom>q.t-gap))continue;
        const covers=points.filter(([a,d])=>a>left-4&&a<right+4&&d>top-4&&d<bottom+4).length;
        const score=covers*300+Math.hypot(x-(left+width/2),y-bottom-8);
        if(score<cost){cost=score;best={l:left,t:top,r:right,b:bottom}}
      }
      if(!best){
        if(!fallback)return null;
        // Four disjoint corners remain usable even on very short screens.
        const slots=[[l,t],[r,t],[l,b],[r,b]];
        return points.map(([a,d],j)=>{
          slots.sort((u,v)=>Math.hypot(u[0]-a,u[1]-d)-Math.hypot(v[0]-a,v[1]-d));
          const [cx,cy]=slots.shift(),[w,h]=sizes[j];
          const left=cx===l?l:r-w,top=cy===t?t:b-h;
          return {l:left,t:top,r:left+w,b:top+h};
        });
      }
      boxes.push(best);
    }
    return boxes;
  }
  return {create,measure,fit,canonical};
});
