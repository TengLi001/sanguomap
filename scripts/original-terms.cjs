// Search spellings from this edition. These expand a text search, not the
// timeline or the roster of encounters. Retain the literal matched spelling.
const readings={
  // These variant titles are retained as written in the edition. The two
  // 郭 figures in chapters 91 and 105–119 must remain separate.
  董太后:['董后'],何太后:['何后'],董贵妃:['董妃','董贵人'],伏皇后:['伏后'],
  司马徽:['水镜先生'],孟节:['万安隐者'],刘氏:['刘夫人'],曹贵人:['曹后'],
  甄氏:['甄夫人'],毛皇后:['毛氏','毛后'],郭皇后:['郭夫人','郭太后'],辛宪英:['辛氏宪英'],
  陈登:['陈元龙'],刘禅:['阿斗'],曹丕:['子桓'],刘表:['景升'],徐庶:['元直','单福'],郭嘉:['郭奉孝'],
  羊祜:['羊叔子'],管辂:['管公明'],孙尚香:['孙夫人'],卞太后:['卞氏'],
  // 36.16 names 徐庶 as 单福. The unqualified 奉孝 also occurs
  // in the introduction to 刘理 at 77.24. See original-spellings.cjs.
  // Checked against 1.8 / 69 / 70.1 / 102 / 110.1 / 120.42.
  朱儁:['朱隽'],金祎:['金袆'],雷铜:['雷同'],杜睿:['杜叡'],毌丘俭:['毋丘俭'],吾彦:['吴彦'],
  // Additional literal searches. No new scene descriptions are required.
  宋忠:[],吴兰:[],孙韶:[],辛毗:[],陈群:[],陈泰:[],马良:[],董允:[],赵累:[],王累:[]
};
// Keep the customary name, and the character 乾 in the given name.
const introductions={孙干:'孙乾',吉太:'吉平'};
module.exports={readings,introductions};
