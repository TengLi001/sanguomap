// The score is in seconds. A shot selects a passage, never a new meeting or death.
(function(root){
 const cuts=[
  ['桃园','桃园一盏春风',8,[
   [0,'oath','花未落，三个人已经把往后一生说给彼此听。']]],
  ['会盟','十八路诸侯',9,[
   [0,'oneleader','十七镇应檄，连同发檄的曹操，向同一座盟坛而来。'],
   [4.4,'alliance','曹操推举袁绍。十年后，二人将在官渡隔营相望。']]],
  ['赤壁','赤壁燃天',11,[
   [0,'sails','隔江只看得见帆。黄盖在第三只船上。'],
   [5.3,'wake','江心火起，周瑜的船也到了。']]],
  ['三谢','桃园三谢',15,[
   [0,'autumn','麦城。关羽先走了，桃园里少了一角。'],
   [5,'night','阆中。张飞去后，只剩当年最年长的那个人。'],
   [10,'echo','白帝城。最后一颗星，落在最初的誓言里。']]],
  ['北斗','北斗将倾',12,[
   [0,'dipper','孔明让人扶他出帐，指着北斗间一颗昏暗的星。'],
   [4.3,'wind','众将走到榻前，等不到他的回答。'],
   [6,'redstar','魏营那头，司马懿看见赤星向西南坠去，三投再起。']]],
  ['归江','浪花淘尽英雄',16,[
   [0,'chair','洛阳留着最后一个座位。江水把一路的星光带向东边。'],
   [9,'oath','江面静下来。风里又有了桃花。'],
   [12.8,'oath','滚滚长江东逝水，浪花淘尽英雄。']]]
 ];
 let total=0;
 const chapters=cuts.map(([name,title,length,shots],index)=>{
  const start=total;total+=length;
  return {name,title,length,shots,index,start};
 });
 function sample(model,seconds){
  const t=Math.max(0,Math.min(total,Number(seconds)||0));
  const part=chapters.findLast(c=>t>=c.start),local=t-part.start;
  const beat=part.shots.findLastIndex(([offset])=>local>=offset);
  const [,key,caption]=part.shots[beat],scene=model.byId.get(key);
  const reprise=part.index===5&&beat>=1;
  return {part,local,beat,caption,scene,reprise,closing:reprise&&beat===2,year:reprise?model.last:scene.year};
 }
 const api={chapters,total,sample,opening:{ref:'1.2',quote:'滾滾長江東逝水，浪花淘盡英雄。'}};
 if(typeof module==='object')module.exports=api;else root.StarPoem=api;
})(globalThis);
