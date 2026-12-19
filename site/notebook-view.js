// Shared by the atlas, paper edition and the standalone file.
(function(){
  'use strict';
  const N=Notebook,locations=SANGUO_DATA.locations,places=Object.fromEntries(locations.map(p=>[p.id,p]));
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const describe=ref=>'第 '+ref.split('.')[0]+' 回　·　第 '+ref.split('.')[1]+' 段';
  const warning='当前仅在本页保留修改。关闭前请到书斋备份。';
  function modal(title,html){
    const box=document.createElement('dialog');
    box.className='inkDialog';box.setAttribute('aria-labelledby','inkTitle');
    box.innerHTML='<div class="inkHeading"><h2 id="inkTitle">'+title+'</h2><button type="button" data-dismiss aria-label="关闭手记">×</button></div>'+html+'<div class="inkStatus" role="status"></div>';
    document.body.append(box);
    box.onkeydown=e=>e.stopPropagation();
    box.onclick=e=>e.stopPropagation();
    box.onclose=()=>box.remove();
    box.querySelector('[data-dismiss]').onclick=()=>box.close();
    box.showModal();return box;
  }
  function selection(ch,cn,pending){
    const sel=getSelection();
    const range=pending||(sel?.rangeCount&&!sel.isCollapsed?sel.getRangeAt(0):null);
    if(!range||range.collapsed)return;
    const parent=range.startContainer.parentElement?.closest('[data-num],[data-paragraph]');
    if(!parent||!parent.contains(range.endContainer))return;
    const p=+(parent.dataset.num||parent.id.split('-p')[1]),s=ch.paragraphs[p-1]?.text;
    const quote=range.toString().trim();
    if(!s||!quote)return;
    const before=range.cloneRange();
    before.setStart(parent.querySelector('p')||parent,0);
    before.setEnd(range.startContainer,range.startOffset);
    const start=before.toString().length+range.toString().indexOf(quote);
    const raw=s.slice(start,start+quote.length);
    if(raw===quote||cn(raw)===quote)return {p,start,quote:raw};
  }
  function edit({ch,p,quote,offset,year,years=[],place='',original,cn,after=()=>{},selected}){
    const ref=ch?ch.number+'.'+p:'',line=ch?.paragraphs[p-1]?.text;
    const entries=N.list(),ranges=[];
    function add(q,start,label){
      if(!q||start<0||ranges.some(r=>r.start===start&&r.quote===q)||line.slice(start,start+q.length)!==q)return;
      ranges.push({quote:q,start,label});
    }
    const item=original||selected;
    if(ch){
      if(item)add(item.quote,item.start,'摘句');
      else if(quote)add(quote,offset??line.indexOf(quote),'引文');
      entries.filter(x=>x.ref===ref).forEach(x=>add(x.quote,x.start,'已收'));
      for(const m of line.matchAll(/[^。！？\n]+[。！？]*[」』]?/gu))add(m[0],m.index,'');
      add(line,0,'全段');
    }else ranges.push({quote:'',start:0,label:''});
    const range=()=>ranges[Number(q('[data-range]')?.value||0)];
    const initial=original||entries.find(x=>N.id(x)===N.id({ref,place,year,...ranges[0]}));
    const chapterPlaces=ch?Margins.picks[ch.number-1].split(' ').map(name=>locations.find(p=>p.name===name)).filter(Boolean):[];
    const opts=[...new Set([...chapterPlaces,...locations.slice().sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))])];
    // Keep a saved association when a reader opens the same paragraph in
    // a different map year, including a year from an older editorial revision.
    const dates=ch?[...new Set([...years,year,...entries.filter(x=>x.ref===ref).map(x=>x.year)])].sort((a,b)=>a-b):[];
    const yearPicker=dates.length>1?'<label class="pinDate" hidden>查图用年<select data-pin-year>'+
      dates.map(y=>'<option value="'+y+'">'+y+' 年'+(years.includes(y)?'':' · 原手记')+'</option>').join('')+
      '</select></label>':'';
    const box=modal('山河手记','<div class="inkMeta">'+(ch?describe(ref):year+' 年　·　'+escape(places[place].name))+'</div>'+
      (ch?'<label>摘录<select data-range>'+ranges.map((r,i)=>'<option value="'+i+'">'+(r.label?r.label+'　':'')+escape(cn(r.quote.slice(0,27)))+(r.quote.length>27?'…':'')+'</option>').join('')+'</select></label>'+
        '<blockquote></blockquote><label>关联地点　<small>个人联想'+(yearPicker?'':' · 参考 '+year+' 年')+'</small><select data-pin><option value="">只收原句</option>'+
        opts.map(t=>'<option value="'+escape(t.id)+'">'+(chapterPlaces.includes(t)?'本回 · ':'')+escape(t.name)+'</option>').join('')+'</select></label>'+yearPicker:'<blockquote>'+escape(places[place].modern)+'</blockquote>')+
      '<label>随记 <small>可留空</small><textarea maxlength="800" rows="3" placeholder="这一处，让你想起什么？"></textarea></label>'+
      '<div class="inkActions"><button data-erase>移除</button><button data-save>收入书斋</button></div>'+
      '<div class="inkConfirm" hidden><span></span><button data-no>取消</button><button data-yes>确定</button></div>');
    const q=s=>box.querySelector(s),pin=q('[data-pin]'),note=q('textarea'),status=q('.inkStatus');
    let current=initial,index=0,confirm;
    const date=q('[data-pin-year]');
    const selectedYear=()=>date&&pin.value?Number(date.value):current?.year??year;
    const syncPin=()=>{if(date)date.closest('label').hidden=!pin.value};
    if(pin)pin.onchange=syncPin;
    function display(){
      const r=range();
      if(ch){
        q('blockquote').textContent=r.quote;
        pin.value=current?current.place:place;
        if(date)date.value=String(current?.year??year);
        syncPin();
      }
      note.value=current?.note||'';
      q('[data-erase]').hidden=!current;
      q('[data-save]').textContent=current?'保存修改':'收入书斋';
      status.textContent=N.temporary()?warning:'';
    }
    const dirty=()=>selectedYear()!==(current?.year??year)||note.value!==(current?.note||'')||(pin&&pin.value!==(current?current.place:place));
    function ask(message,action){
      confirm=action;q('.inkConfirm').hidden=false;q('.inkConfirm span').textContent=message;
      q('[data-no]').focus();
    }
    function cancel(){confirm=null;q('.inkConfirm').hidden=true}
    q('[data-no]').onclick=cancel;
    q('[data-yes]').onclick=()=>{const action=confirm;cancel();action()};
    q('[data-dismiss]').onclick=()=>dirty()?ask('放弃未保存的修改？',()=>box.close()):box.close();
    box.oncancel=e=>{e.preventDefault();if(confirm)cancel();else q('[data-dismiss]').click()};
    if(ch)q('[data-range]').onchange=e=>{
      const target=+e.target.value;
      const switchTo=()=>{
        e.target.value=index=target;
        current=entries.find(x=>N.id(x)===N.id({ref,...range()}));
        display();
      };
      if(dirty()){e.target.value=index;ask('放弃修改并切换摘句？',switchTo)}else switchTo();
    };
    function save(remove){
      const next=remove?null:{ref,start:range().start,quote:range().quote,place:pin?pin.value:place,year:selectedYear(),note:note.value.trim()};
      if(!N.change(current,next)){
        status.textContent='此条已在别处改动。请先复制随记，重新打开核对。';return;
      }
      box.close();after(remove?'已移除':N.temporary()?warning:'已收入书斋');
      if(N.temporary()&&!document.getElementById('drawer')){
        const help=modal('仅在本页保存','<p>浏览器暂时无法保存。离开纸本前可下载备份，再从书斋导入。</p><button data-backup>下载备份　JSON ↓</button>');
        help.querySelector('[data-backup]').onclick=()=>download(N.backup(),'json');
      }
    }
    box.addEventListener('input',()=>{if(confirm)cancel()});
    q('[data-erase]').onclick=()=>ask('从书斋移除这条手记和随记？',()=>save(true));
    q('[data-save]').onclick=()=>save(false);
    display();
  }
  // Chrome drops the selection when the toolbar button takes focus.
  let pending;
  document.addEventListener('pointerdown',e=>{
    pending=null;
    if(e.target.closest('[data-ink-excerpt],[data-paper-ink]')){
      const s=getSelection();
      if(s?.rangeCount&&!s.isCollapsed)pending=s.getRangeAt(0).cloneRange();
    }
  },true);
  function excerpt(opts){
    const selected=selection(opts.ch,opts.cn,pending);
    pending=null;
    if(selected)opts={...opts,p:selected.p,selected};
    edit(opts);
  }
    const download=(value,ext)=>{
      const link=document.createElement('a');link.download='山河手记.'+ext;
      link.href=URL.createObjectURL(new Blob([value],{type:ext==='json'?'application/json':'text/markdown;charset=utf-8'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
  function transfer(load,after){
    const box=modal('随身带走','<p>备份只含山河手记。可带到另一台设备或单文件版，游戏存档和浏览足迹各自保留。</p>'+
      '<button data-backup>下载备份　JSON ↓</button><button data-md>导出阅读稿　Markdown ↓</button>'+
      '<label>导入手记备份<input type="file" accept=".json,application/json"></label>'+
      '<p>先逐句核对底本，再由你确认。相同摘句和同年同地的书签保留本机内容。</p><button data-merge hidden>确认合并</button>');
    const q=s=>box.querySelector(s),status=q('.inkStatus'),merge=q('[data-merge]');
    q('[data-backup]').onclick=()=>download(N.backup(),'json');
    q('[data-md]').onclick=()=>download(N.markdown(),'md');
    let turn=0;
    q('input').onchange=async e=>{
      const file=e.target.files[0],request=++turn;merge.hidden=true;
      if(!file)return;
      status.textContent='正在核对原句…';
      try{
        const data=await N.inspect(await file.text(),load);
        if(request!==turn||!box.open)return;
        const {added,skipped}=N.merge(data);
        status.textContent='可新增 '+added+' 则，保留已有 '+skipped+' 则。';
        merge.hidden=!added;
        merge.onclick=()=>{
          const result=N.merge(data,true);merge.hidden=true;
          status.textContent='已新增 '+result.added+' 则。'+(N.temporary()?warning:'');
          after();
        };
      }catch(err){if(request===turn)status.textContent=err.message.includes('底本')?err.message:'无法核对这份备份。请检查文件与原文是否可用。'}
    };
  }
  window.Ink={edit,excerpt,transfer,describe,escape,warning};
})();
