// Port IDs keep their original positions in Annals.river, even in book order.
(function(root){
  const route=[0,1,2,3,4,5],chapters=[4,3,2,1,0,5];
  const order=book=>book?chapters:route;
  const ref=n=>+n[4].split('.')[0];
  function step(stops,id,book){
    const list=order(book),index=list.indexOf(id),next=list[index+1],here=stops[id],there=stops[next];
    if(!there)return {index,here};
    const years=there[0]-here[0],pages=ref(there)-ref(here);
    return {index,here,next,there,up:next<id,
      delta:years?(years>0?'往后 ':'回到 ')+Math.abs(years)+' 年'+(years<0?'前':''):'同年，'+(pages>0?'后':'前')+' '+Math.abs(pages)+' 回'};
  }
  // Editors' readings follow the new order. Every quotation stays in Annals.
  const leads=[
    '夷陵归来，刘备再没有走回成都。草庐里，他曾等孔明睡醒。如今他一手掩泪，一手抓住孔明的手。',
    '想起兵去夺回荆州的人，此刻只剩百余人跟着。赵云劝刘备先去白帝城，自己再折回来接人。',
    '江上两家曾一起抵挡曹操。十一年过去，关羽要取回荆州，部下却一个个离开他，往同一座城赶。',
    '在柴桑，孔明还要说服孙权。六回后，江面上来了帆影。曹操看见黄盖的名字，先笑了。',
    '从鲁肃和孔明同舟说起。还没靠岸，鲁肃先教孔明见到孙权该怎么说。孔明说，自己已有答语。',
    '从白帝城翻过三十五回，再到建业，旧日的三家已归于晋。书翻到了最后，江水却把人送回开篇。'
  ];
  const passages={
    '01':'从托孤那双手，回看是谁把刘备送回白帝城。',
    '12':'去夷陵之前，刘备想夺回的城，就在下游。',
    '23':'把荆州的归路，再往前追到两家同舟的那一年。',
    '34':'先见来帆，再听船上那场密谈。',
    '45':'从孔明去见孙权，读到吴主出降。',
    '43':'从船上商议的几句话，读到江面的一簇帆。',
    '32':'抵挡曹操的两家，后来都想守住荆州。',
    '21':'荆州失守三年后，刘备的归路经过夷陵。',
    '10':'顺着败归的方向，回到刘备托孤之地。',
    '05':'一双手松开以后，江上又过了五十七年。'
  };
  // The Natural Earth cut includes a two-point lateral branch at the lake.
  // Keep the three continuous main-stem lines and remove duplicate joints.
  function channel(geo,places){
    const river=geo.rivers.filter(f=>/^(Chang Jiang|Yangtze)$/.test(f.properties.name))
      .flatMap(f=>f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates)
      .filter(line=>line.length>2).flat().map(([lng,lat])=>({lng,lat}))
      .filter((p,i,a)=>!i||p.lng!==a[i-1].lng||p.lat!==a[i-1].lat);
    return course(river,places);
  }
  // Both the film and the voyage measure distance along this same main stem.
  function course(river,places){
    const length=[0],berths=new Map(),lerp=(a,b,t)=>a+(b-a)*t;
    const mix=(a,b,t)=>({lng:lerp(a.lng,b.lng,t),lat:lerp(a.lat,b.lat,t)});
    const dist=(a,b)=>Math.hypot((a.lng-b.lng)*.85,a.lat-b.lat);
    for(let i=1;i<river.length;i++)length.push(length[i-1]+dist(river[i-1],river[i]));
    function at(n){
      if(n<=0)return river[0];
      const i=length.findIndex(d=>d>=n);
      return i<0?river.at(-1):mix(river[i-1],river[i],(n-length[i-1])/(length[i]-length[i-1]));
    }
    function berth(id){
      if(berths.has(id))return berths.get(id);
      const p=places[id];let best=Infinity,result;
      river.slice(1).forEach((b,j)=>{
        const a=river[j],dx=(b.lng-a.lng)*.85,dy=b.lat-a.lat;
        const t=Math.min(1,Math.max(0,((p.lng-a.lng)*.85*dx+(p.lat-a.lat)*dy)/(dx*dx+dy*dy)));
        const d=dist(mix(a,b,t),p);
        if(d<best){best=d;result=lerp(length[j],length[j+1],t)}
      });
      berths.set(id,result);return result;
    }
    function leg(a,b){
      const start=berth(a),end=berth(b),point=t=>at(lerp(start,end,t));
      function section(lo=0,hi=1){
        const from=lerp(start,end,lo),to=lerp(start,end,hi);
        const middle=river.filter((_,i)=>length[i]>Math.min(from,to)&&length[i]<Math.max(from,to));
        return [at(from),...(from<to?middle:middle.reverse()),at(to)];
      }
      const all=section().concat(places[a],places[b]);
      const span=k=>{const v=all.map(x=>x[k]);return [Math.min(...v),Math.max(...v)]};
      const [west,east]=span('lng'),[south,north]=span('lat');
      return {a,b,start,end,section,point,west,east,north,south};
    }
    return {river,berth,leg,at};
  }
  const voices=[
    ['85.16','朕與卿於患難之中，相從到今，不想於此地分別。','刘备对赵云'],
    ['84.22','陛下且入白帝城歇息，臣再引兵去救應諸將。','赵云对刘备'],
    ['76.16','眾將皆來探問家中之事。','使者出寨'],
    ['49.34','程昱觀望良久，謂操曰：「來船必詐。且休教近寨。」','程昱望江'],
    ['43.1','不須子敬叮嚀，亮自有對答之語。','孔明对鲁肃'],
    ['120.43','昔討逆壯年，以一校尉創立基業，今孫皓舉江南而棄之','孙秀退朝']
  ];
  const readings={
    '01':'托孤时，刘备还叫住了赵云。倒回上一回，这位跟了他大半辈子的人，正催他去白帝城歇一歇。那一声「歇息」，到这里听来像什么？',
    '12':'赵云说要回去接人。再往前翻，荆州城外的人也在等一个消息。赵云惦记的是诸将，诸将惦记的是谁？',
    '23':'荆州的将士围住使者，先问家里。十一年前在赤壁，众人望着一条船，程昱却看出了不同。一个消息，落在不同人心里，各有各的分量。',
    '34':'曹操听了程昱的提醒才起疑心。退回六回，鲁肃也在船上提醒孔明，孔明却说自己已有答语。两次叮咛，听的人各有什么反应？',
    '45':'孔明去江东见孙权，鲁肃惟恐他说错话。七十二年后，孙秀提起孙权的兄长孙策，痛惜他当年立下的基业。把这两段话放回江上，孙家的兴亡就有了首尾。',
    '43':'一个人嫌同船的朋友叮咛太多，一个人嫌主公醒悟太晚。六回之间，江面上两次有了不同的声音。',
    '32':'程昱看着船，急着把话告诉曹操。十一年后，关羽的部下却围着使者打听家里的消息。江面上有帆，荆州城里有家，哪一处更牵动人？',
    '21':'荆州城外，众将问的是家人。三年后，退到夷陵的刘备问起尚未脱身的将士。赵云劝他先走，自己再回去接人。',
    '10':'在夷陵，是赵云请刘备到白帝城歇息。下一回，还是这两个人，开口的换成了刘备。这一次他托赵云照看自己的孩子。',
    '05':'白帝城里，刘备告别故人。五十七年后，孙秀也在回想江东创业的人。隔着半个多世纪，两段话里各有一个「今」字。'
  };
  const api={step,order,ref,leads,passages,channel,course,voices,readings};
  if(typeof module==='object')module.exports=api;else root.Voyage=api;
})(globalThis);
