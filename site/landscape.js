// Geographic reference only. Miniatures indicate place types, not reconstructed buildings.
(function(root){
  'use strict';
  const bounds={west:92.8125,east:129.375,north:45.08903556483102,south:19.31114335506464};
  const mini={
    luoyang:0,changan:0,xuchang:0,xudu:0,chengdu:1,yecheng:1,xiangyang:1,hanzhong:1,jiangling:1,xuzhou:1,
    jianye:2,jingzhou:2,jiangxia:2,chaisang:2,changsha:2,jingkou:2,hefei:1,xinye:1,wancheng:1,
    chibi:3,wulin:3,sanjiangkou:3,fankou:3,hanjin:3,hanjinkou:3,ruxukou:3,
    jiange:4,tongguan:4,yangpingguan:4,fuguan:4,hulao:4,jiamengguan:4,xiegu:4,qishan:4,
    zhuojun:5,longzhong:5,baidicheng:6,ganlusi:6,maicheng:1,xiaopei:1,
    guandu:7,yiling:7,wuzhangyuan:7,dingjunshan:7,changbanpo:8,huarong:8,xiaoyaojin:8
  };
  const source=id=>root.Folio?.landscape?.[id]||'images/landscape/'+id+'.webp';
  const credits='Mapzen Terrain Tiles · GMTED2010 / SRTM © USGS · ETOPO1 NOAA';
  function leaflet(group,pane){
    const {north,south,west,east}=bounds;
    return root.L.imageOverlay(source('mercator'),[[south,west],[north,east]],{
      className:'ink-relief',interactive:false,...(pane?{pane}:{})
    }).addTo(group);
  }
  root.Mountains={bounds,mini,source,credits,leaflet};
})(globalThis);
