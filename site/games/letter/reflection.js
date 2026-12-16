(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.LetterReflection=api;})(globalThis,function(){
  function build(state) {
    if (!state?.ending || !Array.isArray(state.path) || !Array.isArray(state.log)) return [];
    const cards=[];
    const ferry=state.path.findIndex(id=>['repair','boards','alone'].includes(id));
    if(ferry>=0){
      const log=state.log[ferry],together=state.path[ferry]!=='alone';
      cards.push({title:together?'你为同渡的人留了时间':'你把军报放在了这次渡水的前面',choice:log.choice,consequence:log.after,cost:log.time,
        chapter:41,paragraph:'c041-p022',quote:'吾安忍棄之',
        connection:'第41回，刘备在赶路与不肯弃民之间作出选择。带着你这一局在渡口的取舍，再看他的处境：护送更多人，会怎样改变行进的速度？游戏渡口与候渡人家为本站虚构。'});
    }
    const report=state.path.findIndex(id=>['evidence','uncertain','silent'].includes(id));
    const index=report>=0?report:state.path.length-1;
    if(index>=0){const log=state.log[index];cards.push({title:report>=0?(state.path[index]==='evidence'?'你把核实过的疑点交给了书吏':state.path[index]==='uncertain'?'你把已知与待查的消息分开了':'你选择只交原信'):'这一步，把你带到了本局的终点',choice:log.choice,consequence:log.after,cost:log.time,
      chapter:49,paragraph:'c049-p019',quote:'舉火為號',
      connection:'第49回，周瑜用旗号、火号协调各路军队。信号如何被辨认、消息如何送到，会影响不同人的行动。游戏中的真假改令是虚构，借此回看原文里的调度。'});}
    return cards;
  }
  return {build};
});
