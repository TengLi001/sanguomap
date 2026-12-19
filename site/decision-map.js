// The map pauses on one of the original nine dilemmas. It never changes a
// territory, year or person in response to a counterfactual choice.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./journey-data'),require('./journey-choices'),require('./atlas-address'));
  else root.DecisionMap=factory(root.AtlasJourneyData,root.ChibiChoices,root.AtlasAddress);
})(globalThis,function(data,choices,address){
  'use strict';
  const {stages}=data;
  const places=['xiangyang','changbanpo','chaisang','wulin','wulin','wulin','chibi','wulin','huarong'];
  const byPerson={刘琮:0,刘备:1,孙权:2,曹操:5,周瑜:6,程昱:7,关羽:8};
  const byPage={'jing-chase':1,'banks-cao':5,'banks-bei':1,'banks-quan':2,'banks-yu':6,flight:1,allies:2,fire:7};
  const byCity={xiangyang:0,changbanpo:1,chaisang:2,jiangxia:2,wulin:5,chibi:6,huarong:8};
  function get(token){
    const m=/^choice-([0-8])(?:-([12]))?$/.exec(token);
    if(!m)return null;
    const step=+m[1],pick=+(m[2]||0),s=stages[step],d=choices.dilemmas[step];
    const n=pick?+s.quote.paragraph.split('-p')[1]:d.paragraph;
    return {step,pick,s,d,token,n,ref:s.chapter+'.'+n,quote:pick?s.quote.text:d.clue};
  }
  function match({year,place,turn,actor,hero,moment,pair}){
    if(year!==208||pair||moment)return null;
    const step=hero?stages.findIndex(s=>s.unit===hero.part?.id):
      turn?byPage[turn.key]:actor?byPerson[actor.name]:byCity[place];
    return get('choice-'+step);
  }
  function citation(token,ref){
    const p=get(token);
    return p?.ref===ref?p.quote:null;
  }
  function launch(origin,card){
    const p=new URLSearchParams({step:card?.step||0});
    if(!card?.pick)p.set('phase','before');
    else p.set('picks',choices.choose(choices.blank,card.step,card.pick));
    return 'journey.html#'+p+address.append(origin);
  }
  function cover(card){
    const {d,token,step}=card;
    return {action:'data-choice="'+token+'"',id:places[step],tag:'208 年 · 演义推演 · 赤壁第 '+(step+1)+' 幕',
      title:d.role+' · '+d.title,detail:'替'+d.role+'作一次选择，再看原著'};
  }
  function link(card){
    return card?'<button class="decisionLink" data-choice="'+card.token+'"><small>演义推演</small>若你是'+card.d.role+'　→</button>':'';
  }
  function draw(card,{cn,text,row,off,origin,back}){
    const {step,pick,token,n,quote,s,d}=card;
    const line='<button class="choiceQuote" data-choice-read="'+token+'"><span>'+text(cn(quote))+'</span>'+
      '<small>《三国演义》第 '+s.chapter+' 回 · 第 '+n+' 段　↗</small></button>';
    const prompt='<p>'+text(d.prompt)+'</p><h3>若你是'+d.role+'</h3>'+
      '<div class="twoWays">'+d.options.map(([title],i)=>row('data-choice="'+token+'-'+(i+1)+'"','甲乙'[i],text(title))).join('')+'</div>'+
      '<p class="localNote">两种选择是情境推演。选完再读书里发生的事。</p>';
    const result=()=>{
      const [choice,cost]=d.options[pick-1];
      const onward=off?'':'<a class="indexEntry" href="'+launch(origin,card)+'"><strong>继续</strong><span>带上选择去赤壁九幕</span><i>↗</i></a>';
      const again=back?'<button class="choiceAgain" data-act="pop">换个选择</button>':'';
      return '<h3>'+text(choice)+'</h3><p>'+text(cost)+'</p><div class="choiceThen">演义里发生了什么</div>'+
        '<p>'+text(s.after)+'</p>'+line+onward+again;
    };
    const stamp='赤壁九幕 · '+(step+1)+' / 9';
    const body='<section class="oneChoice"><small>'+text(d.where)+' · '+text(d.role)+' · '+(pick?'你的推演':'演义推演')+'</small>'+
      (pick?result():'<h3>'+text(d.title)+'</h3>'+line+prompt)+'</section>';
    return {title:stamp,body};
  }
  return {get,match,citation,launch,cover,link,draw};
});
