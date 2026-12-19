// Four small close-reading puzzles. Every candidate, including a red herring,
// is a literal excerpt. Only the question and feedback are editorial.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Proofs=api;
})(globalThis,function(){
  const cases=[
    {id:'fire',art:'mist',title:'帆影里的破绽',place:'赤壁',year:208,
      prompt:'船还没靠岸。程昱怀疑来的不是粮船。他能拿哪两句作证？',
      clues:[
        ['49.33','內中有大旗，上書先鋒黃蓋名字。','旗号表明来船打的是谁的名义，看不出船舱里装了什么。'],
        ['49.34','今觀來船，輕而且浮','程昱看到的是船身轻浮。'],
        ['49.34','今夜東南風甚緊','风向关系到一旦有诈，曹营会多危险。它没有说明船载多重。'],
        ['49.34','糧在船中，船必穩重。','这是程昱判断粮船的前提。'],
        ['49.33','公覆來降，此天助我也！','这是曹操见旗后的判断，船还没到。']
      ],key:[3,1],ref:'49.34',
      after:'曹操读旗，程昱看船。把「稳重」与「轻浮」放在一起，程昱就有了拦船的理由。直到下一段，火才真正烧起来。'},
    {id:'gate',art:'camp',title:'南郡为何有隙',place:'南郡',year:209,
      prompt:'赵云能抢先入城，城内外各有一个缺口。找出两句，说明为何守军薄弱、败兵又没有回援。',
      clues:[
        ['51.29','只留陳矯領些少軍士守城','城里留下的守军很少。'],
        ['51.28','今眾將皆已挂孝舉哀。','这是来降军士的说辞。它能引曹仁出兵，交代不了城里留下多少人。'],
        ['51.29','來到寨門，不見一人','曹仁看到的是吴军营寨，别把寨门当作南郡城门。'],
        ['51.30','吳軍趕了一程，自回。','这里写的是追兵返回，没说曹仁逃向何处。'],
        ['51.30','曹仁不敢回南郡，逕投襄陽大路而行。','败兵朝襄阳去了，没有回城增援。']
      ],key:[0,4],ref:'51.31',
      after:'少兵守城，主将又向别处败走。小说把空隙留给了赵云。若想知道图上为何仍标孙氏，看看《周瑜传》怎样写他的驻地。'},
    {id:'mail',art:'city',title:'一封信，两种心情',place:'荆州',year:219,
      prompt:'同一个使者回来，关羽与将领们听到家中消息后各是什么反应？找出两句直接写心情的文字。',
      clues:[
        ['76.15','設宴款待，送歸館驛安歇。','设宴的是吕蒙，写的是使者在城中受到的礼遇。'],
        ['76.16','眾將皆來探問家中之事。','这是来问消息，还没写听完之后的反应。'],
        ['76.16','各將欣喜，皆無戰心。','家里无事，将领们欣喜之下已经无心作战。'],
        ['76.16','公大怒曰：「此奸賊之計也！我生不能殺此賊，死必殺之，以雪我恨！」','关羽听见家眷安好，反而认定这是对方的计策。'],
        ['76.15','皆言家門無恙，衣食不缺。','这是家眷托使者捎来的话。要找的反应发生在军营。']
      ],key:[3,2],ref:'76.16',
      after:'关羽听出用兵的计谋，将领听到的是亲人平安。城里送出的消息相同，到了营中却成了两种心情。'},
    {id:'hill',art:'road',title:'城门的两面',place:'下邳',year:200,
      prompt:'关羽在城外，曹操在城内。找出两处关节，解释关羽怎样被切断归路、曹军又怎样进城。',
      clues:[
        ['25.3','關公於山上遙望下邳城中火光沖天','看见火光时，城门已经开了。这是结果。'],
        ['25.3','詐降兵卒偷開城門','里面有人开门，曹军得以入城。'],
        ['25.2','惇即使人於城下辱罵。','这是引关羽出城的一步。追出去之后，是谁截断了归路？'],
        ['25.2','惇且戰且走。','夏侯惇边战边退，把关羽引得更远。退路还没有封住。'],
        ['25.2','左有徐晃，右有許褚，兩隊軍截住去路。','归路上两队军夹击，关羽回不了城。']
      ],key:[4,1],ref:'25.3',
      after:'城外有人截，城内有人接。把这两处连起来，再回看本回开头，程昱的安排已经写得分明。'}
  ];
  const reverse={
    fire:{notes:['军报看见的是黄盖的旗号。','轻浮是程昱观察到的船身状态，没有表明来者身份。','风能助火，不能代表来人心意。','这是判断载重的经验，曹操此时看的是旗。','「来降」正是曹操见旗之后的判断。'],title:'曹操读到了什么',prompt:'这次站在曹操身边。选出船上标明来者身份的物件，以及曹操据此说出的判断。',key:[0,4],
      after:'黄盖的名字是真的，降意却是假的。曹操把旗上所见，当成了自己一直在等的消息。'},
    gate:{notes:['留守多少人，是曹仁作的安排。','降卒用举哀作证，让曹仁相信周瑜已死。','到了寨门却无人，曹仁这才警觉。','吴军追出时，曹仁已经知道中计。','这是中计之后的去向。'],title:'一座空营',prompt:'退回曹仁劫寨前后。降卒用什么消息诱他出城？进寨时，他看见什么才发觉中计？',key:[1,2],
      after:'先传举哀，再露空寨。前一句让他想去劫寨，后一句让他知道该退了。'},
    mail:{notes:['设宴的是吕蒙，家眷还没有开口。','将领们自己来探问家里的情形。','这是听完口信后的心情。','这是关羽听到消息后的判断。','家眷最想捎去的正是这句平安。'],title:'使者的两头',prompt:'顺着使者走。先找城中家眷托他带回的口信，再找他刚出营寨时众将在做什么。',key:[4,1],
      after:'带信的人刚被关羽喝退，就被将领围住。关羽可以让使者离开自己，却拦不住大家探问家中消息。'},
    hill:{notes:['城中起火时，关羽已经在山上。','偷开城门的是城内的诈降兵。','辱骂激得关羽亲自出城。','边战边退，引得关羽不断追赶。','拦截发生在关羽回程，另有两队人马。'],title:'引蛇出城',prompt:'夏侯惇怎样把关羽引远？选出他在城下激将和交手后诱追的两步。',key:[2,3],
      after:'在城下先激他出来，等他出来再边打边退。关羽想到下邳有失时，已追出去约二十里。'}
  };
  function state(id,code=''){
    const base=cases.find(x=>x.id===id);
    const flip=code.startsWith('b');
    const item=base&&flip?{...base,...reverse[id],flip:true}:base;
    if(!item)return null;
    const match=/^b?([0-4])([0-4]{0,2})(r?)$/.exec(code);
    if(!match||new Set(match[2]).size!==match[2].length)return {item,offset:0,picks:[],checked:false};
    return {item,offset:+match[1],picks:[...match[2]].map(Number),checked:!!match[3]&&match[2].length===2};
  }
  const code=s=>(s.item.flip?'b':'')+s.offset+s.picks.join('')+(s.checked?'r':'');
  const passed=s=>s.checked&&s.item.key.every(i=>s.picks.includes(i));
  function move(s,action){
    if(action==='again')return state(s.item.id,(s.item.flip?'':'b')+String((s.offset+2)%5));
    if(action==='check')return s.picks.length===2?{...s,checked:true}:s;
    if(!/^[0-4]$/.test(action)||passed(s))return s;
    const i=+action;
    const picks=s.picks.includes(i)?s.picks.filter(k=>k!==i):[...s.picks.slice(-1),i];
    return {...s,checked:false,picks};
  }
  function render(s,picture,cn){
    const {item,offset,picks,checked}=s,done=passed(s);
    const next=cases[(cases.findIndex(x=>x.id===item.id)+1)%cases.length];
    const clues=item.clues.map((_,n)=>{
      const i=(n+offset)%5,selected=picks.includes(i);
      return '<button class="fragment" data-fragment="'+i+'" aria-pressed="'+selected+'" '+(done?'disabled':'')+'><i>'+
        '甲乙丙丁戊'[n]+'</i><span>'+cn(item.clues[i][1])+'</span></button>';
    }).join('');
    const feedback=checked?'<section class="finding" tabindex="-1"><h3>'+(done?'两句相证':picks.some(i=>item.key.includes(i))?'有一句切题':'再读两条线索')+'</h3>'+
      picks.map(i=>'<p><b>'+('甲乙丙丁戊'[(i-offset+5)%5])+'</b>'+(item.notes?.[i]||item.clues[i][2])+'</p>').join('')+
      (done?'<p>'+item.after+'</p>':'')+'</section>':'';
    return '<section class="proofGame" data-sheet="'+item.id+'" data-code="'+code(s)+'">'+
      '<div class="proofArt" style="background-image:linear-gradient(90deg,#081e24f5,#071c2188 64%,transparent),url('+picture(item.art)+')">'+
      '<small>演义 · 第 '+item.ref.split('.')[0]+' 回　／　'+item.year+' 年 · '+item.place+'</small><strong>'+item.title+'</strong></div>'+
      '<p>'+item.prompt+'</p><div class="fragments">'+clues+'</div>'+
      '<div class="judge"><span role="status">'+(done?'已找到两条依据':picks.length<2?'已选 '+picks.length+' / 2':'再选会替换先选的一句')+'</span>'+
      (done?'<button data-sheet-next="'+next.id+'">下一案 · '+next.place+' →</button>':
        '<button data-fragment="check" '+(picks.length!==2||checked?'disabled':'')+'>核对两句</button>')+'</div>'+feedback+
      '<div class="proofLinks"><button data-ref="'+item.ref+'">读原段 ↗</button><button data-collate="'+item.id+'">史传对读 ↗</button>'+
      '<button data-fragment="again">换个问法</button></div></section>';
  }
  return {cases,state,code,passed,move,render};
});
