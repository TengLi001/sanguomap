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
  const edits={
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
    for(const p of locations){
      if(!Object.hasOwn(edits,p.id))continue;
      const {alias,...fields}=edits[p.id];
      if(alias)p.alias=[...new Set([...(p.alias||[]),...alias])];
      Object.assign(p,fields);
    }
  }
  function film(points){
    const copy={...points};
    for(const [id,p] of Object.entries(edits))if(Number.isFinite(p.lng)&&points[id])
      copy[id]=[p.lng,p.lat,points[id][2]];
    return copy;
  }
  function brief(id,year){
    if(id==='ziwu')return '借今子午峪辨方位，古道全程未定。';
    if(id==='qingcheng')return '山地位置依今图示意，仙庄见于小说。';
    if(id==='hanshui')return '这里看汉中一带的汉水上游，非营址。';
    if(id==='hanmiddle')return '以襄阳附近河段示意，非古渡口定位。';
    if(id==='wuchang')return year<221?'此时尚称鄂，图上沿用演义地名。':'吴国武昌在今鄂州。';
    if(['xuchang','xudu'].includes(id))return year<221?'当时县名为许，221 年改称许昌。':'许县在 221 年改称许昌。';
    if(id==='jiangxia')return '古江夏郡不能与今天的江夏区画等号。';
    return '';
  }
  return {apply,film,brief,edits};
});
