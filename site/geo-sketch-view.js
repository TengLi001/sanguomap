(function(root){
  'use strict';
  // No hydrograph is inferred. The shared fork and the two confluences
  // describe the relations in Shui Jing Zhu, juan 25.
  const si='M 9 -11 C12 48 71 54 81 100 S62 176 102 212 Q130 232 154 255 C182 286 231 265 269 318';
  const upper='M387 -8 C364 36 333 12 303 36 Q274 61 234 52';
  const branch='M234 52 C191 46 166 60 128 73 Q97 87 81 100';
  const small='M234 52 C264 78 309 53 343 98 C373 139 331 156 357 187 S321 245 278 235 C219 221 200 264 154 255';
  const water=(d,w,name)=>'<g class="inkWater '+name+'">'+
    '<path d="'+d+'" stroke="#417777" stroke-width="'+(w+2.5)+'"/>'+
    '<path d="'+d+'" stroke="#9ac1b8" stroke-width="'+w+'"/>'+
    '<path d="'+d+'" stroke="#397c83" stroke-width="'+(w*.52)+'"/>'+
    '<path class="inkCurrent" d="'+d+'" stroke="#dff8dd" stroke-width="2.3" stroke-dasharray="7 24"/></g>';
  function city(name='下 邳'){
    const roof='<path d="M-17 -1 Q-10 1 -6 -7 L6 -7 Q10 1 17 -1 Q13 2 9 3 L-9 3 Q-13 2 -17 -1" fill="#494f48"/>'+
      '<path d="M-10 2 L10 2 V12 H-10Z" fill="#9d5b38"/><path d="M-6 12V6H6V12" fill="#422d20"/>';
    const walls='M151 110 L291 110 L302 120 L302 190 L290 200 L153 200 L141 188 L141 122Z';
    const towers=[[151,111],[291,111],[152,199],[290,199],[141,152],[220,110],[220,200],[302,152]];
    return '<g stroke-linejoin="round"><path d="'+walls+'" fill="#907956" stroke="#715532" stroke-width="6" transform="translate(0,6)"/>'+
      '<path d="'+walls+'" fill="#e3c490" stroke="#5a4e37" stroke-width="4"/>'+
      '<path d="'+walls+'" fill="none" stroke="#ffe5b3" stroke-width="3" stroke-dasharray="6 4"/>'+
      '<path d="M153 156H290 M220 115V197 M156 130H288 M156 181H288" stroke="#c39b6d" stroke-width="4"/>'+
      towers.map(([x,y])=>'<g transform="translate('+x+','+(y-8)+')">'+roof+'</g>').join('')+
      '<rect x="181" y="136" width="80" height="35" rx="2" fill="#f7e7c7" stroke="#a17a47"/>'+
      '<text x="221" y="162" text-anchor="middle" fill="#453525" class="inkTown" style="font-size:'+(name==='合肥'?30:23)+'px">'+name+'</text></g>';
  }
  function xiapi(s){
    return '<svg viewBox="0 0 462 294" role="img" aria-label="'+s.item.summary+(s.n?' 东门按小说示意。':'')+'">'+
      '<defs><pattern id="fieldGrain" width="56" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">'+
      '<path d="M0 1H56 M0 9H56 M0 17H56 M0 25H56 M0 33H56 M16 1V25 M42 9V36" stroke="#ae8b55" fill="none" stroke-width=".8" opacity=".26"/></pattern></defs>'+
      '<rect width="462" height="294" fill="#ecdfbd"/><path d="M123 -6H312L268 32L98 63L65 18Z M13 193L62 180L115 252L91 292H12Z M395 105L462 91V298H327L368 272Z M103 105L152 75L310 90L334 204L159 229L110 159Z" fill="url(#fieldGrain)"/>'+
      '<g fill="none" stroke-linecap="round">'+water(si,17,'si')+water(upper,11,'yi')+water(branch,9,'yi')+water(small,7,'yi')+'</g>'+
      '<g fill="#2a5b5c" stroke="#f9efcf" stroke-width="1.5">'+
        '<circle cx="234" cy="52" r="5.4"/><circle cx="81" cy="100" r="5"/><circle cx="154" cy="255" r="5"/></g>'+
      '<g class="inkLabels" fill="#184956" stroke="#ecdfbd" stroke-width="6" paint-order="stroke">'+
        '<text x="24" y="127">泗</text><text x="24" y="154">水</text>'+
        '<text x="241" y="33">沂 水</text><text x="382" y="206">小</text><text x="382" y="230">沂</text><text x="382" y="254">水</text></g>'+
      '<text x="15" y="274" fill="#6a5633" font-size="18">不按比例</text>'+
      '<g fill="#695437"><text x="435" y="35" text-anchor="middle">北</text><path d="M435 44L426 77L435 70L444 77Z"/><path d="M435 44L435 70L444 77Z" fill="#bda170"/></g>'+
      '<g class="inkAttack" fill="none" stroke="#487c80" stroke-width="2" stroke-linecap="round">'+
        '<path d="M143 92Q158 86 174 91T206 91 M236 91Q255 86 267 91T289 91 M131 126Q125 139 130 151 T128 180 M145 216Q158 211 170 215 T200 215 M229 216Q239 212 250 215 T280 215"/>'+
        '<path d="M121 111 Q112 128 118 140 T117 170 M147 224 Q164 218 185 224 T217 224" opacity=".6"/></g>'+
      city()+
      '<g class="inkAttack" fill="#98381f"><circle cx="302" cy="151" r="16" fill="none" stroke="#af3419" stroke-width="3"/>'+
        '<path d="M319 149L383 120" stroke="#af3419" stroke-width="2"/>'+
        '<text x="389" y="124" font-weight="600" stroke="#ecdfbd" stroke-width="5" paint-order="stroke">东门</text></g>'+
      '<g class="inkGuard" fill="none" stroke="#a64622" stroke-width="2">'+
        '<path d="M72 109Q62 146 77 186"/><path d="M91 114Q84 145 96 179" stroke-dasharray="4 5"/></g>'+
      '</svg>';
  }
  // A common bridge and river let the reader compare direction. The city
  // and the soldiers are deliberately out of scale. No real route is traced.
  function hefei(s){
    const wu='#a33b25',wei='#17525a',sand='#efdfb9';
    const bank='M-12 220 C63 186 117 221 167 218 S249 189 302 199 S370 222 478 192';
    const label=(x,y,copy,ink='#4c3a25',size=22)=>'<text x="'+x+'" y="'+y+'" fill="'+ink+
      '" text-anchor="middle" stroke="'+sand+'" stroke-width="6" stroke-linejoin="round" paint-order="stroke" style="font-size:'+size+'px">'+copy+'</text>';
    const way=(d,side,dashed=false)=>'<path d="'+d+'" fill="none" stroke="'+(side==='wu'?wu:wei)+
      '" stroke-width="'+(dashed?3.3:5.8)+'" stroke-linecap="round" marker-end="url(#arrow-'+side+')" '+
      (dashed?'stroke-dasharray="5 7"':'pathLength="1" class="inkAdvance"')+'/>';
    const ridge=(x,y,k)=>'<g transform="translate('+x+','+y+') scale('+k+')" opacity=".46">'+
      '<path d="M-47 4 L-26 -7 L-16 -6 L2 -23 L11 -18 L17 -6 L25 -11 L39 0 L52 4" fill="#cdbc8c" stroke="#91805b" stroke-width="1.5"/>'+
      '<path d="M2 -22 L-1 -7 L-12 -1 M10 -17 L6 -7 L2 0 M-26 -7 L-29 0 M25 -10 L22 -2" fill="none" stroke="#80704c" stroke-width="1.3"/></g>';
    const ranks=(x,y,a,color)=>'<g transform="translate('+x+' '+y+') rotate('+a+')" fill="'+color+'">'+
      Array.from({length:9},(_,i)=>'<path transform="translate('+(i%3*11)+' '+(Math.floor(i/3)*10)+')" d="M0 6L4 -1L8 6L4 4Z"/>').join('')+'</g>';
    const plank=(y,h)=>'<rect x="300" y="'+y+'" width="31" height="'+h+'" fill="url(#planks)" stroke="#5a3d28" stroke-width="2.8"/>'+
      [298,333].map(x=>[y+1,y+h-1].map(t=>'<circle cx="'+x+'" cy="'+t+'" r="3.8" fill="#5c412d"/>').join('')).join('');
    const frame='<defs><pattern id="grain215" width="42" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-23)">'+
      '<path d="M3 3H30M26 14H45M-3 14H12M22 4V11" fill="none" stroke="#a68a52" opacity=".15"/></pattern>'+
      '<pattern id="planks" width="36" height="7" patternUnits="userSpaceOnUse"><rect width="36" height="7" fill="#d6a969"/>'+
      '<path d="M0 6H36" stroke="#724e2e" stroke-width="1.8"/></pattern>'+
      [['wei',wei],['wu',wu]].map(([id,color])=>'<marker id="arrow-'+id+'" markerWidth="4" markerHeight="4" refX="3.2" refY="2" orient="auto">'+
        '<path d="M0 0L4 2L0 4L1 2Z" fill="'+color+'"/></marker>').join('')+'</defs>'+
      '<rect width="462" height="294" fill="'+sand+'"/><rect width="462" height="294" fill="url(#grain215)"/>'+
      ridge(9,165,.98)+ridge(19,134,.62)+ridge(197,14,.9)+ridge(66,287,1.34)+ridge(111,286,.7)+ridge(446,281,1.3)+
      '<path d="'+bank+'" fill="none" stroke="#aa945f" stroke-width="49" opacity=".36"/>'+
      '<g fill="none">'+water(bank,40,'ford')+'</g>'+
      '<path d="M41 202Q75 194 103 202M96 219Q130 229 177 224M190 206Q225 192 247 194M358 220Q402 220 429 212" fill="none" stroke="#e5f1d5" stroke-width="2" opacity=".8"/>'+
      '<g transform="translate(-63 -42) scale(.675)">'+city('合肥')+'</g>'+
      label(426,33,'北','#755627',19)+'<path d="M426 41L418 65L426 60L434 65Z" fill="#755627"/>'+
      '<path d="M426 41V60L434 65Z" fill="#b19967"/>'+
      label(97,184,'逍 遥 津','#164e55',21);
    const first=plank(170,66)+
      way('M146 82 Q214 99 281 74','wei')+way('M274 110 Q212 151 137 109','wei',true)+
      label(199,157,'回城守备',wei,20)+label(318,254,'津桥')+label(334,59,'吴军来围',wu,22)+
      ranks(319,74,-20,wu)+ranks(371,67,15,wu);
    const later=plank(169,39)+plank(225,15)+
      way('M146 67 Q237 27 273 94','wei')+label(255,38,'张辽追击',wei)+
      way('M239 102 Q205 59 157 91','wu',true)+
      label(190,173,'护送后折回',wu,20)+way('M321 151 Q250 206 322 267','wu')+
      label(391,246,'桥南缺板',wu,20)+'<path d="M332 216L366 222" fill="none" stroke="#903a20" stroke-width="2"/>'+
      ranks(254,243,170,wu)+label(207,268,'大队已撤',wu);
    const fiction=plank(170,66)+
      way('M313 264 Q259 221 293 153','wu')+way('M270 82 Q239 49 163 65','wu',true)+
      label(245,43,'前军追敌',wu)+way('M171 137 Q209 122 238 122','wei')+
      way('M423 150 Q389 123 358 123','wei')+label(396,99,'李典',wei)+
      label(191,270,'孙权正进兵',wu)+label(389,253,'小师桥');
    return '<svg viewBox="0 0 462 294" role="img" aria-label="'+s.view.era+'。'+s.view.detail+'">'+frame+
      [first,later,fiction].map((content,i)=>'<g class="fordScene scene'+i+'">'+content+'</g>').join('')+'</svg>';
  }
  function create({cn,row,panel,trail,linkedPair,source}){
    const drawings={xiapi,hefei};
    function points(s){
      const {item:m,view:v}=s;
      if(!v.pins)return '';
      return v.pins.map(([name,x,y,side])=>{
        const attrs=v.part?'data-hero="'+name+'" data-hero-part="'+v.part+'" data-hero-year="'+m.year+'" data-hero-ref="'+v.ref+'"':
          'data-actor="'+name+'" data-actor-site="'+v.site+'" data-at-year="'+m.year+'"';
        return '<button '+attrs+' class="inkPin '+side+'" aria-label="'+name+' · '+(v.part?'演义选读':'人物史事')+'" style="left:'+
          x/462*100+'%;top:'+y/294*100+'%">'+name+'<span aria-hidden="true">↗</span></button>';
      }).join('');
    }
    function page(s){
      const {item:m,view:v,n}=s;
      const pair=m.choices?'data-co="'+m.pair.join('.')+'" data-co-year="'+m.year+'" data-co-pick="'+m.choices+'"':linkedPair(m);
      const reading=v.ref.split('.');
      const tabs=m.views.map((a,i)=>'<button data-see-sketch="'+i+'" aria-pressed="'+(n===i)+'">'+a.label+'</button>').join('');
      const notes=m.books.map(([book,label,quote])=>source(book,label,quote)).join('');
      return '<section class="geoStudy" data-state="'+s.token+'"><h3>'+m.question+'</h3>'+
        '<div class="inkDiagram" data-eye="'+n+'">'+drawings[m.id](s)+points(s)+'</div>'+
        '<div class="inkCredit">'+m.credit+'</div>'+
        '<div class="inkTabs" role="group" aria-label="换个角度看">'+tabs+'</div>'+
        '<div class="inkWords" aria-live="polite"><p>'+(v.era?'<b>'+v.era+'　</b>':'')+v.detail+'</p>'+
        '<button class="inkRead" data-sketch-cite="'+s.token+'">'+cn(v.quote)+
          '<small>《演义》第 '+reading[0]+' 回 · 第 '+reading[1]+' 段　↗</small></button></div>'+
        '<p class="inkGeo">'+m.summary+'</p>'+
        '<details class="yearRoute"><summary>图据与系年 · 为什么取 '+m.year+' 年</summary>'+
        '<p>'+m.record+'</p><p>'+m.caution+'</p><div class="inkSources">'+notes+'</div></details>'+
        (pair?row(pair,'再看两人',m.after):'')+'</section>';
    }
    function remember(s){
      const m=s.item;
      window.AtlasActivity?.record({key:'journey:sketch-'+m.id,kind:'journey',title:m.title+' · '+s.view.label,
        detail:m.question,href:'atlas.html#world='+m.year+'&at='+(s.view.site||m.id)+'&open='+s.token});
    }
    function open(s){
      trail.enter(s.token);
      panel(s.item.year+' 年 · '+s.item.title,page(s));remember(s);
    }
    function change(n){
      const sheet=document.querySelector('#drawer .geoStudy');
      const before=sheet&&GeoSketch.get(sheet.dataset.state);
      if(!before||before.n===n)return;
      const after=GeoSketch.at(before.item.id,n);
      if(!after)return;
      trail.replaceStep(before.token,after.token);
      const temp=document.createElement('template');temp.innerHTML=page(after);
      const next=temp.content.firstElementChild;
      sheet.dataset.state=after.token;
      sheet.querySelector('.inkDiagram').dataset.eye=String(n);
      sheet.querySelector('svg').setAttribute('aria-label',next.querySelector('svg').getAttribute('aria-label'));
      const diagram=sheet.querySelector('.inkDiagram');
      diagram.querySelectorAll('.inkPin').forEach(pin=>pin.remove());
      diagram.append(...next.querySelectorAll('.inkPin'));
      for(const b of sheet.querySelectorAll('[data-see-sketch]'))b.setAttribute('aria-pressed',Number(b.dataset.seeSketch)===n);
      sheet.querySelector('.inkWords').replaceChildren(...next.querySelector('.inkWords').childNodes);
      remember(after);
    }
    return {open,change};
  }
  root.GeoSketchView={create};
})(globalThis);
