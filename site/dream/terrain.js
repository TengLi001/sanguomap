// The two horizontal world axes are east and south in atlas-map units, relative to 赤壁.
// The same camera projects the mesh, the ink strokes and the interactive place marker.
// Mirror the chart rectangle in atlas.css and the 3.15x river framing in atlas-map.js.
// This composition is for the opening pullback. The voyage frames each leg separately.
function landing(w,h){
  const wide=h<=530&&w<=950&&w>h,small=wide||w<=830;
  const margin=small?0:Math.min(440,w*(w<=1100?.35:.33));
  const top=wide?58:small?100:77;
  const height=wide?Math.max(245,h-136):small?Math.min(420,Math.max(250,.35*h)):Math.max(565,h-187);
  const unit=3.15*Math.min((w-margin)/(small?18:21),height/(small?13:15.8));
  return {x:(w+margin)/2,y:top+height*.465,unit};
}
function cameraAt(t,w,h){
  const low=smooth(2.5,5.8,t)*(1-smooth(7.6,10.95,t));
  const pull=smooth(7.85,11.45,t), drift=smooth(3.1,9.5,t);
  const az=low*(1.61-.34*drift),pitch=1.57079633-low*1.419;
  const end=landing(w,h),settle=smooth(9.45,11.65,t);
  const focus=[low*(-.068+.24*drift),low*(.024-.104*drift)];
  const range=mix(mix(mix(2.0,3.3,pull),.79-.35*drift,low),h*.92/end.unit,settle);
  const right=[Math.cos(az),Math.sin(az)],up=[Math.sin(pitch),Math.cos(pitch)];
  const scale=1.84,offset=-.14*low+settle*(1-2*end.y/h),shift=settle*(2*end.x/w-1);
  function project(x,y,z=0){
    x-=focus[0];y-=focus[1];
    const d=x*right[1]-y*right[0], depth=range+d*up[1]-z*up[0];
    const k=.5*h*scale/depth;
    return [w*(1+shift)/2+k*(x*right[0]+y*right[1]),h*(1-offset)/2-k*(d*up[0]+z*up[1]),depth];
  }
  return {right,up,focus,range,offset,shift,scale,low,pull,project};
}

