// Local editorial queue, never added to a reader automatically. Surface names
// near introductions, speech, lists and official titles. A match can be a place,
// a verb, a courtesy name or the last two characters of somebody else's name.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {compile,library,cn}=require('./index-original.cjs');
const family='赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳唐罗薛伍傅皮卞齐康杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林钟徐邱骆高夏蔡田樊胡凌霍虞万支柯昝管卢莫房裘缪干解应宗丁宣邓单杭洪包诸左石崔龚程嵇邢滑裴陆荣翁荀羊甄曲家封储靳汲邴糜松井段富巫乌焦巴弓牧车侯全班仇栾暴甘钭厉戎祖武符刘景詹束龙叶幸司韶郜黎蓟薄印宿怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴郁苍双闻党翟谭贡劳逄姬申扶堵冉雍桑桂牛公麴滕鲍董孟姚郝安于狄米贝明计戴谈宋茅庞熊纪舒项祝温别信桓招文审沮阎顾蹇岑郤黄巩雷辛常谯典秃毋闫伏留耿宁廖阚邳骞毛尹廉臧隗尉荆乐丘梁向訾刑笮逢迮曾庾成蒯殷刁濮桥关藩税皇匡口咎义楼余衣艾竺';
const compound='皇甫|司马|夏侯|公孙|诸葛|毌丘|毋丘|淳于|鲜于|士孙|濮阳|太史|左丘|公羊|司徒|钟离|东门|上官|公冶|东方|百里';
const surname='(?:'+compound+'|['+family+'])';
const name=surname+'[\\p{Script=Han}]';
const patterns=[
  ['表字',new RegExp('('+name+'),?，?字[\\p{Script=Han}]{1,2}[。，；：]','gu'),12],
  ['对话',new RegExp('('+name+')(?:谏|大喜|大怒|进|答|问|叱|笑|谓|大叫|泣|顾|抱|出班|报|拜|厉声|仰天叹|叹|惊|出|言|献计)?曰','gu'),6],
  ['列名',new RegExp('(?:^|、|：|，)('+name+')(?=、|等(?:人|众|将)|二人|二将)','gu'),4],
  ['称职',new RegExp('(?:太守|刺史|都督|大将|中郎将|将军|校尉|参军|都尉|长史|主簿|谋士|都护|司徒|侍郎|尚书|长子|次子|幼子|之子|其弟|兄弟|丞相|军师|司空|太尉|部将|帐下|牙将|谋主|偏将|先锋|主将|书生|司马)('+name+')(?=[，。；：、]|字|曰|领|引|来|入|出|等|为|与|守|率|见|欲|乃|也|正|自|带)','gu'),5],
  ['名字',new RegExp('(?:名曰|唤作|名唤|乃是|此人乃|名叫|姓)('+name+')(?=，|。|、|字|也|是)','gu'),4]
];
function candidates(source){
  const known=new Set(Object.keys(source.data.hits));
  for(const word of source.data.words)known.add(cn(word));
  const all=new Map();
  for(const [ch,chapter] of library)for(const [j,p] of chapter.paragraphs.entries()){
    const line=cn(p.text);
    for(const [why,re,value] of patterns)for(const m of line.matchAll(re)){
      const word=m[1],at=m.index+m[0].indexOf(word);
      if(known.has(word)||['将军','太守','太尉','丞相','先锋','众人'].includes(word))continue;
      if(!all.has(word))all.set(word,{word,score:0,proof:[]});
      const item=all.get(word);
      const ref=ch+'.'+(j+1);
      if(item.proof.some(p=>p.ref===ref&&p.why===why))continue;
      item.score+=value;
      item.proof.push({ref,why,quote:line.slice(Math.max(0,at-10),at+word.length+12)});
    }
  }
  return [...all.values()].sort((a,b)=>b.score-a.score);
}
if(require.main===module){
  const result=candidates(compile());
  const target=path.resolve(__dirname,'../artifacts/name-candidates.json');
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(result,null,2)+'\n');
  console.log('待复核',result.length,'条',target);
}
module.exports={candidates};
