// The story directory links into the same games without loading their engines.
(function(root){
  'use strict';
  const items=[
    {id:'qin',name:'空城听琴',year:228,place:'xicheng',town:'西城',image:'xicheng',
      chapter:95,terms:['空城计','空城','古琴','听琴','城楼琴声','抚琴','弹琴'],paragraphs:[10,11,12],figures:['诸葛亮','司马懿','司马昭'],event:'e343',
      scenes:['strings','doubt'],description:'记住城楼上的琴声'},
    {id:'oars',name:'草船借箭',year:208,place:'sanjiangkou',town:'三江口',image:'watercamp',
      chapter:46,terms:['草船','取箭','孔明借箭','借箭','雾中取箭','擂鼓','江雾'],paragraphs:[7,8,9,10],
      figures:['诸葛亮','鲁肃','曹操'],event:'e157',scenes:['fog'],description:'雾中移船，让两舷都接满箭'},
    {id:'water',name:'街亭汲水',year:228,place:'jieting',town:'街亭',image:'jieting',
      chapter:95,terms:['汲水','马谡失街亭','街亭之战','断水','取水','街亭取水'],paragraphs:[4,6,7],
      figures:['马谡','王平','张郃'],event:'e341',scenes:['twoviews','isolated'],description:'在山路被封之前，送回三担水'}
  ];
  const route=g=>'world='+g.year+'&at='+g.place+'&play='+g.id;
  const find=term=>items.filter(g=>term&&(g.name===term||term.length>1&&g.name.includes(term)||g.terms.includes(term)));
  const api={items,route,find};
  if(typeof module==='object')module.exports=api;else root.InterludeCatalog=api;
})(globalThis);
