// Compare places along today's water, without interpreting it as a historical
// navigable route. Each group is a reading selection, not a watershed boundary.
(function(root){
  'use strict';
  const {canonical}=typeof module==='object'?require('./localities'):root.Localities;
  const specs=[
    {id:'han',name:'汉水',terms:['汉水','汉江','汉水上游','汉水中游','沿汉水'],focus:'hanshui',
      title:'从汉中望向襄樊',
      zones:[
        ['汉中','hanzhong','yangpingguan tiandangshan dingjunshan hanshui hanzhong'],
        ['襄樊','xiangyang','mianshui hanmiddle longzhong tanxi xianshan zengkouchuan fancheng xiangyang'],
        ['下游','xiakou','hanjin jiangxia xiakou']
      ]},
    {id:'jiang',name:'长江',terms:['长江','大江','沿江','沿长江','长江沿岸'],focus:'chibi',
      title:'从巴郡到京口',
      zones:[
        ['川峡','baidicheng','bajun baidicheng wushan zigui'],
        ['荆州','jiangling','maanshan yiling xiling xiaoting yidu jiangling nanjun jingzhou gongan huarong'],
        ['赤壁','chibi','baiqiu wulin chibi nanpingshan lukou jiangxia xiakou wuchang fankou chaisang'],
        ['江东','jianye','ruxukou niuzhu jianye jingkou shenting ganlusi']
      ]},
    {id:'huang',name:'黄河',terms:['黄河','沿黄河','黄河沿岸'],focus:'tongguan',
      title:'从潼关到仓亭',
      zones:[
        ['潼关','tongguan','huayin tongguan hongnong'],
        ['荥阳','xingyang','sishui xingyang chenggao hulao zhongmu suanzao'],
        ['仓亭','cangting','yanzhou cangting']
      ]}
  ];
  const short=p=>p.name.split('（')[0];
  function create({geo,places,cities,stars,thread,channel,channels,course}){
    const curves=channels(geo.rivers);
    // Only join continuous segments whose endpoints agree.
    function han(){
      const parts=curves.get('汉水').map(path=>path.slice()).sort((a,b)=>Math.min(a[0].lng,a.at(-1).lng)-Math.min(b[0].lng,b.at(-1).lng));
      const path=[];
      for(const part of parts){
        if(part.at(-1).lng<part[0].lng)part.reverse();
        if(path.length){
          if(path.at(-1).lng!==part[0].lng||path.at(-1).lat!==part[0].lat)throw Error('Han river joint');
          part.shift();
        }
        path.push(...part);
      }
      return path;
    }
    const indexed=new Map(),regional=new Map(),cached=new Map();
    function route(key){
      if(indexed.has(key))return indexed.get(key);
      const item=specs.find(s=>s.id===key);
      if(!item)return null;
      const zones=item.zones.map(([name,base,ids],i)=>({i,name,base,ids:ids.split(' ')}));
      const ids=zones.flatMap(q=>q.ids);
      const paths=item.id==='han'?[han()]:item.id==='jiang'?[channel(geo,places).river]:
        curves.get('黄河').filter(segment=>segment.length>10);
      // A small gap in the two modern Yellow River polylines stays a gap.
      // Each visible line is drawn independently, with no synthetic bridge.
      const list=paths.map(path=>{
        const c=course(path,places);
        const first=ids[0],last=ids.at(-1);
        const start=c.berth(first),end=c.berth(last);
        if(start===end)return [];
        return c.leg(first,last).section();
      }).filter(path=>path.length>1);
      const line=item.id==='han'?paths:list;
      const points=ids.map(id=>places[id]).concat(line.flat());
      const keys=[...new Set(ids.flatMap(id=>cities.read(id).keys))].sort((a,b)=>a-b);
      const dates=new Map(keys.map(y=>[y,ids.map(id=>cities.read(id).dates.get(y)).find(Boolean)]));
      const between=year=>({today:dates.get(year),prev:keys.findLast(y=>y<year),next:keys.find(y=>y>year)});
      const water={...item,zones,ids,line,points,keys,dates,between};
      indexed.set(key,water);
      for(const id of ids){
        if(!regional.has(id))regional.set(id,[]);
        regional.get(id).push(water);
      }
      return water;
    }
    const setup=()=>{for(const item of specs)route(item.id)};
    function at(id){setup();return regional.get(canonical(id))||[]}
    function find(term){return route(specs.find(s=>s.terms.includes(term))?.id)}
    function evidence(id,year){
      const cacheKey=id+'.'+year;
      if(cached.has(cacheKey))return cached.get(cacheKey);
      const day=cities.read(id).dates.get(year);
      const actor=day?.actors[0];
      const acts=day?.events||[];
      let scene,who,name;
      if(!actor&&acts.length&&stars){
        const model=stars();
        for(const e of acts){
          for(const s of model.scenes){
            if(s.year!==year||s.event!==e.id||s.recalled)continue;
            for(const g of s.groups){
              if(!['meet','death','solo'].includes(g.kind))continue;
              who=g.ids.find(v=>{
                if(!e.figures.includes(model.people.get(v)?.name))return false;
                const point=thread().moment(s.id,v);
                return point?.certainty==='scene'&&point.city.id===id;
              });
              if(who){scene=s;name=model.people.get(who).name;break}
            }
            if(scene)break;
          }
          if(scene)break;
        }
      }
      const title=actor?actor.action:scene?scene.title:acts[0]?.title||day?.annual?.title||day?.chapters[0]?.heading;
      const score=actor?6:scene?5:acts.length?4:day?.annual?3:day?.chapters.length?2:day?.proof?1:0;
      const source=actor?'史事':acts.length?'演义':day?.annual?'史事':day?.chapters.length?'大势':day?.proof?'考订':'';
      const result={id,year,where:short(places[id]),actor,scene,who,events:acts,name:actor?.name||name||'',title,score,source};
      cached.set(cacheKey,result);
      return result;
    }
    function choices(key,id,value){
      const water=route(key);
      if(!water?.ids.includes(id)||!value||typeof value!=='string'||value.length>80)return [];
      const list=value.split('.').map(canonical);
      if(list.some(token=>!water.ids.includes(token)))return [];
      return water.zones.filter(z=>!z.ids.includes(id)).map(z=>list.find(k=>z.ids.includes(k))).filter(Boolean);
    }
    function changeYear(key,id,year){
      const water=route(key);
      if(!water||!water.dates.has(year)||cities.read(id).dates.has(year))return id;
      return view(key,id,year)?.live[0]?.id||id;
    }
    function view(key,id,year,pinned=[]){
      const water=route(key);
      if(!water?.ids.includes(id))return null;
      const zones=water.zones.map(z=>{
        const rows=z.ids.map(k=>evidence(k,year));
        const selected=z.ids.includes(id);
        const representative=rows.find(r=>r.id===id)||rows.find(r=>pinned.includes(r.id))||rows.slice().sort((a,b)=>
          b.score-a.score||Number(b.id===z.base)-Number(a.id===z.base))[0];
        return {...z,rows,selected,current:representative};
      });
      const here=zones.find(z=>z.selected);
      const live=zones.flatMap(z=>z.rows).filter(r=>r.score>0).sort((a,b)=>b.score-a.score);
      return {id,year,water,zones,here,live};
    }
    function start(water,year){
      if(water.id==='han'&&year===219)return 'hanshui';
      return view(water.id,water.focus,year).live[0]?.id||water.focus;
    }
    return {route,at,find,evidence,view,start,choices,changeYear};
  }
  const api={create,specs};
  if(typeof module==='object')module.exports=api;else root.WaterAtlas=api;
})(globalThis);
