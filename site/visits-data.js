// Three visits in the local Gutenberg text. Displayed quotes always lead to
// their actual paragraph, including the lines which do not belong in the letter.
(function(root){
  const passages={
    first:['37.9','蒼天如圓蓋，陸地似棋局。'],
    field:['37.10','乃臥龍先生所作也。'],
    titles:['37.12','漢左將軍宜城亭侯領豫州牧皇叔劉備特來拜見先生。'],
    gate:['37.12','你只說劉備來訪。'],
    friend:['37.13','吾非孔明，乃孔明之友，博陵崔州平也。'],
    winter:['37.17','山如玉簇，林似銀床。'],
    inn:['37.21','吾乃潁川石廣元，此位是汝南孟公威。'],
    brother:['37.24','玄德呵開凍筆，拂展雲箋'],
    verse:['37.23','聊寄傲於琴書兮，以待天時。'],
    fate:['37.14','順天者逸，逆天者勞'],
    letter:['37.25','雖有匡濟之誠，實乏經綸之策。'],
    bridge:['37.28','此非臥龍家兄，乃家兄岳父黃承彥也。'],
    newyear:['37.30','光陰荏苒，又早新春。'],
    road:['38.2','離草廬半里之外，玄德便下馬步行'],
    still:['38.3','玄德拱立階下。'],
    turn:['38.4','見先生翻身將起，忽又朝裡壁睡著。'],
    wait:['38.4','且勿驚動。'],
    awake:['38.5','大夢誰先覺？平生我自知。草堂春睡足，窗外日遲遲。'],
    reply:['38.7','昨觀書意，足見將軍憂民憂國之心'],
    chart:['38.8','此西川五十四州之圖也。'],
    ally:['38.8','此可用為援，而不可圖也。'],
    west:['38.8','先取荊州為家，後即取西川建基業'],
    question:['38.9','但荊州劉表、益州劉璋，皆漢室宗親，備安忍奪之？'],
    yes:['38.11','將軍既不相棄，願效犬馬之勞。'],
    home:['38.12','汝可躬耕於此，勿得荒蕪田畝。待吾功成之日，即當歸隱。'],
    after:['38.13','只因先主丁寧後，星落秋風五丈原。']
  };
  const scenes=[
    {act:'一顾',art:'grove',caption:'卧龙冈 · 初访',title:'三顾草庐',lead:'刘备还没见到孔明，先听见了他的歌。循歌声去叩柴门，看看这一趟能留下什么。',ref:'first',cta:'循声问路',next:'再赴隆中',
     alt:'田间两人荷锄，一座茅庐掩在竹林间，右边有人拄杖走来。',
     spots:[
       ['田间',14,49,'谁在作歌','唱歌的是农夫，作歌的却是卧龙。刘备勒住马，向他们打听去处。山南的高冈上，疏林里有一座茅庐。','field'],
       ['柴门',51,56,'只说两个字','刘备报上一长串官爵。童子听完，回了一句「我记不得许多名字。」','titles'],
       ['归途',86,49,'差点认错人','回程遇到一位持杖的先生，刘备连忙下马。来人是孔明的朋友崔州平。他也在找孔明。','friend']
     ]},
    {act:'二顾',art:'snow',caption:'卧龙冈 · 隆冬',title:'风雪又来',lead:'新野传来消息，卧龙回来了。雪越下越大，快到草庐时，酒肆里又飘出歌声。',ref:'winter',cta:'下马入店',next:'新春再往',
     alt:'大雪里，路旁酒肆透着灯火，远处有茅庐，桥上有人骑驴而来。',
     spots:[
       ['酒肆',14,47,'谁是卧龙','一人唱功名未成，一人唱独善其身。刘备进门就问，二位谁是卧龙？两人都是卧龙的朋友。','inn'],
       ['草堂',52,44,'呵开冻笔','炉旁读书的少年是孔明的弟弟诸葛均。两次落空，刘备向他借来纸笔，给孔明留下一封信。','brother'],
       ['雪桥',82,45,'老先生来了','留信出门，童子忽然招手。桥上老人骑驴吟诗，刘备又认错了。这一次来的是孔明的岳父黄承彦。','bridge']
     ]},
    {act:'三顾',art:'springlight',caption:'卧龙冈 · 新春',title:'半里之外',lead:'冬去春来。第三次走这条路，刘备远远就下了马。今天，他能走到哪一步？',ref:'newyear',cta:'走近草堂',next:'请童子挂图',
     alt:'刘备在堂前拱手等候，竹影落在阶上，孔明正在午睡，案上有一卷书。',
     spots:[
       ['来路',23,32,'半里下马','头两次到庄前才下马。这一回还隔着半里路，刘备就改为步行。迎面遇见诸葛均，他说哥哥昨晚已回。','road'],
       ['阶下',48,62,'候在阶下','童子说先生在家，只是午睡未醒。关、张留在门外，刘备轻轻走进去。','still'],
       ['茶叙',81,39,'信有回音','醒后更衣，宾主落座。茶罢，孔明先提起了昨日读到的信。那支冻住的笔，终于等来回音。','reply']
     ]}
  ];
  const eventRefs={e125:'gate',e126:'brother',e127:'still',e129:'west'};
  const labels=['一顾','二顾','三顾','挂图','余韵'];
  const key='sanguomap-visits-v1';
  // A shareable reading position is independent of earned seals and the long-reading leaf.
  const fresh=()=>({page:0,spot:0,seen:0,cut:0,letter:0,wait:0,map:0});
  function encode(s){return [s.page,s.spot,s.seen,s.cut,s.letter,s.wait,s.map].join('.')}
  function decode(code){
    if(typeof code!=='string'||!/^([0-4])\.[0-3]\.([0-9]|[1-9][0-9]{1,2})\.[0-7]\.[01]\.[0-2]\.[0-2]$/.test(code))return null;
    const [page,spot,seen,cut,letter,wait,map]=code.split('.').map(Number);
    if(seen>511||page>2&&spot||page>0&&cut!==7||page>1&&!letter||page>2&&wait!==2||page>3&&map!==2)return null;
    if(spot&&!(seen&(1<<(page*3+spot-1))))return null;
    if(cut&&!(seen&2)||letter&&!(seen&16)||wait&&!(seen&128))return null;
    if((seen&504)&&cut!==7||(seen&448)&&!letter||((seen&256)||map)&&wait!==2)return null;
    return {page,spot,seen,cut,letter,wait,map};
  }
  function done(s,i=s.page){return [s.cut===7,!!s.letter,s.wait===2,s.map===2,true][i]}
  function visited(s,i){return !!(s.seen&(1<<i))}
  function count(s){return s.seen.toString(2).split('1').length-1}
  function choose(s,n){
    if(s.page>2||![1,2,3].includes(n)||s.page===2&&n===3&&s.wait!==2)return false;
    s.spot=n;s.seen|=1<<(s.page*3+n-1);
    return true;
  }
  function page(s,to){
    if(!Number.isInteger(to)||to<0||to>4||labels.slice(0,to).some((_,i)=>!done(s,i)))return false;
    s.page=to;s.spot=0;return true;
  }
  const api={passages,scenes,eventRefs,labels,key,fresh,encode,decode,done,visited,count,choose,page};
  if(typeof module==='object')module.exports=api;
  else root.Visits=api;
})(globalThis);
