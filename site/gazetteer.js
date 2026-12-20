// Historical names and modern reference points are a separate editorial layer.
// Reference points locate a city or region for reading. Never treat one as an excavation pin.
(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.Gazetteer=api;
})(globalThis,function(){
  // The anchor is a vertex of the installed Natural Earth Han line near
  // Dingjun and Hanzhong. It is not a coordinate for Zhao Yun's camp.
  const middle={id:'hanmiddle',name:'汉水中游',modern:'湖北省襄阳市附近汉江，方位参照',
    type:'region',lng:112,lat:32.05,alias:['汉江','汉水','汉水襄阳段'],eventCount:0,
    note:'在襄阳与樊城之间找汉水。第七回的孙策、七十四回的关羽和汉中战场的赵云相隔很远。第三十一回只写刘备退到汉江岸边，沙滩所在未详。',
    readingId:'hanshui',readingChapters:[7,31,74]};
  // Rounded modern reference, not a location for the fictional retreat.
  // See research/place-names.md. Keep this place out of the dated annals.
  const qingcheng={id:'qingcheng',name:'青城山',modern:'四川省都江堰市青城山一带',type:'other',
    lng:103.56,lat:30.91,alias:['青城'],eventCount:0,
    note:'第八十一回，陈震说李意住在青城山之西，随后奉诏入山。图上取现代山地参照，仙庄的具体位置无从考定。',
    inGuide:{'guanxing-arrives-liyi-cryptic-drawings':{role:'destination',label:'陈震奉诏入山访李意'}}};
  // A modern valley on the northern side of the Qinling, for orientation.
  // The six references use different speakers and include unrealised plans.
  const ziwu={id:'ziwu',name:'子午谷',modern:'陕西省西安市长安区子午峪一带，北侧方位参照',type:'other',
    lng:108.88,lat:34.02,alias:['子午道','子午峪'],eventCount:0,
    note:'从汉中向东再向北看，子午谷在长安南面。图钉标今子午峪一带。古道各段随时代而变，魏延所说的十日抵达长安是献策时的预计。',
    inGuide:{
      'zhanglu-worries-and-eyes-yizhou':{role:'frame',label:'避乱百姓由此奔入汉中',pin:'避乱南下'},
      'mianxian-machaos-tomb-ziwu-plan-refused':{role:'frame',label:'魏延提议由此北向长安，未采纳',pin:'魏延献计'},
      'sima-targets-jieting-supply-throat':{role:'frame',label:'司马懿假设自己由此取长安',pin:'设想北取'},
      'dengzhi-warning-chenshi-ignores-weiyan-joins-complaint':{role:'history',label:'魏延重提旧计',pin:'重提旧计'},
      'jiangwei-three-valleys-wangguan-false-kin':{role:'frame',label:'小说写廖化取此谷',pin:'廖化一路'},
      'simazhao-calculates-zhonghui-power-limits':{role:'frame',label:'小说所述魏军三路之一',pin:'魏军一路'}
    }};
  // Use vertices on the supplied modern Han river as broad references.
  // See research/place-names.md. Neither locates a historical landing.
  const crossing={lng:112.605,lat:30.713,modern:'湖北省沙洋县汉江边（河段示意）',
    note:'《先主传》写刘备斜趋汉津，小说称汉津口。两名在图中共用沙洋一带的河段。古渡的确切位置未定。'};
  const xiakou={id:'xiakou',name:'夏口',type:'region',lng:114.288,lat:30.572,
    modern:'湖北省武汉市汉江入长江一带',alias:['沔口','汉水入江口'],eventCount:0,
    note:'沿汉水往下，在这里接上长江。读刘备东退，夏口取江汉交汇一带。江夏是郡名，樊口还在下游。古河道有变，图上不定位军营或后来所筑的夏口城。',
    inGuide:{
      'miankou-chain-boats-broken':{role:'frame',label:'黄祖守江口，吴军破船登岸',pin:'吴军进攻'},
      'huangzu-falls-outside-gate':{role:'frame',label:'小说写黄祖出城奔走',pin:'黄祖出逃'},
      'liuqi-kongming-boats-arrive':{role:'history',label:'孔明说曾往夏口调兵',pin:'调兵来援'},
      'xiakou-jiangxia-divided-defense':{role:'destination',label:'孔明建议驻夏口，刘琦请先到江夏整顿',pin:'孔明请屯兵'},
      'kongming-returns-and-arranges-ambushes':{role:'current',label:'刘备在夏口候孔明',pin:'刘备候船'},
      'guanyu-returns-to-face-order':{role:'current',label:'诸军回到夏口，关羽来见刘备',pin:'关羽回营'}
    }};
  const edits={
    xierhe:{note:'第八十九回写西洱河上架竹桥，孟获败退，第四次被擒。今地只作读图参照。'},
    tulongdong:{note:'第八十九回写孟优带孟获投奔朵思大王，杨锋父子后来在席间擒住孟获。图上仅示大致方位。'},
    yinkengdong:{note:'第九十回，祝融夫人出战、木鹿大王来援、带来洞主诈降都接在孟获退回银坑洞之后。点位供读小说辨认方位。'},
    xicheng:{note:'第九十五回把诸葛亮抚琴、司马懿退兵写在西城县。点位供读小说辨认方位。'},
    hanjin:{...crossing,alias:['汉津口','沙洋']},
    hanjinkou:{...crossing},
    hefei:{alias:['合肥新城'],readingId:'xincheng',readingWord:'新城',readingChapters:[102,103,108]},
    xincheng:{alias:['新城郡','房陵'],note:'孟达所领新城郡，取房陵一带为读图参照。东吴军围攻的合肥新城在东面。'},
    hanshui:{modern:'陕西省汉中市一带汉江上游',type:'region',lng:106.832,lat:33.134,alias:['汉江','汉水上游','汉水汉中段'],
      note:'定军山战后，曹军与刘备争汉中，赵云在汉水接应黄忠。此处取现代河道作区域参照，军营与北山粮寨位置未定。'},
    lukou:{modern:'湖北省嘉鱼县陆溪一带（约地）',
      note:'鲁肃、吕蒙先后驻军。第六十六回写鲁肃在陆口请关羽赴会。《鲁肃传》把两军相拒和相会写在益阳一带。'},
    gongan:{alias:['油江口','油口'],note:'刘备立营，改油口为公安。与江陵隔江相望。建安二十四年，守将士仁迎降。'},
    jiangling:{modern:'湖北省荆州市荆州区一带',note:'汉末南郡的治所。图上以今荆州古城一带示意古江陵城。'},
    nanjun:{modern:'湖北省荆州市荆州区一带（取治所）',type:'region',
      note:'南郡是郡名。图上借治所江陵定位，演义中攻取「南郡」常写到城门与守军。'},
    jingzhou:{modern:'湖北省荆州市一带（取江陵城）',type:'region',
      note:'荆州可指一州，也可在小说中指具体城池。这里以江陵城为参照，州境随年代而变。'},
    jiangxia:{modern:'湖北省武汉市一带（范围示意）',type:'region',alias:['江夏郡'],
      captions:{'xiakou-jiangxia-divided-defense':'刘琦请整军'},
      note:'江夏是郡名。此处只为读赤壁前后刘琦、刘备的故事标出大致方位，不能据此圈定郡界或军营。'},
    xudu:{modern:'河南省许昌市建安区一带',note:'汉献帝迁都于许，故有许都之称。图上和许昌合读。'},
    xuchang:{modern:'河南省许昌市建安区一带',alias:['许县','汉魏许都'],
      note:'黄初二年，许县改名许昌。小说在这以前已使用许昌这个名字。'},
    // Rounded from GeoNames 1811619, Ezhou, CC BY 4.0. See research/place-names.md.
    wuchang:{modern:'湖北省鄂州市鄂城区一带',alias:['鄂县','鄂州','吴王城'],lng:114.83,lat:30.40,
      note:'孙权从公安迁到鄂，改名武昌。这里取今鄂州城区的参考点，吴王城遗址在鄂州。'}
  };
  function apply(locations){
    if(locations.some(p=>p.id==='hanshui')&&!locations.some(p=>p.id===middle.id)){
      locations.push({...middle,alias:middle.alias.slice(),readingChapters:middle.readingChapters.slice()});
    }
    if(locations.some(p=>p.id==='chengdu')&&!locations.some(p=>p.id===qingcheng.id)){
      locations.push({...qingcheng,alias:qingcheng.alias.slice()});
    }
    if(locations.some(p=>p.id==='changan')&&!locations.some(p=>p.id===ziwu.id)){
      locations.push({...ziwu,alias:ziwu.alias.slice()});
    }
    if(locations.some(p=>p.id==='jiangxia')&&!locations.some(p=>p.id===xiakou.id)){
      locations.push({...xiakou,alias:xiakou.alias.slice()});
    }
    for(const p of locations){
      if(!Object.hasOwn(edits,p.id))continue;
      const {alias,...fields}=edits[p.id];
      if(alias)p.alias=[...new Set([...(p.alias||[]),...alias])];
      Object.assign(p,fields);
    }
  }
  // Captions from the base map mix historical geography and novel episodes.
  // Mark that layer separately from the sourced gazetteer and yearly entries.
  function caption(p){
    if(!p?.note)return '';
    if(edits[p.id]?.note||[middle.id,ziwu.id,qingcheng.id,xiakou.id,'xiaoyaojin'].includes(p.id))return p.note;
    return '演义地名 · '+p.note;
  }
  function film(points){
    const copy={...points};
    for(const [id,p] of Object.entries(edits))if(Number.isFinite(p.lng)&&points[id])
      copy[id]=[p.lng,p.lat,points[id][2]];
    return copy;
  }
  function brief(id,year){
    if(id==='xiakou')return '借今两江交汇看方位，古河道有变。';
    if(id==='hanjin'||id==='hanjinkou')return '汉津与汉津口合读，古渡位置未详。';
    if(id==='ziwu')return '借今子午峪辨方位，古道全程未定。';
    if(id==='qingcheng')return '山地位置依今图示意，仙庄见于小说。';
    if(id==='hanshui')return '这里看汉中一带的汉水上游，非营址。';
    if(id==='hanmiddle')return '以襄阳附近河段示意，非古渡口定位。';
    if(id==='wuchang')return year<221?'此时尚称鄂，图上沿用演义地名。':'吴国武昌在今鄂州。';
    if(['xuchang','xudu'].includes(id))return year<221?'当时县名为许，221 年改称许昌。':'许县在 221 年改称许昌。';
    if(id==='jiangxia')return '古江夏郡不能与今天的江夏区画等号。';
    return '';
  }
  return {apply,film,brief,edits,caption};
});
