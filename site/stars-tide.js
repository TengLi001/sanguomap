// The clock follows the reading, never a reconstructed biography.
// Sample any moment without replaying previous frames, including when scrubbing backwards.
(function(root){
  const clamp=x=>Math.max(0,Math.min(1,x));
  function smooth(n){const x=clamp(n);return x*x*(3-2*x)}
  const lerp=(a,b,u)=>a+(b-a)*u;
  const nests={north:[.50,.24,'#86bfff'],shu:[.26,.68,'#6ff5ca'],wu:[.75,.65,'#ff9769']};
  const milestones=[[184,'桃园'],[190,'群雄'],[200,'官渡'],[208,'赤壁'],[219,'麦城'],[234,'五丈原'],[263,'绵竹'],[280,'归一']];
  const chapters=[
    [184,'桃园初照','三人同拜，约定了一个谁也等不到的日子。'],
    [189,'宫门内外','宫门关上，长乐宫外的人还在等何进。'],
    [190,'群雄并起','袁绍请刘备入座，关羽和张飞站在他身后。'],
    [196,'江上新声','孙坚当年的旧将，随孙策再一次出发。'],
    [200,'官渡夜深','庭中仰望星空的沮授，今夜还在等袁绍醒来。'],
    [201,'河北风散','渡口立起一座墓，河北的故事还在往下写。'],
    [207,'草庐有客','牧童吹笛，老人骑驴。谁才是卧龙先生？'],
    [208,'三分星河','大江之上，三片星光向赤壁靠拢。'],
    [209,'余波未平','隔江相望的人，渐渐又各自上路。'],
    [219,'一代星陨','从麦城到白帝城，桃园的三颗星先后坠落。'],
    [224,'旧席新客','年轻时曾在一旁侍立的人，走到了众人面前。'],
    [234,'秋尽五丈原','草庐里等来的一声回答，到这里归于寂静。'],
    [235,'长夜有继','有人记得旧日的嘱托，有人第一次走进书中。'],
    [249,'洛阳风起','上一代人的名字，在他们的儿女口中响起。'],
    [263,'城上城下','诸葛瞻出了城，十九岁的诸葛尚还在城头。'],
    [264,'江山易主','成都的风波平息，洛阳又摆下一席酒。'],
    [278,'隔江故人','翻回那几页未记年月的往来，两岸曾互赠酒药。'],
    [280,'江流依旧','桃园已远。留在天上的，是这一卷书读过的人。']
  ];
  function create(model){
    const group=new Map(),count={};
    for(const c of model.camps.values())for(const id of c.ids)group.set(id,c.id);
    const stars=[...model.debuts].sort((a,b)=>a[1].order-b[1].order).map(([id,first],i)=>{
      const camp=group.get(id)||'lords',slot=count[camp]||0;
      count[camp]=slot+1;
      const scenes=model.list(id),seen=[],memory=[];
      for(const s of scenes){
        const kind=s.roles.get(id).kind;
        if(kind==='memory')memory.push(s.year);
        if(!s.recalled&&['meet','solo','death'].includes(kind))seen.push(s.year);
      }
      // Names known only through the undated flashback get a hollow glyph.
      return {id,i,camp,slot,person:model.people.get(id),first,seen,memory,
        start:seen[0]??first.year,end:seen.at(-1),death:model.deaths.get(id)?.year};
    });
    function sample(t){
      const year=Math.floor(t),phase=t-year;
      const gather=smooth((t-201)/7)*(1-smooth((t-212)/12)),wash=smooth((t-264)/17);
      const visible=[];
      for(const s of stars){
        if(year<s.start)continue;
        const {i,camp,slot,death,end}=s;
        const birth=s.start===year&&end!==undefined,fall=death===year,dead=death<year;
        const echo=s.memory.includes(year),present=s.seen.includes(year);
        const fading=end===undefined||year>end;
        let light=.64;
        if(echo||present)light=1;
        else if(dead||end===undefined)light=.08;
        else if(fading)light=.13+.48*(1-smooth((t-end-1)/5));
        const a=i*2.399963+.005*t,r=.15+.33*Math.sqrt((i*.41421356+.17)%1);
        let x=.5+Math.cos(a)*r,y=.5+Math.sin(a)*r;
        if(nests[camp]){
          const [cx,cy]=nests[camp],b=slot*2.4+.032*t,d=.037*Math.sqrt(slot+.6);
          x=lerp(x,cx+d*Math.cos(b),gather);
          y=lerp(y,cy+d*1.26*Math.sin(b),gather);
        }else{
          x=lerp(x,.5+.48*Math.cos(a),gather);
          y=lerp(y,.5+.48*Math.sin(a),gather);
        }
        // A river of remnants, with the last generation still above it.
        if(dead||fading){
          const drift=wash*smooth((t-(death??end??t))/6);
          x=lerp(x,.02+.96*((i*.61803)%1),drift);
          y=lerp(y,.62+.16*Math.sin(x*6.2)+.18*Math.sin(i*4.2),drift);
        }
        const priority=fall?9:echo?8:birth?7:present?6:dead||fading?0:1;
        const rise=birth?smooth((phase-(year===184&&i>2?.32:0))/.45):1;
        visible.push({...s,x,y,rise,birth,fall,dead,echo,present,fading,light,priority});
      }
      return {year,phase,gather,wash,visible,chapter:chapters.findLast(c=>year>=c[0])};
    }
    return {stars,sample};
  }
  const api={create,nests,milestones,smooth};
  if(typeof module==='object')module.exports=api;else root.StarTide=api;
})(globalThis);
