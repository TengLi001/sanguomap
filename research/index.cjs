// Rebuild the review index with node research/index.cjs. No live dependencies.
const fs=require('node:fs'),path=require('node:path');
const annual=require('../site/data/annual.json');
const {snapshots}=require('../site/data/territory_gis.json');
const {rulings}=require('../site/duet');
const {locations}=require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'../site/data.js'),'utf8')+'\nwindow.SANGUO_DATA',{window:{}});
const names=Object.fromEntries(locations.map(p=>[p.id,p.name]));
const link=(book,title)=>'['+title+'](https://zh.wikisource.org/wiki/'+book+')';
const books={後漢書:'后汉书',三國志:'三国志',晉書:'晋书'};
function index(){
  const out=['# 三国图志 · 编年复核索引','',
    '年份按传统年序。地点列是读图入口，可能是出发地或区域参照。底图列为实际采用的区域快照年份。每行的两处链接用于查对该年主事，不能据此认定所有细节都得到两份独立证据支持。另见 [裁定说明](../README.md#三国图志的编年研究)。','',
    '| 年 | 读图入口 | 底图 | 年度提要 | 编年 | 纪传对读 |','|---|---|---|---|---|---|'];
  for(const [year,place,title,note,volume,source] of annual){
    const base=snapshots.findLast(t=>t.year<=year).year;
    const [book,num]=source.split('/卷');
    out.push('| '+[year,place||'图外',base,'**'+title+'**　'+note,
      link('資治通鑑/卷0'+volume,'通鉴 '+volume),link(source,books[book]+' '+Number(num))].join(' | ')+' |');
  }
  out.push('','## 地点裁定范围','','区间含首尾。这里只列独立于底色的判断。区间连续表示图志采用的阶段性判断，不能证明区间内每一天都没有发生过争夺。荆州、南郡、江陵三个标记共享江陵城的判断。','',
    '| 地点 | 年度 | 图上分组 | 依据或保留意见 |','|---|---|---|---|');
  const groups={shu:'刘备一方',wei:'曹氏／魏',wu:'孙氏／吴',jin:'晋',guest:'刘备驻军',biao:'刘表',shen:'申氏',meng:'孟达事变'};
  for(const [ids,a,b,g,reason] of rulings)out.push('| '+[ids.split(' ').map(id=>names[id]).join('、'),a===b?a:a+'–'+b,groups[g],reason].join(' | ')+' |');
  return out.join('\n')+'\n';
}
if(require.main===module)fs.writeFileSync(path.join(__dirname,'chronology.md'),index());
module.exports=index;
