// Search spellings from this edition. These expand a text search, not the
// timeline or the roster of encounters. Retain the literal matched spelling.
const readings={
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