function terrain(canvas,img){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl)throw Error('WebGL 2 unavailable');
  const common=`#version 300 es
    precision highp float;
    uniform sampler2D field;
    uniform vec2 viewport, axis, tilt, target;
    uniform float span, lens, offset, shift, radius, time, low, pull, rise, night;
    vec2 uv(vec2 p){return p/span+.5;}
    float heightAt(vec2 p){
      vec2 data=textureLod(field,uv(p),0.).rg;
      return smoothstep(.20,.44,data.g)*(.60*pow(data.r,1.37)+.004)*rise;
    }
  `;
  const atmosphere=`
    out vec4 frag;
    float hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
    }
    float clouds(vec2 p){return .55*noise(p)+.29*noise(p*2.13)+.16*noise(p*5.27);}
    vec2 screen(){return (gl_FragCoord.xy-.5*viewport)/viewport.y;}
    float sundir(){return min(.18,.19*viewport.x/viewport.y);}
    vec3 haze(float x){return mix(vec3(.39,.58,.57),vec3(1.,.74,.4),exp(-abs(x-sundir())*3.4));}
    vec4 finish(vec3 rgb){
      vec2 q=gl_FragCoord.xy/viewport-.5;
      float light=dot(rgb,vec3(.3,.55,.15));
      vec3 dusk=vec3(.026,.04,.085)+rgb*vec3(.24,.23,.33)+vec3(.87,.19,.03)*pow(light,2.8);
      rgb=mix(rgb,dusk,night);
      return vec4(rgb*(1.-.54*dot(q,q))+(hash(gl_FragCoord.xy)-.5)*.042,1.);
    }
  `;
  function program(v,f){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(type);gl.shaderSource(s,common+src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const uniforms={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const key=gl.getActiveUniform(p,i).name; uniforms[key]=gl.getUniformLocation(p,key);
    }
    return values=>{
      gl.useProgram(p);
      for(const [key,v] of Object.entries(values))if(uniforms[key]){
        if(Array.isArray(v))gl.uniform2fv(uniforms[key],v);
        else gl.uniform1f(uniforms[key],v);
      }
    };
  }
  const sky=program(`
    void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}
  `,atmosphere+`
    void main(){
      vec2 p=screen();float horizon=.5*(offset+lens*tilt.x/max(tilt.y,.01));
      float y=p.y-horizon;
      vec2 delta=vec2(p.x-sundir(),y-.097);
      float sun=length(delta);
      float veil=clouds(p*vec2(4.,28.)+vec2(time*.03,0.));
      vec3 col=mix(haze(p.x),vec3(.045,.19,.25),smoothstep(-.05,.42,y+.14*(veil-.5)));
      col+=vec3(.2,.125,.06)*(veil-.35)+vec3(1.,.51,.13)*.42*exp(-sun*9.);
      col=mix(col,vec3(1.,.976,.75),1.-smoothstep(.036,.037,sun));
      frag=finish(mix(vec3(.03,.11,.12),col,low));
    }
  `);
  const ground=program(`
    layout(location=0) in vec2 pos;
    out vec2 land;out float depth,alt;
    void main(){
      land=pos;alt=heightAt(pos);
      vec2 q=pos-target;
      float d=dot(q,vec2(axis.y,-axis.x));
      depth=radius+d*tilt.y-alt*tilt.x;
      gl_Position=vec4(dot(q,axis)*lens*viewport.y/viewport.x+shift*depth,
        (d*tilt.x+alt*tilt.y)*lens+offset*depth,depth*.995-.044,depth);
    }
  `,atmosphere+`
    in vec2 land;in float depth,alt;
    void main(){
      vec2 p=screen();
      float d=texture(field,uv(land)).g;
      vec2 dx=vec2(.009765625,0);
      vec2 slope=vec2(heightAt(land+dx)-heightAt(land-dx),heightAt(land+dx.yx)-heightAt(land-dx.yx));
      vec3 normal=normalize(vec3(-slope,.014));
      float lit=dot(normal,normalize(vec3(.71,-.54,.32)));
      float wash=clouds(land*29.);
      float ink=clouds(land*163.);
      float band=exp(-abs(land.x+.28-(time-4.)*.27)*4.);
      vec3 col=mix(vec3(.022,.092,.111),vec3(.096,.36,.337),.43+.44*lit+.09*wash);
      col*=.64+.26*wash+.36*ink;
      col+=vec3(.86,.61,.265)*pow(max(0.,lit),3.)*(.27+.55*band+.21*ink);
      col+=vec3(.09,.16,.14)*smoothstep(.05,.36,alt);
      float edge=.164+low*.032-pull*.066;
      float ripple=noise(vec2(land.x*740.+time*1.7,land.y*128.));
      float dist=d+.021*(ink-.5);
      float shine=exp(-abs(p.x-sundir()+.055*(ripple-.5))*13.);
      vec3 water=mix(vec3(.03,.30,.34),vec3(.55,.83,.75),.21+.19*ripple+.36*low);
      water+=vec3(1.,.59,.20)*low*shine*(.25+1.45*smoothstep(.2,.82,ripple));
      water+=vec3(.94,.63,.21)*(1.-low)*(.42+.36*ripple)*(1.-.48*pull);
      float line=abs(dist-edge);
      col=mix(col,water,1.-smoothstep(edge-.015,edge+.015,dist));
      col+=vec3(.97,.66,.25)*(.67*exp(-line*65.)+.25*exp(-line*16.))*(1.-.52*pull);
      float fog=1.-exp(-max(0.,depth-.19)*.81);
      fog+=.26*exp(-28.*alt)*clouds(land*vec2(2.,9.)+time*.06);
      fog=max(fog,smoothstep(2.,4.8,depth));
      col=mix(col,haze(p.x),low*clamp(fog,0.,1.));
      float fade=smoothstep(4.15,5.,max(abs(land.x),abs(land.y)));
      frag=finish(mix(col,vec3(.03,.11,.12),fade*(1.-low)));
    }
  `);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  for(const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  // Concentrate vertices near the river, keeping the same grid as the camera moves.
  const n=440,vertices=[],indices=[],coord=i=>{const u=2*i/n-1;return u*(1.25+3.75*u*u)};
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    vertices.push(coord(i),coord(j));
    const k=j*(n+1)+i;
    if(i*j)indices.push(k-n-2,k-1,k,k,k-n-1,k-n-2);
  }
  function buffer(type,data){
    gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,data,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices));
  return function paint(t,cam,night=0){
    const {right,up,focus,range,offset,shift,scale,low,pull}=cam;
    const viewport=[canvas.width,canvas.height];
    const params={night,viewport,axis:right,tilt:up,target:focus,radius:range,offset,shift,lens:scale,low,pull,
      span:DreamData.span,time:t,rise:smooth(2.68,5.4,t)*(1-.91*pull)};
    gl.viewport(0,0,...viewport);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);sky(params);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);ground(params);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
  };
}
