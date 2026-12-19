// Local editorial queue. These are suggestions about the installed text.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {compile,library,model,cn}=require('./index-original.cjs');
const guides=require('./index-guides.cjs');

function review(){
  const rows=[];
  const segments=guides.build(compile(),library,window.SANGUO_DATA.locations,model,r=>rows.push(r));
  const selected=rows.filter(r=>r.reason==='speaker'),fresh=selected.filter(r=>!r.inText.length);
  const total=(items,key)=>new Set(items.map(key)).size;
  return {segments,rows,selected,fresh,names:total(selected,r=>r.name),parts:total(selected,r=>r.id),added:total(fresh,r=>r.name+'/'+r.id)};
}
function write({rows,selected,fresh,names,parts,added}){
  const lines=['# 省称与对白校读','',
    '只读本地《三国演义》。导读辨认 '+names+' 人，涉及 '+parts+' 篇、'+selected.length+' 条段落线索，其中 '+added+' 处新增人与篇目的联系。未改姓名检索、同场判定或史事年表。','',
    '原句保留繁体。若发现误配，应检查切段、编者导读、同名分支和本段实词，避免把单字写入通用别名。',''];
  const categories=[
    ['同名或证据冲突，暂不归人',rows.filter(r=>['conflict','homonym'].includes(r.reason))],
    ['新增篇内人物',fresh],
    ['已有篇内人物，补读其余段落',selected.filter(r=>r.inText.length)],
    ['导读中没有足够的姓名证据，暂不归人',rows.filter(r=>r.reason==='unresolved')]
  ];
  for(const [title,items] of categories){
    lines.push('## '+title+'（'+items.length+' 条）','');
    for(const a of items){
      const raw=library.get(a.ch).paragraphs[a.n-1].text;
      const quote=raw.slice(Math.max(0,a.index-10),a.index)+'**'+raw.slice(a.index,a.index+2)+'**'+raw.slice(a.index+2,a.index+24);
      const url='http://127.0.0.1:8788/atlas.html#world=208&';
      const ref=a.ch+'.'+a.n;
      const page=a.reason==='speaker'?'hero='+a.name+'&part='+a.id+'&within='+ref:'open=read-'+a.ch+'-'+a.n;
      const proof=[a.selected.length?'导读有'+a.selected.join('、'):'',a.inText.length?'篇中有'+a.inText.join('、'):''].filter(Boolean);
      lines.push('- ['+ref+']('+url+page+')　'+cn(a.title)+'　'+proof.join('，')+'  ','  '+quote);
    }
    lines.push('');
  }
  const out=path.resolve(__dirname,'../artifacts/speaker-review.md');
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,lines.join('\n'));
  return out;
}
if(require.main===module)console.log(write(review()));
module.exports={review,write};
