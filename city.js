import {world} from './world.js'
import * as T from './three.module.min.js'
import {GLTFLoader} from './GLTFLoader.js'
import {HDRLoader} from './HDRLoader.js'
import {createCast} from './cast.js'
const asset=file=>'./'+file
function main(){
const $=s=>document.querySelector(s)
if(!T){$('#status').innerText='Three.js couldn’t load. Check your connection and reload.';return}
const scene=new T.Scene,cam=new T.PerspectiveCamera(66,1,.06,155),r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'}),canvas=r.domElement
document.body.append(canvas);$('#status').style.display='none'
r.toneMapping=T.ACESFilmicToneMapping
const V=T.Vector3,pi=Math.PI,{sin,cos}=Math,clamp=T.MathUtils.clamp
let seed=82;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const quality=$('#quality'),modes=['Fast','Eco','High']
let modeIndex=0,tier=1,scale=1,stable=0,low=0,sampleStart=0,frames=0
try{modeIndex=Math.max(0,modes.indexOf(localStorage.getItem('shelf-quality-31')))}catch{}
function configure(){
tier=[1,0,2][modeIndex];scale=1;quality.textContent=modes[modeIndex]
quality.title='Graphics · '+modes[modeIndex]+' (click to switch)'
stable=low=frames=sampleStart=0;r.shadowMap.enabled=tier===2;r.shadowMap.needsUpdate=true;resize()
}
quality.onclick=()=>{modeIndex=(modeIndex+1)%3;configure();try{localStorage.setItem('shelf-quality-31',modes[modeIndex])}catch{}}
function resize(){r.setPixelRatio(scale*Math.min(devicePixelRatio,[.8,1,1.35][tier],Math.sqrt([390000,850000,1700000][tier]/(innerWidth*innerHeight))));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:65;cam.updateProjectionMatrix()}onresize=resize;configure()
scene.background=new T.Color(0x96d6ff);scene.fog=new T.FogExp2(0xd6dce4,.008)
const sun=new T.DirectionalLight(0xffeed0,2.25),ambient=new T.HemisphereLight(0xfffaff,0xffd7bc,1.65)
scene.add(sun.target);sun.position.set(31,42,32);scene.add(ambient,sun)
r.shadowMap.enabled=tier===2;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-32,right:32,top:39,bottom:-39,near:.1,far:135});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.028;sun.shadow.bias=-.00015
let root=scene
const mats={},cube=new T.BoxGeometry,round=new T.CylinderGeometry(1,1,1,16),ball=new T.SphereGeometry(1,9,6),batches=new Map
function mat(c){return c.isMaterial?c:mats[c]??=new T.MeshStandardMaterial({color:c})}
function mesh(g,c,x,y,z,w=1,h=1,d=1){let o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=!o.material.transparent&&!o.material.isMeshBasicMaterial;o.receiveShadow=true;root.add(o);return o}
const box=(x,y,z,w,h,d,c)=>mesh(cube,c,x,y,z,w,h,d),cyl=(x,y,z,a,h,c)=>mesh(round,c,x,y,z,a,h,a),orb=(x,y,z,a,b,c,m)=>mesh(ball,m,x,y,z,a,b,c)
function stick(a,b,width,m){let v=b.clone().sub(a),p=a.clone().lerp(b,.5),o=box(...p,width,v.length(),width,m);o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o}
const milk=0xf4e9d7,wood=0xa6673c,bronze=0x574233,ink=0x242528,gold=0xdba151,led=new T.MeshBasicMaterial({color:0xfff1bd}),glass=new T.MeshBasicMaterial({transparent:true,opacity:.18,color:0x77bec9,depthWrite:false,side:T.DoubleSide})
function texture(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t}
function sign(name,x,y,z,width,h,serif){
let map=texture(640,100,c=>{c.scale(.625,.625);c.fillStyle='#fff3d7';c.shadowBlur=12;c.shadowColor='#ffbe68';c.textAlign='center';c.textBaseline='middle';c.font=(serif?'116px Georgia':'bold 98px Arial');c.fillText(name,512,84,980)})
mesh(new T.PlaneGeometry(width,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)}
const tile=texture(1024,1024,c=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){c.fillStyle=['#e3dacf','#e5dfd5','#eee6db','#ece3d7'][Math.floor(rnd()*4)];c.fillRect(i*256,j*256,256,256);c.strokeStyle='#b7afa4';c.strokeRect(i*256,j*256,256,256)}
for(let i=0;i<60000;i++){c.fillStyle=rnd()<.5?'#fff2':'#5949390a';c.fillRect(rnd()*1024,rnd()*1024,2,2)}})
tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(4,12)
const floor=mesh(new T.PlaneGeometry(30,96),new T.MeshStandardMaterial({map:tile,roughness:.27}),0,0,0);floor.rotation.x=-pi/2
const mirror=new T.WebGLRenderTarget(512,288,{type:T.HalfFloatType}),refCam=cam.clone()
floor.material.onBeforeCompile=s=>{s.uniforms.activeMirror=reflectionOn;s.uniforms.refTex={value:mirror.texture};s.uniforms.res={value:res};s.fragmentShader='uniform float activeMirror;uniform sampler2D refTex;uniform vec2 res;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`if(activeMirror>0.){vec2 uvR=gl_FragCoord.xy/res;uvR.y=1.-uvR.y;
vec3 reflection=texture2D(refTex,uvR).rgb*.4;
for(int i=1;i<=4;i++){vec2 d=vec2(0.,float(i)*.003);reflection+=.075*(texture2D(refTex,uvR+d).rgb+texture2D(refTex,uvR-d).rgb);}
outgoingLight=mix(outgoingLight,reflection,activeMirror*(.105+.29*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)));}
#include <opaque_fragment>`)}
const res=new T.Vector2()
// Polished limestone, oiled oak and brushed brass
let grain=texture(512,512,c=>{
c.fillStyle='#bd8253';c.fillRect(0,0,512,512)
for(let j=0;j<1300;j++){let y=rnd()*512;c.strokeStyle=j%3?'#3b1f1014':'#ffe1a622';c.beginPath()
for(let x=0;x<=512;x+=8)c.lineTo(x,y+2*sin(x*.025+y*.08)+rnd());c.stroke()}})
mats[wood]=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.017,roughness:.54})
mats[gold]=new T.MeshStandardMaterial({color:0xdfb172,metalness:.72,roughness:.23})
let marble=tile.image.getContext('2d')
for(let i=0;i<56;i++){
let x=rnd()*1024,y=rnd()*1024;marble.beginPath();marble.moveTo(x,y)
for(let k=0;k<55;k++){x+=rnd()*6;y+=(i%2?1:-1)*(rnd()*12-3);marble.lineTo(x,y)}
for(let j of [9,3,1]){marble.lineWidth=j;marble.strokeStyle=j===1?'#87756930':'#fff9ec30';marble.stroke()}}
floor.material.bumpMap=tile;floor.material.bumpScale=.015
const glowTexture=texture(128,128,c=>{let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#ffffff');g.addColorStop(.27,'#fff6');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)})
const halos=new T.SpriteMaterial({map:glowTexture,blending:T.AdditiveBlending,color:0xffce79,transparent:true,opacity:.52,depthWrite:false})
const glows=[];function halo(x,y,z,d){let a=new T.Sprite(halos);a.position.set(x,y,z);a.scale.set(d,d,1);scene.add(a);glows.push(a)}
const sky=new T.Mesh(new T.SphereGeometry(143,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 dir;uniform float dusk;void main(){
vec3 n=normalize(dir);float h=smoothstep(-.05,.8,n.y);float sun=pow(max(0.,dot(n,normalize(vec3(.38,.68,.29)))),52.);
vec3 day=mix(vec3(1.,.721,.47),vec3(.09,.39,.79),h)+sun*vec3(1.,.8,.54);
vec2 p=n.xz/max(.06,n.y);float v=sin(p.x*3.+sin(p.y*4.))+sin(p.y*7.+sin(p.x*6.))+.45*sin(p.y*21.+p.x*6.);
day=mix(day,vec3(1.,.93,.83),smoothstep(.8,2.6,v)*.31*smoothstep(.0,.19,n.y));
gl_FragColor=vec4(mix(day,mix(vec3(.21,.095,.14),vec3(.009,.018,.07),h),dusk),1.);
#include <colorspace_fragment>
}`}))
scene.add(sky)

const names=['S O L A','MAISON','N O I R','É L A N','C A S A','LUMEN','F O R M','A U R A','STUDIO  9','O R A','M O D E','V E R D E','BLOOM','ATELIER','K I N','V O L T','L I N E','MIRA','T E R R A','SILK','C O S M O','N O V A','R O S E','C L A Y']
// One local collection per owner. The same item IDs drive cases, outfits and trades.
const profiles=['Tristan','Avery','Mira','Jules','Rafael','Noor','Sasha','Kai','Lucia','Jay','Camille'].map((name,id)=>({id,name,side:id%2?-1:1,z:[4,4,12,12,-4,-4,20,20,-12,-12,28][id],tone:[0x2144de,0x8c432c,0x166056,0x734570,0x374152,0x775133,0x772740,0x1c495b,0x946f3a,0x314c32,0x60444e][id]}))
const slots=['Jacket','Trainers','Watch','Shades'],policies=['For sale','Tempt Me','Trade only','Display only','Private']
const initial=()=>({items:profiles.flatMap(a=>slots.map((slot,j)=>({id:a.id*4+j,owner:a.id,origin:a.id,type:j,name:[['Studio bomber','Varsity jacket','Gallery overshirt'][a.id%3],['Court 01','Low Court','City runner'][a.id%3],'No. '+(a.id+11)+' chronograph',['Riviera frames','Vista shades'][a.id%2]][j],price:[280,185,950,145][j]+a.id*15,policy:j===2?1:j===3?2:0,wear:true}))),saved:[],following:[],offers:[],theme:0})
const localKey='shelf-city-alpha-04'
let state=initial(),persistent=true
try{let old=JSON.parse(localStorage.getItem(localKey));if(old?.items?.length>=44)state=old}catch{persistent=false}
function saveState(){try{localStorage.setItem(localKey,JSON.stringify(state))}catch{persistent=false}}
const owned=id=>state.items.filter(a=>a.owner===id),worn=(id,type)=>state.items.find(a=>a.owner===id&&a.wear&&a.type===type)
const sheet=$('#sheet'),page=$('#page'),dollars=n=>'$'+n.toLocaleString('en-US'),tone=a=>a.tint??profiles[a.origin].tone
const hex=n=>'#'+n.toString(16).padStart(6,'0')

const shops=[]
const palette=[0x784935,0x1e3935,0x312a27,0x714334,0x283039,0x845446]
const goods=[0xd5a574,0x7f4237,0x253132,0xe3d6bd,0x8b9c94,0xb97853]
for(let side of [-1,1]){
for(let level of [0,1])for(let i=0;i<12;i++){
if(level&&i<2)continue
if(!level&&i>=10)continue
let extra=['D U N E','C O V E','P I N E','MUSE','OLIVE','ORBIT','CIRCA','PAPER','SAGE','LOFT','WAVE','MOSS','NEST','SOLE','JUNE','COAST','ALTO','WILD','POLO','F L U X','COVE','AXIS','ONA','AIRE']
let n=(side+1)*6+level*6+(i-3),k=palette[(i+level+(side+1)*2)%6]
root=new T.Group;scene.add(root);root.position.set(side*11,level*5,-44+i*8);root.rotation.y=-side*pi/2
shops.push({x:side*11,y:level*5,z:-44+i*8,name:(i>=3&&i<9?names[n]:extra[(side+1)*6+level*6+(i<3?i:i-6)]).replace(/ /g,'')})
let profile=profiles.find(p=>p.side===side&&p.z===root.position.z&&!level)
if(profile){let a=shops[shops.length-1];a.name=profile.id===0?'Your Store':profile.name;a.profile=profile;root=scene;continue}
box(0,.043,-1.88,2.22,.02,3.6,0x937659)
for(let l of [-1,1]){
box(3.12*l,.49,-2.18,.76,.93,1.39,wood);box(3.12*l,.97,-2.18,.81,.06,1.45,milk)
for(let j=0;j<3;j++)box(3.12*l,1.07+j*.11,-2.25,.56,.1,.55,goods[(j+i+level)%6])
box(l*1.17,1.66,.08,.034,3.3,.05,gold)}

box(0,2,-4,8,5,.2,k);box(0,3.96,0,8,1.14,.38,k);sign(i>=3&&i<9?names[n]:extra[(side+1)*6+level*6+(i<3?i:i-6)],0,3.97,.21,5.3,.79,n%3!=0)
box(0,3.36,.06,7.9,.045,.3,led);box(0,3.41,-2,8,.14,4,milk);box(0,.01,-2,8,.04,4,0xbfa58c)
for(let s of [-1,1]){
box(3.84*s,2.2,-1.8,.32,4.6,4.2,wood)
for(let j=-2;j<=2;j++)box(3.84*s+j*.065,2.26,.32,.035,4.5,.08,bronze)
box(2.46*s,1.68,.01,2.46,3.33,.024,glass)
for(let a of [1.2,2.45,3.69])box(a*s,1.68,.03,.045,3.36,.08,bronze)
box(2.46*s,.22,-.75,2.2,.42,1,milk)
for(let h of [.6,1.4,2.2]){
box(2*s,h,-3.4,3.3,.065,.72,wood);box(2*s,h-.05,-3.02,3.2,.03,.03,led)
for(let j=0;j<6;j++){let b=.2+rnd()*.34;box(s*(.7+j*.49),h+b/2,-3.4,.32,b,.38,goods[Math.floor(rnd()*6)])}}
for(let j=0;j<2;j++){
let x=s*(2+j*.86),m=goods[(i+j+level+3)%6]
if(n%3==0){let h=.55+j*.45;cyl(x,.44+h/2,-.74,.34,h,wood);box(x,.65+h,-.74,.49,.41,.21,m);mesh(new T.TorusGeometry(.13,.023,6,18),gold,x,.9+h,-.74)}
else{for(let l of [-1,1]){cyl(x+l*.105,.9,-.74,.085,.99,0xe8ceb0);orb(x+l*.28,1.65,-.74,.086,.37,.095,m).rotation.z=l*.18}
orb(x,1.69,-.74,.28,.42,.17,m);cyl(x,2.06,-.74,.09,.21,milk);orb(x,2.31,-.74,.16,.215,.17,milk);mesh(new T.CylinderGeometry(.2,.34,.65,16),m,x,1.2,-.74)}}
for(let j=0;j<3;j++)cyl(s*(.6+j*1.25),3.31,-1,.095,.04,led)
}
root=scene}
for(let y of [5,10]){
box(side*11,y-.29,0,8,.58,96,milk)
for(let h of [-.54,-.13])box(side*6.97,y+h,0,.11,.055,96,led)
box(side*6.98,y-.33,0,.08,.31,96,wood)
for(let i=0;i<96;i++)box(side*9,y-.6,i-47.5,3.92,.06,.11,wood)
for(let z=-47;z<48;z+=2)cyl(side*8.3,y-.64,z,.11,.04,led)}
for(let [lo,hi] of [[-24,42]]){
box(side*7.12,5.56,(lo+hi)/2,.04,1.1,hi-lo,glass)
box(side*7.12,6.13,(lo+hi)/2,.1,.08,hi-lo,bronze)
for(let z=lo;z<=hi;z+=2)box(side*7.12,5.55,z,.055,1.1,.055,bronze)}
for(let z=-40;z<=40;z+=8){cyl(side*9.8,2.2,z,.36,4.5,milk);for(let y of [.14,4.27])cyl(side*9.8,y,z,.39,.2,gold)}
for(let x of [3.9,4.05,8.1])box(side*x,.005,0,.056,.009,96,wood)
}
for(let s of [-1,1]){
if(s===-1){box(0,10.45,-48,30,12,.3,0xc1e3ed);for(let x of [-9.2,9.2])box(x,2.2,-48,11.6,4.45,.3,wood)}else continue
for(let i=-7;i<=7;i++)box(i*2,s<0&&Math.abs(i)<2?11.5:6.9,47.76*s,.13,14,.25,milk)
for(let y=s<0?5:1;y<15;y+=2)box(0,y,47.77*s,30,.13,.2,milk)
box(0,4.7,s<0?-36:45,14,.6,s<0?24:6,milk)
for(let x of (s<0?[-4.7,4.7]:[0])){
let z=s<0?-24:42,w=s<0?4.65:14
box(x,5.58,z,w,1.16,.05,glass);box(x,6.17,z,w,.07,.09,bronze)
box(x,4.68,z-s*.06,w,.43,.12,wood)}
}
function roof(i,z){let a=i*pi/20;return new V(-7.12*cos(a),10+6.7*sin(a),z)}
for(let i=0;i<=20;i++){
stick(roof(i,-48),roof(i,48),.085,milk)
if(i<20)for(let z=-48;z<=48;z+=3)stick(roof(i,z),roof(i+1,z),z%6==0?.21:.105,milk)}
// suspended brass lanterns
for(let s of [-1,1])for(let z=-24;z<=42;z+=6)for(let i=0;i<3;i++){
if(z===-24||z===-6||z===-12)continue;let x=s*(4.7+.44*i),y=7.2+rnd()*2.5
cyl(x,(y+12.7)/2,z+i*.4,.016,12.7-y,bronze);cyl(x,y+.21,z+i*.4,.085,.21,gold);orb(x,y,z+i*.4,.18,.22,.18,led)}
// botanical islands
const leafGeo=new T.BufferGeometry(),verts=[],colors=[]
function triangle(a,b,c,color){verts.push(...a,...b,...c);let col=new T.Color(color);colors.push(...col,...col,...col)}
const greens=[0x27502b,0x658338,0x38652d,0x729844,0x184833]
const barkMap=texture(512,1024,c=>{
c.fillStyle='#544236';c.fillRect(0,0,512,1024)
for(let j=-1;j<=32;j++)for(let i=-1;i<=12;i++){
let x=(i+(j%2)*.5)*512/12,v=j*32
let gr=c.createLinearGradient(x,v-20,x,v+22)
gr.addColorStop(0,'#503a28');gr.addColorStop(.39,'#b79a72');gr.addColorStop(1,'#483120')
c.fillStyle=gr;c.beginPath();c.moveTo(x,v-21);c.lineTo(x+23,v-3);c.lineTo(x+11,v+13);c.lineTo(x,v+24);c.lineTo(x-22,v-1);c.fill()
}
for(let k=0;k<58000;k++){c.fillStyle=k%2?'#200e023d':'#ebcc993a';c.fillRect(512*Math.random(),1024*Math.random(),1+Math.random()*2,Math.random()*7)}
})
barkMap.wrapT=T.RepeatWrapping;barkMap.repeat.y=1.7
const bark=new T.MeshStandardMaterial({map:barkMap,bumpMap:barkMap,bumpScale:.035,roughness:.96})
function palm(x,z,h,y=0){
cyl(x,y+.36,z,1.04,.72,milk);cyl(x,y+.69,z,1.07,.1,gold);cyl(x,y+.755,z,.98,.04,bronze)
mesh(new T.CylinderGeometry(.144,.238,h,16),bark,x,y+h/2+.6,z)
cyl(x,y+h+.45,z,.204,.4,bark)
for(let j=0;j<22;j++){
let a=j*2.4,L=1.5+rnd()*1.3,H=1.8-j*.15,dir=new V(cos(a),0,sin(a)),cross=new V(-sin(a),0,cos(a))
function frond(t){return new V(x,y+h+.57+H*t+3.4*t*(1-t),z).addScaledVector(dir,L*t)}
let m=greens[j%5]
for(let k=0;k<22;k++){let t=k/22,p=frond(t),q=frond(t+.05),w=.48*sin(pi*t)**.56
for(let s of [-1,1]){let tip=q.clone().addScaledVector(cross,s*w).addScaledVector(dir,w*.67);tip.y-=w*(.8+rnd()*.6);triangle(p,q,tip,m)}}
}
for(let i=0;i<120;i++){let a=i*2.4,l=.6+rnd()*.68,p=new V(x+.48*cos(a),y+.74,z+.48*sin(a)),q=new V(x+l*cos(a),y+.9+rnd()*.95,z+l*sin(a))
triangle(p,q,p.clone().add(new V(-.31*sin(a),.14,.31*cos(a))),greens[i%5])}}
for(let side of [-1,1]){
for(let z of [52,59,66,73])palm(side*12.3,z,5.55+rnd()*1.4)
for(let z of [-28,-21,-14,-7])palm(side*12.71,z,3.1+rnd(),10.08)}
for(let s of [-1,1])for(let z of [-15,-6,6,15])palm(5.65*s,z,4.7+rnd()*1.3)
for(let s of [-1,1])for(let z of [-12,-4,4,12]){
box(s*7.03,5.19,z,.65,.37,3.4,wood)
for(let j=0;j<70;j++){let p=new V(s*6.68,5.34,z+rnd()*3.35-1.68),q=p.clone().add(new V(-s*rnd()*.28,.33-rnd()*1.31,.08));triangle(p,q,p.clone().add(new V(0,.1,.21)),greens[j%5])}}
leafGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));leafGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));leafGeo.computeVertexNormals()
mesh(leafGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0)
for(let s of [-1,1])for(let z of [-10,10,0]){
for(let t of [-1,1])box(s*5.8,.21,z+t*1.12,.72,.42,.14,bronze)
for(let i=0;i<7;i++)box(s*5.8+(i-3)*.12,.47,z,.105,.13,3,wood)}
// Fountain and kinetic centerpiece
cyl(0,.1,0,3.35,.2,bronze);cyl(0,.28,0,3.2,.34,milk);cyl(0,.46,0,3.24,.05,led);cyl(0,.53,0,3.3,.1,milk)
const water=cyl(0,.59,0,3,.035,new T.MeshStandardMaterial({color:0x056170,roughness:.13,emissive:0x02191b}))
cyl(0,.8,0,.85,.5,bronze);cyl(0,1.08,0,.93,.09,gold)
const art=new T.Group;scene.add(art);art.position.y=3.02;root=art
const metal=new T.MeshStandardMaterial({color:0xf2b558,metalness:.79,roughness:.24})
for(let j=0;j<5;j++){let o=mesh(new T.TorusGeometry(1,.055,16,96),j==2?led:metal,0,0,0,1.46-j*.13,1.94-j*.18,1.6);o.rotation.set(.16,j*.73,.48)}
orb(0,0,0,.48,.48,.48,metal);root=scene
const drops=new Float32Array(32*70*3),dg=new T.BufferGeometry
dg.setAttribute('position',new T.BufferAttribute(drops,3))
const jets=new T.Points(dg,new T.PointsMaterial({size:.048,color:0xd4ffff,transparent:true,opacity:.76}));jets.frustumCulled=false;scene.add(jets)
function spray(time){let idx=0;for(let j=0;j<32;j++)for(let i=0;i<70;i++){
let t=(i/70+time*.88+j*.317)%1,a=j*pi/16+.006*sin(i*3),rad=2.63-t*1.56
drops[idx++]=cos(a)*rad;drops[idx++]=.61+t*(1-t)*(4.6+2.2*(j%2)+sin(time*2+j*pi/4));drops[idx++]=sin(a)*rad}dg.attributes.position.needsUpdate=true}
// North concourse — two independent moving stairways
const blocks=[],steps=[],neon=c=>new T.MeshBasicMaterial({color:c}),mint=neon(0x56ffcb),pink=neon(0xff409d),blue=neon(0x58dcff),violet=neon(0x9d61ff)
function group(x,y,z,angle=0){root=new T.Group;scene.add(root);root.position.set(x,y,z);root.rotation.y=angle}
function panel(name,x,y,z,w,h,c=ink,serif=false){
box(x,y,z,w,h,.14,c);sign(name,x,y,z+.081,w*.93,h*.78,serif)}
for(let lane of [-1,1]){
let x=lane*1.14
box(x,2.29,-19,2.12,.52,11.15,ink).rotation.x=Math.atan(.5)
for(let edge of [-1,1]){
let a=x+edge*.998
for(let [dy,h,w,c] of [[-.16,.48,.14,bronze],[.51,.98,.07,glass],[.94,.085,.15,ink],[.82,.04,.10,mint],[-.32,.05,.16,led]]){
box(a,2.5+dy,-19,w,h,11.18,c).rotation.x=Math.atan(.5)}
for(let [z,y] of [[-14,0],[-24,5]]){
box(a,y+.47,z,.18,.94,.45,ink);box(a,y+.93,z,.19,.045,.48,lane<0?mint:gold)}}
for(let i=0;i<25;i++){
let g=new T.Group;g.userData.moving=true;scene.add(g);root=g
box(0,-.119,0,1.86,.237,.405,0x424447)
box(0,.002,.181,1.86,.011,.034,0xfbd26b)
for(let j=0;j<3;j++)box(0,.002,-.13+j*.09,1.85,.008,.016,0x797979)
steps.push({g,x,i,lane});root=scene}
for(let [y,z] of [[0,-13.43],[5,-24.56]]){
box(x,y+.017,z,1.88,.03,1.04,ink)
for(let e of [-1,1])box(x+e*.19,y+.04,z,.53,.02,.09,lane<0?mint:gold).rotation.y=-lane*e*.57}
}
panel('↗   02     /     P U L S E    C L U B',0,4.85,-13.7,6.1,.81,ink)
for(let x of [-2.65,2.65])cyl(x,9.19,-13.7,.019,8.04,bronze)
group(0,0,24,pi);panel('F O O D    C O U R T     ↑',0,5,0,6.8,.94,0x20483c)
for(let x of [-2.99,2.99])cyl(x,9.22,0,.02,7.58,bronze)
root=scene
// The Market — tiled service counters, overhead menus and cafe seating
const vendors=[
['Forno','Margherita   /   12','Truffle pizza   /   16',0xb44627],
['M A T C H A','Iced matcha   /   6','Yuzu tea   /   5',0x356850],
['BURGER CO.','Classic stack   /   11','Garden burger   /   10',0xca792c],
['N O R I','Salmon roll   /   9','Miso bowl   /   12',0x263d55],
['Dolce','Gelato   /   5','Affogato   /   7',0xbc6070],
['T A C O S','Street tacos   /   9','Elote   /   6',0x147c73],
['ROAST','Flat white   /   5','Croissant   /   4',0x754634]]
function kiosk(n,x,z,angle){
group(x,0,z,angle)
let [name,a,b,color]=vendors[n]
box(0,2.15,-2.1,7.05,4.3,.3,color);box(0,3.41,-.92,7,.2,2.7,milk)
panel(name,0,3.92,.43,7.08,1.02,color,n%2===0)
box(0,3.35,.48,7,.045,.1,led)
for(let side of [-1,1]){
box(side*3.43,1.7,-.85,.19,3.4,2.75,wood)
panel(side<0?a:b,1.54*side,2.56,-1.77,2.95,.71,ink)
for(let i=0;i<6;i++){let u=(.51+i*.44)*side;cyl(u,1.42,-1.45,.129,.52,[gold,milk,color][i%3]);cyl(u,1.71,-1.45,.07,.07,bronze)}}
box(0,1,-1.49,6.7,.29,.8,bronze)
box(0,.53,.21,6.71,1.06,.9,color)
for(let i=-16;i<=16;i++)box(i*.2,.54,.67,.037,1,.04,wood)
box(0,1.08,.22,6.87,.12,1.11,milk);box(0,.94,.7,6.74,.036,.05,led)
box(2,1.32,.4,.54,.36,.15,ink).rotation.x=-.22
for(let j=-2;j<=1;j++){
cyl(j,1.17,.35,.33,.05,milk)
if(n===0||n===2){for(let k=0;k<3;k++)cyl(j,1.22+k*.077,.35,.23,.08,[gold,bronze,0xe29530][k])}
else{cyl(j,1.35,.35,.118,.31,color);cyl(j,1.51,.35,.13,.042,milk);cyl(j,1.62,.35,.019,.2,ink)}}
root=scene}
kiosk(0,-7.1,45,pi);kiosk(2,7.1,45,pi);kiosk(1,-17,55,pi/2)
for(let i=0;i<4;i++)kiosk(3+i,i<2?-10:10,35.7+i%2*7.15,i<2?pi/2:-pi/2)
group(0,0,41.8,pi);panel('T H E    M A R K E T',0,5.17,0,8.7,1.12,0x20483c,true);root=scene
function cafe(x,y,z){
if(!y)blocks.push([x,z,1.52,1.46])
cyl(x,y+.4,z,.106,.8,bronze);cyl(x,y+.065,z,.44,.13,bronze);cyl(x,y+.84,z,.78,.095,wood)
cyl(x,y+.96,z,.11,.16,milk);orb(x,y+1.12,z,.14,.15,.14,greens[1])
for(let a=0;a<4;a++){
let u=x+1.04*cos(a*pi/2),v=z+1.04*sin(a*pi/2)
cyl(u,y+.24,v,.06,.48,bronze);cyl(u,y+.46,v,.36,.11,0x286558)
box(u+.31*cos(a*pi/2),y+.71,v+.31*sin(a*pi/2),.08,.51,.58,0x286558).rotation.y=-a*pi/2}
}
for(let x of [-6.2,-2.75,2.75,6.2])for(let z of [33.7,37.55,41.4]){
cafe(x,0,z);let h=3.28+.34*cos(x*z)
cyl(x,(h+12)/2,z,.014,12-h,bronze)
mesh(new T.CylinderGeometry(.19,.58,.43,24),wood,x,h,z)
cyl(x,h-.23,z,.47,.04,led)}
for(let x of [-5,5])for(let z of [-30,-37,-44]){
blocks.push([x,z,1.96,2.01])
for(let s of [-1,1]){
box(x+s*1.37,.34,z,.94,.64,3.34,0x276052);box(x+s*1.74,.75,z,.21,.9,3.38,0x276052)
for(let i=-1;i<2;i++)box(x+s*1.29,.68,z+i*1.08,.81,.15,1.03,0x467b69)}
cyl(x,.32,z,.22,.64,wood);cyl(x,.68,z,.71,.07,milk)
cyl(x,3.67,z,.025,1.47,bronze);orb(x,2.88,z,.46,.41,.46,led)}
panel('←   ARCADE      /      CINEMA   →',0,3.89,-46.93,8,.91,0x24584c,true)
for(let x of [-5,5])for(let i=0;i<4;i++){let z=-46+i*5.8;box(x,4.37,z,7,.04,.11,led)}
// Pulse, enclosed upper-level music venue
const dark=0x100d20,lights=[pink,blue,violet]
box(0,5.04,-40,22,.08,16,dark);box(0,9.86,-40,22,.24,16,dark)
box(0,7.5,-47.63,22,5,.29,dark)
for(let s of [-1,1]){
box(10.85*s,7.5,-40,.29,5,16,dark)
box(s*6.75,7.48,-32,8.48,4.96,.31,dark)
for(let i=0;i<16;i++){
box((2.86+i*.51)*s,7.5,-31.8,.053,4.65,.05,lights[i%3])
box(10.66*s,7.5,-32.5-i*.97,.09,4.6,.069,lights[i%3])}
box(s*2.49,6.67,-31.77,.1,3.34,.12,pink)
for(let z of [-36,-40,-44]){
box(s*8.9,5.42,z,2.72,.74,3.35,0x512450);box(s*10,6,z,.52,1.7,3.4,0x341936)
box(s*7.51,5.51,z,.05,.085,3.3,pink);cyl(s*6.97,5.6,z,.46,.08,blue)}
for(let j=0;j<3;j++){
box(s*4.76,5.78+j*1.24,-45.62,1.37,1.22,1.1,ink)
mesh(new T.TorusGeometry(.43,.04,8,32),lights[j],s*4.76,5.78+j*1.24,-45.04)}}
panel('P U L S E    /    0 2',0,9.03,-31.79,5.4,1.8,dark)
box(0,8.22,-31.72,5.1,.09,.09,blue)
box(0,5.27,-45.62,13,.42,3.77,ink)
box(0,6.08,-44.73,6.32,1.24,.9,dark)
for(let i=0;i<4;i++)box(0,5.63+i*.28,-44.26,6.24,.058,.05,lights[i%3])
for(let x of [-1.8,1.8])cyl(x,6.74,-44.74,.36,.084,blue)
panel('P U L S E',0,8.16,-46.8,5.41,1.42,dark)
const bars=[],tiles=[]
for(let j=-25;j<=25;j++){
let o=mesh(new T.BoxGeometry(.22,1,.07),lights[Math.abs(j)%3],j*.37,7,-47)
bars.push(o)}
let danceGeo=new T.BoxGeometry(.92,.04,.92)
for(let x=-5;x<=5;x++)for(let z=-4;z<=4;z++){
let o=mesh(danceGeo,new T.MeshBasicMaterial(),x,5.115,-39+z)
tiles.push(o)}
const disco=mesh(new T.IcosahedronGeometry(.66,2),new T.MeshNormalMaterial({flatShading:true}),0,8.68,-39)
cyl(0,9.45,-39,.024,.9,ink)
const beams=[]
for(let s of [-1,1])for(let j=0;j<4;j++){
let lamp=new T.Group;lamp.position.set(5.96*s,9.56,-35-2.85*j);scene.add(lamp);root=lamp
mesh(new T.CylinderGeometry(.046,1,6.75,20,1,true),new T.MeshBasicMaterial({color:lights[j%3].color,transparent:true,opacity:.108,depthWrite:false,blending:T.AdditiveBlending}),0,-3.375,0)
beams.push(lamp);root=scene}

// Sky walk, north lift and split garden terraces
const gardenBeds=[]
for(let s of [-1,1]){
box(s*11,10.02,-17,8,.09,30,0xd7c7ac)
for(let x of [7.11,14.8]){
for(let [a,b] of (x<8?[[-24,-12],[-4,-2]]:[[-32,-2]])){
box(s*x,10.61,(a+b)/2,.065,1.2,b-a,glass)
box(s*x,11.22,(a+b)/2,.09,.07,b-a,gold)}}
for(let z of [-32,-2]){box(s*11,10.61,z,8,1.2,.07,glass);box(s*11,11.22,z,8,.07,.08,gold)}
for(let z of [-28,-21,-14,-7]){
let x=s*12.71;gardenBeds.push([x,z])
for(let j=-4;j<=4;j++)box(s*10.42+j*.08,10.52,z,.071,.13,2.7,wood)
for(let a of [-1,1])box(s*10.42,10.27,z+a,.56,.48,.11,bronze)
}
for(let z=-30;z<=-4;z+=2){if(z>=-12&&z<=-4)continue;
cyl(s*7.6,10.43,z,.07,.74,bronze);cyl(s*7.6,10.85,z,.085,.17,led);halo(s*7.6,10.92,z,.8)}
for(let j=0;j<33;j++){
let h=4+rnd()*26,x=s*(29+rnd()*18),z=j*3-48
box(x,h/2,z,3+rnd()*5,h,4,0x758999)
for(let k=1;k<h;k+=1.35)box(x,k,z,3.91,.18,4.06,j%3?0x94b3c4:led)}
}
box(0,9.87,-25.8,14,.35,3.6,milk);box(0,9.87,-31.2,14,.35,1.6,milk);box(-5.99,9.87,-29,2.02,.35,2.8,milk);box(2.4,9.87,-29,9.2,.35,2.8,milk)
for(let z of [-24,-32]){box(0,10.61,z,14,1.18,.06,glass);box(0,11.22,z,14,.06,.1,gold)}
for(let x of [-4.96,-2.24]){box(x,9,-29,.08,8,2.6,glass);for(let z of [-30.3,-27.7])box(x,9,z,.12,8,.12,bronze)}
box(-3.6,9,-30.3,2.7,8,.08,glass)
for(let y of [5,10])panel(y===5?'↑   SKY GARDEN':'↓   GALLERIA',-3.6,y+2.62,-27.63,2.82,.66,0x254438)
for(let s of [-1,1]){
box(s*4.6,9.86,-8,4.8,.36,4,wood)

box(s*2.24,10.6,-8,.06,1.2,4,glass);box(s*2.24,11.22,-8,.07,.07,4,gold)}
// Open court with a suspended constellation of brass and opal hoops
for(let k=0;k<5;k++){
 let y=6.4+k*.61,radius=.74+k*.28
 for(let d of [0,.066]){
 let ring=mesh(new T.TorusGeometry(radius,d?.029:.058,8,56),d?led:gold,0,y-d,-8)
 ring.rotation.x=pi/2+.15*cos(k);ring.rotation.z=k*.8
 }
 for(let j=0;j<3;j++){
 let a=k*.8+j*2*pi/3,x=radius*cos(a),z=radius*sin(a)-8
 cyl(x,(10.05+y)/2,z,.009,10.05-y,gold)
 orb(x,y-.19,z,.085,.18,.085,led)
 }}
// Link both overlook decks around the opening.
for(let s of [-1,1]){
box(0,9.86,-8+3*s,14,.36,2,wood)
box(0,10.63,-8+4*s,14,1.18,.06,glass)
box(0,11.22,-8+4*s,14,.076,.09,gold)
box(0,10.63,-8+2*s,4.48,1.18,.06,glass)
box(0,11.22,-8+2*s,4.48,.076,.09,gold)
for(let j=-3;j<=3;j++)box(j*2,10.62,-8+4*s,.055,1.21,.055,bronze)
}
const cabin=new T.Group;cabin.userData.moving=true;scene.add(cabin);root=cabin
box(0,-.045,0,2.68,.12,2.65,bronze);box(0,.03,0,2.56,.032,2.56,milk)
box(0,2.94,0,2.66,.11,2.62,bronze);box(0,2.87,0,2.45,.03,2.42,led)
for(let s of [-1,1])box(s*1.3,1.08,0,.06,.065,2.44,gold)
root=scene
panel('GARDEN   ←      /      PULSE   ↑',0,7.92,-30.87,5.21,.57,0x20483c)
for(let x of [-2.21,2.21])cyl(x,9,-30.87,.018,1.72,bronze)

// North extension
box(0,-.11,-55,36,.22,15,0x19172b);box(0,4.75,-55,36,.36,15,ink)
box(0,2.3,-62.2,36,4.8,.28,0x1b1c30)
for(let s of [-1,1]){
box(s*17.6,2.3,-55,.26,4.75,14,ink)
box(s*10.4,2.3,-48,14.6,4.76,.31,ink)
for(let z of [-59.5,-50.5])box(s*3,2.3,z,.22,4.73,5,0x291c36)
for(let z of [-53,-57])box(s*3,1.8,z,.31,3.6,.11,s<0?blue:led)
box(s*3,4,-55,.22,1.24,4.1,ink)
group(s*2.84,0,-55,-s*pi/2);panel(s<0?'PIXEL':'LUNA',0,3.94,0,4,.91,ink,true);root=scene
for(let z=-61;z<-48;z+=2){box(0,4.53,z,5.84,.05,.05,led);box(s*2.49,.024,z,.075,.02,1.7,led)}
}
panel('P I X E L     /     L U N A',0,2.28,-61.96,5.9,1.19,0x44343a)
for(let j=0;j<7;j++){
let x=-4.68-j*1.71
box(x,4.48,-55,.08,.08,13.7,lights[j%3])
for(let s of [-1,1]){
group(x,0,-55+s*5.63,s===1?pi:0)
let m=lights[(j+1)%3]
box(0,1.23,0,1.34,2.46,1.12,0x211832)
box(0,1.61,.6,1.21,.95,.09,m)
box(0,1.61,.68,1.12,.86,.08,ink)
for(let i=0;i<21;i++)box((i%7-3)*.132,1.52+Math.floor(i/7)*.15,.733,.085,.082,.035,lights[(i+j)%3])
box(0,1.02,.75,1.36,.2,.52,m);cyl(-.37,1.25,.84,.033,.25,bronze);orb(-.37,1.4,.84,.083,.083,.083,pink)
for(let i=0;i<3;i++)cyl(i*.14+.1,1.15,.8,.06,.07,led)
panel('STAR DRIFT',0,2.26,.61,1.32,.4,ink)
root=scene}}
panel('P I X E L',0,3.52,-61.85,8,1.34,ink)
group(-16.64,0,-55,pi/2)
panel('S T A R    D R I F T',0,2.55,0,8,1.55,dark)
for(let i=0;i<4;i++)box(0,1.13-i*.18,.01,8-i*1.02,.068,.08,lights[i%3])
root=scene
for(let x of [5,7.5,10])for(let j of [-4,-3,-2,-1,1,2,3,4]){
let z=-55+j*1.18
box(x,.51,z,1,.31,1,0x922848);box(x-.43,.96,z,.28,1.27,1,0x671831).rotation.z=.07
for(let s of [-1,1])box(x,.68,z+s*.49,1,.21,.11,bronze)}
for(let s of [-1,1]){
box(10,.02,-55+s*.83,13,.03,.047,led)
for(let i=0;i<9;i++){let x=4.2+1.46*i
box(x,2.29,-55+s*6.72,1.34,4.51,.42,0x52182b)
box(x,2.64,-55+s*6.41,.09,.87,.1,led)}}
const screenMap=texture(1024,512,()=>{}),film=screenMap.image.getContext('2d')
screenMap.generateMipmaps=false;screenMap.minFilter=T.LinearFilter
group(16.48,0,-55,-pi/2)
box(0,2.42,-.08,8.66,4.32,.15,ink)
mesh(new T.PlaneGeometry(8.36,4.14),new T.MeshBasicMaterial({map:screenMap}),0,2.42,.01)
for(let s of [-1,1])for(let i=0;i<9;i++)cyl((4.5+i*.29)*s,2.28,.06,.24,4.56,0x76122a)
root=scene

// South entrance and the city promenade
const streetBlocks=[],doors=[],autos=[],glints=[],cityWindows=[],shadeMap=texture(128,128,c=>{
let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#21170eaa');g.addColorStop(.55,'#201b1255');g.addColorStop(1,'#24181000');c.fillStyle=g;c.fillRect(0,0,128,128)})
const soft=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false}),quad=new T.PlaneGeometry()
function shade(x,y,z,w,d){let a=mesh(quad,soft,x,y+.019,z,w,d,1);a.rotation.x=-pi/2;return a}
const limestone=texture(512,512,c=>{
c.fillStyle='#ead6b9';c.fillRect(0,0,512,512)
for(let i=0;i<34000;i++){c.fillStyle=i%2?'#71482c0f':'#ffffed25';c.fillRect(rnd()*512,rnd()*512,1+rnd()*6,.4+rnd()*2)}
for(let i=0;i<8;i++){c.fillStyle='#70574142';c.fillRect(0,i*64,512,1);c.fillRect(i%2*256,i*64,1,64)}})
const stone=new T.MeshStandardMaterial({map:limestone,bumpMap:limestone,bumpScale:.04,roughness:.54})
const pavement=texture(1024,1024,c=>{
for(let i=0;i<8;i++)for(let j=0;j<8;j++){
c.fillStyle=['#dacbb6','#d2c3ad','#d5c9b6','#dbd1c3'][Math.floor(rnd()*4)];c.fillRect(i*128,j*128,128,128)
c.strokeStyle='#948775';c.lineWidth=.85;c.strokeRect(i*128,j*128,128,128)}
for(let i=0;i<46000;i++){c.fillStyle=i%2?'#65574f16':'#fff2';c.fillRect(rnd()*1024,rnd()*1024,rnd()*3,1)}})
pavement.wrapS=pavement.wrapT=T.RepeatWrapping;pavement.repeat.set(5,3);pavement.anisotropy=8
const paving=box(0,-.117,63.8,54,.24,31.6,new T.MeshStandardMaterial({color:0xb9a997,map:pavement,bumpMap:pavement,bumpScale:.035,roughness:.58}))
box(0,-.4,78,170,.41,85,0x49464a)
const midnight=0x101d27,brass=0xb48750
mats[brass]=new T.MeshStandardMaterial({color:0xb88c52,metalness:.82,roughness:.27})
mats[bronze].metalness=.57;mats[bronze].roughness=.34
paving.material.onBeforeCompile=floor.material.onBeforeCompile
const canopyLight=new T.PointLight(0xffce87,0,14,1.7)
canopyLight.position.set(0,3.65,51.4);scene.add(canopyLight)
const rippleTime={value:0},reflectionOn={value:0}
water.material.customProgramCacheKey=()=> 'basin'
water.material.onBeforeCompile=s=>{
Object.assign(s.uniforms,{seconds:rippleTime,refTex:{value:mirror.texture},res:{value:res},activeMirror:reflectionOn})
s.vertexShader='varying vec3 basin;\n'+s.vertexShader.replace('#include <project_vertex>',`
vec4 poolPoint=vec4(transformed,1.);
#ifdef USE_INSTANCING
poolPoint=instanceMatrix*poolPoint;
#endif
basin=(modelMatrix*poolPoint).xyz;
#include <project_vertex>`)
s.fragmentShader='uniform float seconds,activeMirror;uniform sampler2D refTex;uniform vec2 res;varying vec3 basin;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
vec2 p=basin.xz;
vec2 delta=vec2(abs(p.x)-7.26,mod(p.y-59.16+.965,1.93)-.965);
float radius=length(delta),t=seconds;
float wave=sin(dot(p,vec2(12.,6.))+t*1.3+sin(p.y*9.));
float chop=cos(dot(p,vec2(-8.,22.))-t*2.+wave);
vec2 ripples=vec2(wave,chop)+delta/(radius+.1)*sin(radius*31.-t*6.)*exp(-radius*1.6);
vec2 uv=gl_FragCoord.xy/res;
vec3 reflected=texture2D(refTex,vec2(uv.x,1.-uv.y)+ripples*vec2(.003,.014)).rgb;
float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
outgoingLight=mix(outgoingLight+vec3(.0,.05,.06)*pow(.5+.5*wave*chop,3.),reflected*vec3(.64,.86,.91),activeMirror*(.19+.48*fres));
outgoingLight+=vec3(.65,.92,1.)*exp(-radius*5.)*(.7+.3*chop);
#include <opaque_fragment>`)}
const plazaStreams=new Float32Array(10*104*3),streamGeo=new T.BufferGeometry()
streamGeo.setAttribute('position',new T.BufferAttribute(plazaStreams,3))
const plazaMist=new T.Points(streamGeo,new T.PointsMaterial({color:0xddfaff,map:glowTexture,transparent:true,size:.088,opacity:.84,depthWrite:false}))
plazaMist.frustumCulled=false;scene.add(plazaMist)
function fountains(t){
rippleTime.value=t
let idx=0
for(let side of [-1,1])for(let j=-2;j<=2;j++){
let h=.49+.22*cos(t*1.8+j)+.09*(2-Math.abs(j))
for(let i=0;i<104;i++){
let f=(i/104+t*.85)%1,d=.027+.28*f*f,a=i*2.4+j
plazaStreams[idx++]=side*7.26+d*cos(a)
plazaStreams[idx++]=.486+4*f*(1-f)*h*(1+.075*sin(a*7))
plazaStreams[idx++]=59.16+1.93*j+d*sin(a)}}
streamGeo.attributes.position.needsUpdate=true}

const windowMap=texture(512,512,c=>{
let g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#385366');g.addColorStop(.6,'#7999a2');g.addColorStop(.76,'#edc49a');g.addColorStop(1,'#304552');c.fillStyle=g;c.fillRect(0,0,512,512)
for(let j=0;j<22;j++){let h=40+rnd()*215;c.fillStyle='#182d3aa3';c.fillRect(j*24,512-h,24,h)
for(let k=1;k<h/12;k++){c.fillStyle=rnd()>.82?'#ffd49185':'#abc9cd40';c.fillRect(24*j+2,512-12*k,19,4)}}
for(let j=0;j<12;j++){c.fillStyle='#ebf8ff15';c.fillRect(j*42.7,0,rnd()*42,512)}})
const curtain=new T.MeshStandardMaterial({map:windowMap,roughness:.135,metalness:.68,color:0x7b9eb6})
const portal=new T.MeshStandardMaterial({color:0x7cb1ba,metalness:.5,transparent:true,opacity:.32,roughness:.1,depthWrite:false})
box(0,10.53,48,15,12.7,.36,curtain)
box(0,9.37,48.25,14.75,4.1,.49,midnight)
sign('A T R I A',0,9.86,48.54,18.75,3.42,true)
sign('G A L L E R I A',0,8.14,48.54,5.7,.73,false)
for(let x=-7;x<=7;x+=1.4){
box(x,14.1,48.27,.09,5.5,.18,brass);box(x,5.92,48.26,.085,3,.16,brass)}
for(let y of [4.45,7.24,11.51,16.81])box(0,y,48.37,15.56,.093,.27,led)
for(let i=0;i<3;i++){
let a=mesh(new T.TorusGeometry(1.95-i*.39,.055,8,64,pi),led,0,13.68,48.56)
for(let s of [-1,1])box((1.95-i*.39)*s,12.93,48.56,.11,1.5,.11,led)}
box(0,12.19,48.56,4,.105,.11,led)
box(0,4.24,50.69,15.8,.31,5.84,bronze)
box(0,4.44,50.69,15.85,.1,5.9,gold)
box(0,4.12,53.62,15.84,.085,.07,led)
for(let i=-24;i<=24;i++)box(i*.311,4.02,50.69,.166,.145,5.7,wood)
for(let x of [-6,-3,0,3,6]){cyl(x,3.91,52.5,.124,.076,led);halo(x,3.84,52.5,.96)}
for(let s of [-1,1]){
box(s*5.42,2.14,48,4.8,4.28,.23,curtain)
box(s*3.05,2.08,48,.19,4.15,.34,bronze)
box(s*6.5,2.03,52.96,.35,4.08,.35,brass)
box(s*6.5,2.03,53.15,.05,4.08,.04,led)
group(0,0,0);root.userData.moving=true;doors.push({panel:root,s})
box(0,2,48.22,3,4,.07,portal)
for(let e of [-1,1]){box(e*1.48,2,48.22,.052,4,.132,bronze);box(0,2+e*1.94,48.22,3,.08,.12,bronze)}
box(0,1.25,48.22,2.93,.08,.095,milk);box(-s*1.28,1.45,48.32,.06,.86,.09,gold)
root=scene
box(15.6*s,7.05,47.8,16.35,14.1,1.6,stone)
box(15.08*s,6.82,48.71,11.93,11.34,.32,curtain)
for(let i=0;i<23;i++){
let x=s*(9.24+i*.536);box(x,6.85,49.03,.135,11.58,.49,brass).rotation.y=-s*.36
if(i%4===0)box(x,6.85,49.31,.035,11.58,.04,led)}
for(let y of [1.22,6.79,12.54])box(15.1*s,y,49.05,12.28,.24,.73,bronze)
box(s*7.74,8.5,48.45,.85,17,1.1,stone)
box(s*7.29,8.5,49,.097,17,.12,led)
box(s*23.65,6,18,.38,12,60,stone)
box(s*19.6,11.98,18,8,.25,60,stone)
for(let x of [3.24,3.42,11.2,21.9])box(s*x,.012,63.7,.068,.016,31.3,bronze)
for(let z of [55,59,63,67,71,75]){
box(s*3.34,.024,z,.21,.025,.62,led)
if(z<=63)halo(s*3.34,.08,z,.64)}
let x=s*7.26
box(x,.15,59.2,5.55,.31,11.42,bronze);box(x,.33,59.2,5.42,.17,11.24,stone)
box(x,.435,59.2,5.01,.07,10.89,water.material)
shade(x,0,59.2,8,14)
for(let z of [55.3,57.23,59.16,61.09,63.02]){
cyl(x,.463,z,.19,.025,brass);cyl(x,.48,z,.093,.015,led);halo(x,.59,z,.72)}
for(let z of [52,59,66,73]){
let u=s*12.3
streetBlocks.push([u,z,1.49]);shade(u,0,z,4.8,4.8)
}
for(let z of [51,62,73]){
let u=s*21.5;streetBlocks.push([u,z,.72])
cyl(u,2.57,z,.092,5.14,midnight);cyl(u,5.16,z,.57,.135,bronze);cyl(u,5.06,z,.5,.08,led);halo(u,4.95,z,1.98)}
for(let z of [68,73])for(let u of [5.7,9.5,16.1,20.4]){
cyl(s*u,.44,z,.139,.88,bronze);cyl(s*u,.86,z,.14,.085,led);streetBlocks.push([s*u,z,.44])}
}
// Bridge the pedestrian route into a perimeter street
for(let i=-12;i<=12;i++){box(i*6,-.179,84.85,3,.02,.14,milk);box(i*6,-.175,80.09,6,.02,.08,milk)}
box(0,-.09,79.47,54,.19,.27,stone)
for(let i=-4;i<=4;i++)box(i*.79,-.173,84.95,.45,.03,8.85,milk)
for(let i=-7;i<=7;i++){
let h=14+rnd()*34,x=i*8,z=98+rnd()*9
let tex=texture(128,256,c=>{c.fillStyle=['#243b49','#455967','#344859'][Math.abs(i)%3];c.fillRect(0,0,128,256)
for(let j=0;j<8;j++)for(let k=0;k<24;k++){c.fillStyle=rnd()<.29?'#ffe3a7':'#84a6bb';c.fillRect(j*16+2,k*11+1,12,7)}})
let m=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffcf96,emissiveIntensity:.13});cityWindows.push(m)
box(x,h/2,z,7.74,h,8,m);box(x,h+.45,z,5,.9,5,midnight)
for(let s of [-1,1]){let u=34+rnd()*12,b=16+rnd()*35;box(s*u,b/2,64+i*7,9,b,6.83,m);box(s*u,b,64+i*7,9.05,.16,6.94,brass)}
}
// Terraced car park
for(let j=0;j<4;j++){
let y=j*3.3
box(28.6,y,59,7.25,.34,21,milk);box(24.93,y+.41,59,.12,.76,21,stone)
box(24.83,y+.83,59,.09,.05,21,led)
if(j<3)for(let z=49;z<70;z+=5)box(25.3,y+1.6,z,.42,3.3,.42,bronze)}
group(24.74,0,57,-pi/2);panel('P    /    PARKING',0,8.18,0,6,1.2,midnight);root=scene
function car(x,y,z,a,i,velocity){
group(x,y,z,a);root.userData.moving=!!velocity
let paint=[0x18475a,0xb1472e,0xe1d9c7,0x252931,0x887873][i%5]
box(0,.61,0,4.35,.59,1.87,paint);box(-.04,.94,0,4.1,.16,1.79,paint)
box(-.14,1.26,0,2.16,.6,1.69,midnight);box(-.14,1.58,0,2.18,.1,1.75,paint)
for(let e of [-1,1]){
box(e*1.29-.14,1.26,0,.1,.77,1.67,midnight).rotation.z=e*.65
box(-.14,1.23,e*.853,.09,.59,.048,paint)
for(let j of [-1,1]){
let wheel=cyl(j*1.39,.389,e*.915,.38,.18,ink);wheel.rotation.x=pi/2
cyl(j*1.39,.389,e*1.023,.22,.04,0xb5ada0).rotation.x=pi/2}
box(2.187,.76,e*.61,.03,.13,.51,led);box(-2.19,.73,e*.59,.035,.155,.54,neon(0xff4732))}
shade(0,y<0?-.015:0,0,6.4,2.92)
if(velocity)autos.push({o:root,x,velocity})
else if(y===0)streetBlocks.push([x,z,2.63])
root=scene}
for(let j=0;j<8;j++)car(j%4*23-36,-.18,j<4?82.43:87.4,j<4?0:pi,j,j<4?6.3:-7.5)
for(let j=0;j<3;j++)car(-16+j*16,0,76.48,0,j,0)
for(let j=0;j<3;j++)for(let k=0;k<5;k++)car(28,j*3.3+.17,51+k*3.8,pi,j+k,0)
const fountainMist=new Float32Array(3*1600),streamGeometry=new T.BufferGeometry
streamGeometry.setAttribute('position',new T.BufferAttribute(fountainMist,3))
const streams=new T.Points(streamGeometry,new T.PointsMaterial({map:glowTexture,color:0xf2ffff,size:.145,transparent:true,opacity:.89,depthWrite:false}))
streams.frustumCulled=false;scene.add(streams)
for(let s of [-1,1]){
for(let z of [-15,-6,6,15])shade(5.65*s,0,z,3.98,3.98)
for(let z of [-10,10,0])shade(5.8*s,0,z,2.32,4.54)
for(let z=-40;z<=40;z+=8)shade(9.8*s,0,z,2.36,2.36)
for(let z of [-18,-12,0,6,12,18,24,30,36,42])halo(5.18*s,8.27,z+.4,1.21)}
shade(0,0,0,9.9,9.9);
let fade=0,gap=0,shadowZ=-500
function cityMotion(t,dt){
let p=cam.position
fade+=((night?1:0)-fade)*(1-Math.exp(-dt*2.65))
sky.material.uniforms.dusk.value=fade
sun.intensity=2.17-2.04*fade;ambient.intensity=1.15-.42*fade
ambient.color.setRGB(.98-.58*fade,.98-.41*fade,1)
sun.color.setRGB(1,.82-.36*fade,.63-.31*fade)
scene.fog.density=p.z>48?.0045:.0065
canopyLight.intensity=6+fade*48;halos.opacity=.39+.45*fade
for(let m of cityWindows)m.emissiveIntensity=.08+.69*fade
if(tier===2&&Math.abs(p.z-shadowZ)>13){
shadowZ=p.z;sun.target.position.set(0,0,p.z);sun.position.set(31,42,p.z+32);r.shadowMap.needsUpdate=true}
let active=p.y<5&&Math.abs(p.z-48)<4.8&&Math.abs(p.x)<4.1
gap+=clamp((active?1:0)-gap,-dt*1.75,dt*1.75)
for(let {panel,s} of doors)panel.position.x=s*(1.5+gap*3.02)
for(let {o,x,velocity} of autos)o.position.x=((x+velocity*t+46)%92+92)%92-46
if(streams.visible&&p.z>29){
for(let j=0;j<1600;j++){
let id=Math.floor(j/160),i=id%5,a=2.4*j,u=(j/160+t*1.24)%1,d=.061+.29*u
fountainMist[3*j]=(id<5?-7.26:7.26)+d*cos(a);fountainMist[3*j+1]=.47+4*u*(1-u)*(1.37+.41*sin(i+t*1.9));fountainMist[3*j+2]=55.3+1.93*i+d*sin(a)}
streamGeometry.attributes.position.needsUpdate=true}}

// Flagship showrooms occupy full-depth storefronts on Atria's ground floor.
const rooms=[],stages=[],models={},displayObjects=[],lookTargets=[],interiorPalette=[0x293026,0x282231,0x553529,0x183b3f]
const signature=new T.MeshStandardMaterial({color:interiorPalette[state.theme],roughness:.46})
const copper=new T.MeshStandardMaterial({color:0xbc9156,metalness:.35,roughness:.3})
const wool=new T.MeshStandardMaterial({color:0xb4987b,roughness:.97})
function child(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function slot(parent,key,x,y,z,size,angle=0){
let pivot=child(parent,x,y,z);pivot.rotation.y=angle
let fallback=child(pivot);fallback.userData.moving=true
stages.push({pivot,key,size,fallback});return fallback}
function loft(profile,c,x,y,z,depth=1){
let shape=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),28)
return mesh(shape,c,x,y,z,1,1,depth)}
function garment(color){
loft([[0,0],[.24,0],[.24,.052],[.272,.19],[.279,.49],[.245,.59],[.13,.64],[.116,.71],[.085,.71],[.092,.56],[0,.51]],color,0,0,0,.55)
box(0,.315,.149,.012,.61,.013,gold)
for(let e of [-1,1]){
let sleeve=loft([[0,0],[.069,0],[.069,.07],[.094,.29],[.101,.51],[.078,.572],[0,.598]],color,e*.372,-.004,0,.95);sleeve.rotation.z=e*.215
box(.155*e,.183,.124,.012,.144,.012,milk).rotation.z=-e*.38
box(.062*e,.612,.106,.078,.129,.035,color).rotation.z=e*.31}
}
function product(item){
let color=tone(item)
if(item.type===0){garment(color);return}
if(item.type===1){
orb(0,.06,0,.343,.067,.146,milk);orb(.028,.121,0,.304,.09,.135,color)
orb(-.124,.182,0,.161,.115,.126,color)
for(let j=0;j<5;j++)box(-.081+j*.041,.255-j*.013,0,.018,.02,.18,milk)
orb(-.17,.262,0,.083,.035,.078,ink);return}
if(item.type===2){
box(0,.32,0,.158,.63,.055,bronze)
for(let j=0;j<20;j++)box(0,.02+j*.032,.031,.165,.023,.024,copper)
cyl(0,.32,.065,.159,.069,gold).rotation.x=pi/2
cyl(0,.32,.103,.136,.014,midnight).rotation.x=pi/2
for(let j=0;j<12;j++){let a=j*pi/6;box(.114*sin(a),.32+.114*cos(a),.115,.007,.022,.011,led).rotation.z=-a}
for(let j of [-1,1])box(j*.035,.343,.126,.009,.095,.01,led).rotation.z=-j*.98
return}
for(let s of [-1,1]){
orb(.146*s,.144,0,.124,.096,.018,midnight)
mesh(new T.TorusGeometry(.12,.009,8,36),gold,s*.146,.144,0,1,.81,1)
box(.268*s,.192,-.122,.012,.023,.26,bronze)}
box(0,.165,0,.071,.013,.014,gold)}
function chair(x,y,z,rot){
let old=root;root=slot(root,'SheenChair',x,y,z,1.05,rot)
for(let s of [-1,1])for(let d of [-1,1])cyl(s*.31,.21,d*.29,.029,.42,copper)
orb(0,.48,0,.51,.137,.48,wool);orb(0,.742,-.35,.497,.374,.132,wool)
root=old}
function loungePlant(x,y,z){
cyl(x,y+.295,z,.34,.59,stone);cyl(x,y+.608,z,.321,.028,bronze)
for(let j=0;j<14;j++){let a=j*2.4,h=.36+rnd()*.58
let leaf=orb(x+.212*cos(a),y+.55+h*.81,z+.212*sin(a),.142,h,.046,greens[j%5])
leaf.rotation.set(0,-a,.22+j*.05,'YXZ')}}
for(let p of profiles){
group(p.side*11,0,p.z,-p.side*pi/2);let room=root
rooms.push(room);let wall=p.id===0?signature:interiorPalette[p.id%4]
box(0,2.2,-8.05,8,4.52,.2,wall);box(0,4.4,-4,8,.15,8,milk)
box(0,.024,-4,8,.045,8,stone);box(0,.056,-4.6,5.91,.016,5.5,0xb69b78)
box(0,3.86,0,8,1.06,.32,wall);sign(p.name.toUpperCase().split('').join(' '),0,3.87,.182,6.06,.79,true)
box(0,3.32,0,8,.04,.36,led)
for(let s of [-1,1]){
box(s*3.9,2.14,-3.93,.22,4.45,8.22,wood)
box(s*2.72,1.65,0,2.11,3.3,.036,glass)
for(let x of [1.62,3.78])box(s*x,1.67,0,.066,3.34,.11,copper)
for(let i=0;i<9;i++)box(s*(2.67+i*.134),2.18,-7.83,.079,4.35,.16,wood)
for(let h of [.67,1.52,2.46,3.33]){
box(3.52*s,h,-4.41,.56,.068,5.99,bronze)
box(3.22*s,h-.038,-4.41,.037,.024,5.89,led)
for(let j=0;j<6;j++){let u=-2-j*.92
if(h<1||Math.abs(u+4.27)>2.1)for(let f=0;f<3;f++)box(3.53*s,h+.08+f*.089,u,.42,.082,.51,goods[(p.id+j+f)%6])}}
for(let i=0;i<5;i++)box(s*2.5,4.285,-1-i*1.57,.05,.04,1.27,led)
for(let j=0;j<2;j++){
let x=s*1.99,z=-2.95-j*1.14,h=j?1.105:.854
cyl(x,h/2,z,.515,h,wall);cyl(x,h-.03,z,.538,.043,copper);cyl(x,h+.022,z,.54,.059,milk);shade(x,.065,z,1.66,1.66)
let anchor=child(room,x,h+.055,z)
displayObjects.push({anchor,owner:p.id,slot:j+(s>0?2:0),room})
}
loungePlant(s*2.97,.06,-.85)
chair(s*2.45,.08,-6.55,-s*.59)
}
for(let i=0;i<3;i++){let y=3.4+i*.228
mesh(new T.TorusGeometry(1.1-i*.208,.024,8,56),led,0,y,-4.14).rotation.x=pi/2
for(let d of [-1,1])cyl(d*(1.1-i*.208),(4.31+y)/2,-4.14,.009,4.31-y,copper)}
for(let j of [-1,1]){
for(let h=0;h<3;h++){
let u=j*(.86+h*.58)
box(u,4.225,-6.98,.21,.16,.21,bronze);cyl(u,4.13,-6.98,.078,.045,led)}
box(j*2.483,2.22,-7.713,.041,4.08,.038,led)}
box(0,2.1,-7.89,4.79,3.91,.064,wall)
sign(p.name.toUpperCase().split('').join(' '),0,2.97,-7.82,6.01,1.01,true)
sign('S H E L F     /     0  '+(p.id+1),0,2.26,-7.82,2.9,.43,false)
for(let x of [-1.16,1.16]){cyl(x,1.336,-7.38,.125,.42,copper);orb(x,1.58,-7.38,.192,.171,.192,led)}
box(0,.547,-7.42,3.04,1.04,.74,wood);box(0,1.08,-7.42,3.19,.08,.83,stone)
box(0,.97,-7.022,3,.036,.029,led)
root=scene
}
// Residence over the galleria
group(0,19,20);const penthouse=root
box(0,-.08,0,14,.16,12,wood);box(0,4.3,0,14,.17,12,milk)
box(0,2.14,5.97,14,4.28,.12,signature)
for(let s of [-1,1]){
box(s*6.9,2.14,0,.14,4.28,12,glass)
for(let i=-5;i<=5;i+=2)box(s*6.81,2.15,i,.09,4.3,.09,bronze)
loungePlant(5.76*s,0,4.47)}
for(let j=-6;j<=6;j+=2)box(j,2.14,-5.96,.081,4.28,.088,bronze)
box(0,2.14,-5.98,14,4.28,.08,glass)
box(-3.41,.02,-1.55,5.35,.04,5.42,wool)
root=slot(penthouse,'GlamVelvetSofa',-3.8,.06,-3.33,3.66)
box(0,.32,0,3.58,.49,1.06,signature);box(0,.72,-.47,3.58,.69,.26,signature)
for(let j=-1;j<=1;j++)box(j*1.08,.56,0,1.04,.18,.8,signature)
root=penthouse
cyl(-3.78,.285,-1.21,.26,.57,copper);cyl(-3.78,.6,-1.21,.85,.085,stone)
chair(-1.87,.05,-1.29,-1.71)
for(let i=0;i<4;i++){
let z=-4.28+i*1.36;box(5.63,.495,z,1.15,.99,1.28,signature);box(5.63,1,z,1.26,.064,1.29,stone)
let anchor=child(root,5.63,1.05,z);anchor.rotation.y=-pi/2
displayObjects.push({anchor,owner:0,slot:i,room:penthouse})}
for(let i=0;i<3;i++){cyl(-3.75+i*.57,3.72,-1.36,.012,1.14,copper);orb(-3.75+i*.57,3.12,-1.36,.22,.23,.22,led)}
root=scene
const accentLight=new T.PointLight(0xffe4b3,16,10);scene.add(accentLight)

// Curved brass rails and garments on the flagship's side walls.
for(let p of profiles){
let base=rooms[p.id];root=base
for(let side of [-1,1]){
let rail=child(base,side*3.17,0,-4.27);rail.rotation.y=-side*pi/2;root=rail
for(let x of [-1.85,1.85])cyl(x,2.94,0,.022,2.72,copper)
cyl(0,2.38,0,.027,3.87,copper).rotation.z=pi/2
for(let j=-4;j<=4;j++){
let rack=child(rail,j*.39,1.43,.04);rack.rotation.y=.99;root=rack
let col=[0xfff4dc,0xc69c72,p.tone,0x323638][(j+5+p.id)%4]
let hook=mesh(new T.TorusGeometry(.061,.009,6,16,pi*1.63),brass,0,.94,0)
stick(new V(0,.92,0),new V(0,.736,0),.019,brass)
for(let q of [-1,1]){
stick(new V(0,.765,0),new V(.255*q,.64,0),.033,wood)
let sleeve=orb(q*.235,.432,0,.087,.208,.074,col);sleeve.rotation.z=.26*q}
orb(0,.405,0,.24,.302,.091,col)
box(0,.20,0,.427,.307,.109,col)
box(0,.395,.091,.013,.58,.01,copper)
}
root=base
for(let j=0;j<17;j++)box(side*3.15,2.252,-.37-j*.064,.077,3.21,.038,wood)
for(let k=0;k<3;k++){
let x=side*(2.1+k*.335)
cyl(x,3.15,-5.37,.01,2.26,brass)
orb(x,2.19+.27*k,-5.37,.111,.267,.111,led)
}
}
box(0,.072,-1.46,2.24,.014,.068,copper);box(0,.072,-1.64,2.24,.014,.019,copper)
root=scene
}
const rays=texture(128,256,c=>{let g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#fff8df64');g.addColorStop(1,'#ffebb000');c.fillStyle=g;c.fillRect(0,0,128,256)})
for(let s of [-1,1]){
for(let k=0;k<8;k++){
let u=s*(8.99+k*1.75)
cyl(u,.23,49.78,.12,.46,bronze);cyl(u,.48,49.78,.123,.038,led)
halo(u,.57,49.78,1.76)
let wash=mesh(new T.CylinderGeometry(.15,.94,6.2,16,1,true),new T.MeshBasicMaterial({map:rays,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.32}),u,3.52,49.78)
wash.rotation.z=pi
}
for(let j=0;j<9;j++){
let x=s*(3.63+j*.78)
box(x,.024,66.47,.021,.031,1.07,copper)
}
}
// Reflections in the glazing and luminous inlays around both pools.
curtain.metalness=.51;curtain.roughness=.176
portal.opacity=.16
for(let s of [-1,1])for(let h of [-1,1]){
box(s*7.26+h*2.54,.467,59.2,.036,.021,10.92,led)
box(s*7.26,.467,59.2+h*5.46,5.09,.021,.036,led)}

// Compact the visible instances into one buffer per shape and material family.
const clubFx=new T.Group()
scene.add(clubFx)
for(const el of [...bars,...tiles,...beams,disco])clubFx.add(el)
scene.updateMatrixWorld(true)
const plain=new T.MeshStandardMaterial(),unlit=new T.MeshBasicMaterial()
const staticSimple=new Set(Object.values(mats).filter(m=>m.isMeshStandardMaterial&&!m.map&&!m.metalness&&m.roughness===1))
const areaItems=[],detailBatches=[]
function item(o){
 const g=o.geometry
 if(!g.boundingSphere)g.computeBoundingSphere()
 const sphere=g.boundingSphere.clone().applyMatrix4(o.matrixWorld)
 const radius=sphere.radius
 return {o,sphere,point:sphere.center,range:radius<.32?14:radius<.8?23:radius<1.6?32:radius<3?44:Infinity}
}
scene.traverse(o=>{
 if(!o.isMesh||o.parent===art||o.parent===clubFx||o.parent.userData.moving||o===floor||o===paving||o===sky||o.material===water.material)return
 const geom=o.geometry,m=o.material
 const entry=item(o)
 if(![cube,round,ball,quad].includes(geom)||(m.transparent&&m!==glass&&m!==soft)){
  if(entry.sphere.radius<10)areaItems.push(entry)
  return
 }
 const family=staticSimple.has(m)?plain:m.isMeshBasicMaterial&&!m.transparent&&!m.map?unlit:m
 const key=geom.uuid+family.uuid
 if(!batches.has(key))batches.set(key,{geom,family,objects:[]})
 batches.get(key).objects.push(entry)
})
for(const {geom,family,objects} of batches.values()){
 if(objects.length<2){areaItems.push(...objects);continue}
 const b=new T.InstancedMesh(geom,family,objects.length)
 b.castShadow=objects[0].o.castShadow;b.receiveShadow=true
 b.frustumCulled=false;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(let {o} of objects)o.removeFromParent()
 const tinted=family===plain||family===unlit
 if(tinted){b.setColorAt(0,plain.color);b.instanceColor.setUsage(T.DynamicDrawUsage)}
 scene.add(b)
 b.userData.last=[];detailBatches.push({b,objects,tinted})
}
batches.clear()
const detailPos=new V(999,999,999),previousLook=new T.Quaternion()
const frustum=new T.Frustum(),vp=new T.Matrix4()
let priorTier=-1,oldAspect=0
function adjustDetail(){
 const p=view.position
 if(detailPos.distanceToSquared(p)<.25&&tier===priorTier&&view.aspect===oldAspect&&view.quaternion.angleTo(previousLook)<.048)return
 previousLook.copy(view.quaternion);oldAspect=view.aspect
 frustum.setFromProjectionMatrix(vp.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
 for(let i=0;i<6;i++)frustum.planes[i].constant+=1.5
 detailPos.copy(p);priorTier=tier
 const factor=[.8,1,1.45][tier],high=tier===2
 function visible(it){
  const {point:q,range,sphere}=it
  const d=q.distanceToSquared(p)
  if(d>(range*factor)**2)return false
  if(!high){
   if(sphere.radius<8&&((p.z>54&&q.z<24&&Math.abs(q.x)>6)||(p.z<37&&q.z>53&&Math.abs(q.x)>5)))return false
   if(q.z< -48&&p.z> -36&&sphere.radius<6)return false
   if(q.y>18&&q.y<25&&p.y<12&&q.z>12&&q.z<27&&Math.abs(q.x)<7&&sphere.radius<6)return false
   for(let i=0;i<6;i++)if(frustum.planes[i].distanceToPoint(q)<-sphere.radius-Math.sqrt(d)*.06)return false
  }
  return true
 }
 for(const it of areaItems)it.o.visible=visible(it)
 for(const {b,objects,tinted} of detailBatches){
  let i=0,dirty=false
  for(const it of objects)if(visible(it)){
    if(it.slot!==i||b.userData.last[i]!==it){
      b.setMatrixAt(i,it.o.matrixWorld)
      if(tinted)b.setColorAt(i,it.o.material.color)
      it.slot=i;b.userData.last[i]=it;dirty=true
    }
    i++
  }
  b.visible=i>0;b.count=i
  if(dirty){b.instanceMatrix.needsUpdate=true;if(tinted)b.instanceColor.needsUpdate=true}
 }
 for(let a of glows)a.visible=a.position.distanceToSquared(p)<(high?2304:650)
 for(let room of rooms)room.visible=room.position.distanceToSquared(p)<(high?2500:1156)
 penthouse.visible=cam.position.y>17
 clubFx.visible=p.z< -18&&p.y<11
 art.visible=Math.abs(p.z)<(high?66:35)
}
// Each garment is linked to its owner, even when the store is out of view.
const people=[]
let crowdClock=0,dance=0
let night=false,dayIcon=$('#light').innerHTML
$('#light').onclick=()=>{night=!night;scene.background.set(night?0x162849:0x96d6ff);scene.fog.color.set(night?0x283253:0xd6dce4);$('#light').innerHTML=night?'<svg viewBox="0 0 24 24"><path d="M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z"/></svg>':dayIcon}

$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true,$('#full').style.display='none'
let views=[['Grand Atrium',0,2.35,13,0,.13],['Up Escalator',-1.14,1.72,-10.6,0,.21],['Pulse Club',0,6.72,-33,0,.06],['Down Escalator',1.14,6.72,-27,pi,-.32],['Food Court',0,1.76,29,pi,.08],['Dining Terrace',0,6.75,43,0,-.51],['Fountain Court',-3.8,1.77,4.4,-.72,.18],['West Promenade',-7.65,1.8,8,.22,.05],['East Gallery',7.85,6.7,8,.77,-.32],['North Lounge',0,1.72,-28,0,0]]
views.splice(1,0,['Sky Garden',8.85,11.73,-25,pi-.06,-.09],['Opal Court',3.75,1.78,-4.7,.86,.64],['Pixel Arcade',-5.4,1.68,-55,pi/2,-.09],['Luna Cinema',6.2,1.64,-55,-pi/2,.015],['Boutiques',8,1.7,4,-pi/2,0],['Garden Lift',-3.6,6.72,-26.55,0,.22])
views.push(['Sky Bridge',0,11.72,-11,pi,-.55]);views.push(['City Promenade',-16,1.72,73,-.54,.16],['Matcha Terrace',-13.2,1.7,55,pi/2,.08],['Atria Plaza',0,1.78,69.5,0,.132]);views.push(['Apartment',0,20.68,24,0,-.02])
for(let a of profiles)views.push([a.id===0?'Your Store':a.name+'’s Store',a.side*12.21,1.69,a.z,-a.side*pi/2,.01])
let index=19,yaw=0,pitch=.132,keys={},drag=null,dialog=$('dialog')
cam.position.set(0,1.78,69.5);cam.rotation.order='YXZ'
function visit(i){dance=0;if(playing)music(false);sheet.close();ride=null;lift=null;keys={};index=(i+views.length)%views.length;let [name,x,y,z,a,b]=views[index];cam.position.set(x,y,z);lastPlayer=null;yaw=a;pitch=b;$('#place span').textContent=name;dialog.close();canvas.animate([{opacity:.35},{opacity:1}],{duration:390})}
function rank(i){return i===21?-5:i===20?-4:i===19?-3:i===0?-2:i>=22?i-22:i+20}
views.map((v,i)=>[v,i]).sort((a,b)=>rank(a[1])-rank(b[1])).forEach(([[name,x,y],i])=>{let btn=document.createElement('button');btn.innerHTML=name+'<small>LEVEL 0'+(y>18?4:y>10?3:y>5?2:1)+'　↗</small>';btn.onclick=()=>visit(i);dialog.append(btn)})
$('#directory').onclick=$('#place').onclick=()=>dialog.showModal();$('#close').onclick=()=>dialog.close()
$('#prev').onclick=()=>visit(index-1);$('#next').onclick=()=>visit(index+1)
onkeydown=e=>{if(!network.open)keys[e.code]=true};onkeyup=e=>keys[e.code]=false;onblur=()=>{keys={};drag=null}
canvas.onpointerdown=e=>{press=[e.clientX,e.clientY];drag=e.pointerId;canvas.setPointerCapture(drag)}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{if(e.pointerId===drag){yaw-=e.movementX*.004;pitch=clamp(pitch-e.movementY*.004,-1.36,1.36)}}
document.querySelectorAll('#pad button').forEach((b,i)=>{let k=i?'KeyS':'KeyW';b.style.touchAction='none';b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[k]=true};b.onlostpointercapture=()=>keys[k]=false})
let ride=null,ctx,track,playing=false
const act=$('#action')
function music(on){
if(!on){track?.stop();track=null;playing=false;return}
ctx??=new AudioContext();ctx.resume()
let rate=ctx.sampleRate,beat=60/120,buf=ctx.createBuffer(1,rate*beat*32,rate),out=buf.getChannelData(0)
for(let i=0;i<out.length;i++){
let t=i/rate,b=t/beat,u=t%beat,h=t%.25,v=t%.125,f=[55,41.203,65.406,48.999][Math.floor(b/8)],m=[1,1.5,2,2.378,3,2,1.5,2][Math.floor(b*2)%8]
let kick=sin(2*pi*(48*u+2.5*(1-Math.exp(-u*36))))*Math.exp(-15*u)
let bass=sin(2*pi*f*h)*sin(4*pi*h)**2
let arp=sin(2*pi*f*m*4*h)*Math.exp(-11*h)*Math.min(1,h*150)
let hats=(rnd()-.5)*Math.exp(-62*v)*(Math.floor(b*4)%4===2?.16:.055)
out[i]=.21*kick+.11*bass+.075*arp+hats}
track=ctx.createBufferSource();track.buffer=buf;track.loop=true;track.connect(ctx.destination);track.start();playing=true}
function board(up){
let p=cam.position
ride={up,x:p.x,y:p.y,z:p.z,elapsed:0}
yaw=up?0:pi;pitch=up?.23:-.36;keys={}}
function context(){
let p=cam.position
if(lift||ride)return 'ride'
if(p.y>18)return 'home'
if(shopAt(p.x,p.y,p.z)?.profile)return 'shop'
if(p.y>5&&Math.abs(p.x+3.6)<1.6&&Math.abs(p.z+28.9)<2.55)return p.y>10?'lower':'raise'
if(p.y>10)return ''
if(p.z< -49)return p.x< -2?'arcade':p.x>2?'cinema':''

if(p.y<5&&p.z<=-9.5&&p.z>=-14.1&&Math.abs(p.x+1.14)<1.85)return 'up'
if(p.y>5&&p.z>=-28.6&&p.z<=-24&&Math.abs(p.x-1.14)<1.85)return 'down'
if(p.y>5&&p.z< -32.1)return 'club'
return ''}
act.onclick=()=>{
let mode=context()
if(mode==='shop'){let owner=shopAt(cam.position.x,cam.position.y,cam.position.z).profile.id;owner?browse(owner):dashboard()}
if(mode==='home')network.edit()
if(mode==='up'||mode==='down')board(mode==='up')
if(mode==='club'){
 dance=dance?0:1
 if(dance&&!third)switchView()
 if(playing!==!!dance)music(!!dance)
}
if(mode==='raise'||mode==='lower'){lift={u:0,up:mode==='raise',from:cam.position.clone()};keys={};yaw=pi;pitch=0}
if(mode==='arcade')startGame()
if(mode==='cinema')network.cinemaMenu()
}
addEventListener('keydown',e=>{if(!network.open&&e.code==='KeyE'&&!dialog.open&&!media.open&&!sheet.open&&!e.repeat)act.click()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){music(false);dance=0}})
// Draw all moving treads in one instanced batch, preserving their local offsets.
const treads=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),steps.length*5)
const treadMatrix=new T.Matrix4()
let treadIndex=0
for(let {g} of steps){
 for(let part of g.children){part.updateMatrix();treads.setColorAt(treadIndex++,part.material.color)}
 g.removeFromParent()
}
treads.frustumCulled=false;treads.receiveShadow=true;scene.add(treads)
function updateZones(t,dt){
let p=cam.position
treads.visible=Math.abs(p.z+19)<54&&((p.z+19)*cos(yaw)+p.x*sin(yaw)>-11)
if(treads.visible){
let n=0
for(let {g,x,i,lane} of steps){
let u=((i/25-lane*t/6)%1+1)%1
g.position.set(x,.035+5*u,-14-10*u);g.updateMatrix()
for(let part of g.children)treads.setMatrixAt(n++,treadMatrix.multiplyMatrices(g.matrix,part.matrix))}
treads.instanceMatrix.needsUpdate=true}
if(ride){
let a=ride,dir=a.up?1:-1
if(!dialog.open)a.elapsed+=dt
let entry=Math.min(1,a.elapsed/1.15),u=clamp((a.elapsed-1.15)/6,0,1),v=a.up?u:1-u
let exit=clamp((a.elapsed-7.15)/.65,0,1)
p.set(T.MathUtils.lerp(a.x,-dir*1.14,entry),T.MathUtils.lerp(a.y,1.74+5*v,entry),T.MathUtils.lerp(a.z,-14-10*v,entry)-dir*exit*1.33)
if(exit>=1){ride=null;index=a.up?9:7;keys={}}}
let mode=context(),label=mode==='up'?'↑   Ride to Level 2':mode==='down'?'↓   Ride to Level 1':mode==='club'?(dance?'Stop dancing':'♫   Dance'):''
if(mode==='shop')label=shopAt(p.x,p.y,p.z).profile.id===0?'Manage your store':'Browse collection'
if(mode==='home')label='Open Avatar Studio'
if(mode==='raise')label='↑   Sky Garden  •  Level 3'
if(mode==='lower')label='↓   North Landing  •  Level 2'
if(mode==='arcade')label='▶   Play Star Drift'
if(mode==='cinema')label='▶   Choose a film'
if(mode!=='club')dance=0
$('#danceSet').hidden=!dance
if(dance)$('#danceSet').textContent=['','Groove','Shuffle','Reach'][dance]+'  ·  Next move →'
if(playing&&mode!=='club')music(false)
act.hidden=!label
if(label&&act.textContent!==label)act.textContent=label
let place=ride?(ride.up?'Going up':'Going down'):mode==='club'?'Pulse Club':p.y>5?(p.z<=-24?'North Landing':p.z>=42?'Dining Terrace':p.x>0?'East Gallery':'West Gallery'):p.z>=27?'Food Court':p.z< -24?'North Lounge':mode==='up'?'Up Escalator':Math.hypot(p.x,p.z)<6?'Fountain Court':Math.abs(p.x)>7?(p.x>0?'East Arcade':'West Arcade'):'Grand Atrium'
let store=shopAt(p.x,p.y,p.z)
if(p.y>18)place='Apartment'
else if(p.y<5&&p.z>46)place=p.z>68?'City Promenade':p.x< -12?'Matcha Terrace':'Atria Plaza'
else if(lift)place='Garden Lift'
else if(p.y>10)place=Math.abs(p.x)<7&&Math.abs(p.z+8)<4?'Sky Bridge':'Sky Garden'
else if(mode==='arcade')place='Pixel Arcade'
else if(mode==='cinema')place='Luna Cinema'
else if(p.z< -48)place='The Lobby'
else if(store)place=store.name
else if(!ride&&p.y<5&&Math.hypot(p.x,p.z+8)<5.2)place='Opal Court'
else if(place==='West Arcade'||place==='East Arcade')place=p.x<0?'West Promenade':'East Promenade'
if($('#place span').textContent!==place)$('#place span').textContent=place
if(p.z< -19&&p.y>4&&p.y<10&&clubFx.visible){
disco.rotation.y=t*.84
bars.forEach((o,j)=>{o.scale.y=.45+2.58*(.5+.5*sin(t*4+j*.44)*cos(t*2-j*.18));o.position.y=5.87+o.scale.y/2})
tiles.forEach(o=>{let d=Math.hypot(o.position.x,o.position.z+39);o.material.color.setHSL(.74+.18*sin(d*.6-t*1.4),.89,.18+.33*(.5+.5*cos(d*1.75-t*2*pi)))})
beams.forEach((o,j)=>o.rotation.set(.27*sin(t+j*2),0,-Math.sign(o.position.x)*(.74+.29*sin(t*1.14+j))))}
}

function move(dx,dz){
if(ride||lift||media.open||sheet.open||dialog.open)return
let p=cam.position
if(allowed(p.x+dx,p.z))p.x+=dx;if(allowed(p.x,p.z+dz))p.z+=dz}
function allowed(x,z){let p=cam.position,ax=Math.abs(x)
if(p.y>18)return ax<6.28&&z>14.8&&z<25.32&&!(x< -1&&z>16&&z<21.25)&&!(x>4.45&&z<21)
if(p.y<5&&z>43.28){
if(z<49.1)return ax<2.72
if(ax>24.8||z>78.1)return false
if(ax>4.15&&ax<10.38&&z>53.15&&z<65.32)return false
if(x< -15.5&&x> -19.8&&z>51&&z<59)return false
return !streetBlocks.some(([a,b,d])=>Math.hypot(x-a,z-b)<d)}
if(p.y>10){
if(z< -31.58||z> -2.44||ax>14.36)return false
if(gardenBeds.some(([u,v])=>Math.hypot(x-u,z-v)<1.86||Math.abs(ax-10.42)<.61&&Math.abs(z-v)<1.63))return false
if(z<=-24.45)return !(Math.abs(x+3.6)<1.62&&z< -27.38)
return ax>7.53||Math.abs(z+8)<3.58&&(ax>2.68||Math.abs(z+8)>2.44)}
if(p.y<5&&z< -47.2){
if(z> -49)return ax<2.94
if(z< -61.38||ax>16.32)return false
if(ax>2.65&&ax<3.42&&Math.abs(z+55)>1.69)return false
if(x< -3.4)return x> -14.8&&Math.abs(z+55)<4.16
if(x>3.42&&x<12.38&&Math.abs(z+55)>.81&&Math.abs(z+55)<4.32)return false
return true}
if(Math.abs(z)>47.22)return false
if(ax>10.51){
let shop=shopAt(x,p.y,z)
if(shop?.profile){
let u=Math.abs(z-shop.z),v=ax-11
return v<7.38&&(v<.68?u<1.25:u<3.21)&&!(v>2.32&&v<4.54&&u>1.05&&u<3.2)&&!(v>5.42&&u>2.5)}
if(!shop||ax>13.65)return false
let dz=Math.abs(z-shop.z)
return ax<12.6?dz<.91:dz<2.36}
if(p.y>5&&Math.abs(x+3.6)<1.62&&z< -27.38&&z> -30.72)return false


if(p.y>5){
if(z < -31.5 && z > -32.45 && Math.abs(x)>2.25)return false
if(z< -32 && (Math.abs(x)>9.8||z< -43.3||Math.abs(x)>6.6&&z< -34))return false
return Math.abs(x)>7.48||z<=-24.4||z>=42.4}
if(z< -13.8&&z> -24.3&&Math.abs(x)<2.62)return false
if(z>43.3&&ax>2.84||z>32&&ax>8.35)return false
if(blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d))return false
if(Math.hypot(x,z)<3.65)return false
if([-15,-6,6,15].some(a=>Math.hypot(Math.abs(x)-5.65,z-a)<1.4))return false
if(Math.abs(Math.abs(x)-5.8)<.78&&[-10,0,10].some(a=>Math.abs(z-a)<1.8))return false
return Math.abs(x)<9.15||Math.abs(z-Math.round(z/8)*8)>.72}
canvas.onwheel=e=>{let v=clamp(e.deltaY*.005,-.6,.6);move(sin(yaw)*v,cos(yaw)*v)}
let lift=null
function shopAt(x,y,z){return y<10&&Math.abs(x)>10.51&&shops.find(a=>a.x*x>0&&Math.abs(a.z-z)<3.65&&Math.floor(y/5)*5===a.y)}
film.fillStyle='#111932';film.fillRect(0,0,1024,512)
film.textAlign='center';film.fillStyle='#f3dcad';film.font='96px Georgia';film.fillText('L U N A',512,235)
film.font='26px Arial';film.fillText('C I N E M A    /    N O W   S H O W I N G',512,321)
screenMap.needsUpdate=true
const media=$('#media'),game=$('#game'),gc=game.getContext('2d')
let gx,score,hearts,gameTime,objects,over,spawnAt
function startGame(){gx=360;score=gameTime=spawnAt=0;hearts=3;objects=[];over=false;keys={};if(!media.open)media.showModal()}
$('#exitGame').onclick=()=>media.close();media.onclose=()=>keys={};$('#replay').onclick=startGame
game.onpointerdown=e=>{game.setPointerCapture(e.pointerId);game.onpointermove(e)}
game.onpointermove=e=>{let b=game.getBoundingClientRect();gx=clamp((e.clientX-b.left)*720/b.width,20,700)}
function play(dt){
if(over)return
let c=gc;gameTime+=dt
gx=clamp(gx+dt*460*(!!(keys.ArrowRight||keys.KeyD)-!!(keys.ArrowLeft||keys.KeyA)),20,700)
if(gameTime>=spawnAt){objects.push({x:25+rnd()*670,y:-20,star:rnd()<.42});spawnAt=gameTime+Math.max(.21,.55-gameTime*.009)}
c.fillStyle='#090d29';c.fillRect(0,0,720,460)
for(let i=0;i<108;i++){c.fillStyle='#9fa4e3';c.fillRect(i*139%720,(i*i+gameTime*(24+i%4*17))%460,2,2)}
c.fillStyle='#63fbe6';c.beginPath();c.moveTo(gx,374);c.lineTo(gx-21,418);c.lineTo(gx,408);c.lineTo(gx+21,418);c.fill()
for(let o of objects){
o.y+=dt*Math.min(436,146+gameTime*7)
c.fillStyle=o.star?'#ffdd61':'#ec618a';c.beginPath()
for(let i=0;i<10;i++){let a=i*pi/5+gameTime,r=o.star?(i%2?8:19):17+sin(i*64)*3;c.lineTo(o.x+cos(a)*r,o.y+sin(a)*r)}c.fill()
if(Math.hypot(o.x-gx,o.y-398)<31){if(o.star)score+=10;else hearts--;o.y=500}}
objects=objects.filter(o=>o.y<485)
c.font='bold 20px Arial';c.fillStyle='white';c.textAlign='left';c.fillText('SCORE   '+score,24,36);c.fillText('LIVES   '+Math.max(0,hearts),590,36)
if(hearts<=0||gameTime>60){over=true;c.fillStyle='#090c28dd';c.fillRect(0,0,720,460);c.textAlign='center';c.fillStyle='#80ffe7';c.font='bold 38px Arial';c.fillText(hearts<=0?'GAME OVER':'FLIGHT COMPLETE',360,201);c.font='24px Arial';c.fillText(score+' POINTS',360,256)}}
function animateNew(t,dt){
sky.position.copy(cam.position);cityMotion(t,dt)
jets.visible=Math.abs(cam.position.z)<34&&cam.position.z*cos(yaw)+cam.position.x*sin(yaw)>-8
streams.visible=plazaMist.visible=cam.position.z>23&&(cam.position.z-59)*cos(yaw)+cam.position.x*sin(yaw)>-16
cabin.position.set(-3.6,lift?cam.position.y-1.72:cam.position.y>10?10:5,-29);if(lift&&!dialog.open){
let l=lift;l.u=Math.min(1,l.u+dt/4.5)
let b=clamp((l.u-.2)/.6,0,1),h=b*b*(3-2*b),enter=Math.min(1,l.u*5)
cam.position.set(T.MathUtils.lerp(l.from.x,-3.6,enter),l.from.y+(l.up?5:-5)*h,T.MathUtils.lerp(l.from.z,-29,enter)+Math.max(0,(l.u-.8)*10))
if(l.u>=1){lift=null;keys={}}}
if(media.open)play(dt)
crowdClock+=dt
}

const view=cam.clone(),cast=createCast(scene,new GLTFLoader(),asset,worn,tone)
let footHeight=0
const network=world({cast,people,shade,scene,clear(){keys={};drag=null;velocityX=velocityZ=0},position(){
 const p=cam.position
 return {x:+p.x.toFixed(2),y:+(p.y>18?19:ride||lift?p.y-1.72:footHeight).toFixed(2),z:+p.z.toFixed(2),angle:+(heading%(2*pi)).toFixed(3),dance}
}})
$('#danceSet').onclick=()=>{dance=dance%3+1}
const playerShade=shade(0,0,0,1.32,1.06)
let third=true,heading=pi,follow=3.62,currentSpeed=0,lastPlayer=null,forceAim=true
function switchView(){third=!third;lastPlayer=null;forceAim=true;$('#perspective').setAttribute('aria-pressed',String(third));$('#perspective span').textContent=third?'Third person':'First person'}
$('#perspective').onclick=switchView
addEventListener('keydown',e=>{if(!network.open&&e.code==='KeyV'&&!sheet.open&&!media.open&&!dialog.open&&!e.repeat)switchView()})
function followPlayer(t,dt){
const pos=cam.position,level=pos.y>18?19:pos.y>10?10.08:pos.y>5?5:0
const room=shopAt(pos.x,pos.y,pos.z)
let ground=level+(room?.profile?.id!=null?.067:0)+(pos.z< -32&&level===5?.14:0)
let teleport=!lastPlayer||lastPlayer.distanceToSquared(pos)>1
if(teleport){heading=yaw+pi;currentSpeed=0;follow=3.62}
else{
let dx=pos.x-lastPlayer.x,dz=pos.z-lastPlayer.z
let speed=Math.hypot(dx,dz)/Math.max(dt,.002)
currentSpeed+=(speed-currentSpeed)*(1-Math.exp(-dt*16))
if(speed>.07){
let delta=Math.atan2(dx,dz)-heading
heading+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*14))
}}
lastPlayer=pos.clone()
let chase=third&&cast.ready&&!ride&&!lift
let step=room?2.85:3.62,tilt=clamp(pitch,-.94,.49)
let range=step
if(chase)for(let a=.14;a<=step+.12;a+=.12){
let x=pos.x+sin(yaw)*a*cos(tilt),z=pos.z+cos(yaw)*a*cos(tilt)
if(!allowed(x,z)){range=Math.max(.05,a-.22);break}}
follow=Math.min(range,follow+dt*4.2)
chase=chase&&follow>1.01
view.copy(cam)
if(chase){
let shoulder=follow*cos(tilt)
view.position.set(pos.x+shoulder*sin(yaw),ground+1.42+follow*(.215-sin(tilt)*.44),pos.z+shoulder*cos(yaw))
view.position.y=clamp(view.position.y,ground+.57,ground+(room?3.02:3.48))
view.rotation.set(tilt*.84-.124-.082*clamp((view.aspect-1.17)*2,0,1),yaw,0,'YXZ')
}
playerShade.visible=chase;playerShade.position.set(pos.x,ground+.024,pos.z)
view.updateMatrixWorld()
footHeight=ground
cast.update(people,pos,chase,heading,currentSpeed,ground,crowdClock,dt,view,tier,network.avatar,dance)
}

let press=null,loadState='Models load on demand',preview=null,studioRenderer,studio,eye,modelCount=0,viewing=null
const modelKeys=['','MaterialsVariantsShoe','ChronographWatch','SunglassesKhronos'],modelSize=[.72,.66,.58,.54]
const sourceBase='https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/'
const badges=['Personal collection','Possession reviewed','Authentication sample','Personal collection']
const shopMaterials=new WeakMap()
function showroomMaterial(m){
 if(shopMaterials.has(m))return shopMaterials.get(m)
 const lens=m.transmission>0
 const replacement=new T.MeshStandardMaterial({
 color:lens?(m.ior>1.51?0x263145:0x999fa6):m.color,map:m.map,
 metalness:lens?.38:m.metalness,roughness:lens?.15:m.roughness,
 transparent:lens||m.transparent,opacity:lens?.27:m.opacity,depthWrite:!lens,side:m.side
 })
 shopMaterials.set(m,replacement);return replacement
}
function fitModel(key,size,showroom=true){
let copy=models[key].clone(true),b=new T.Box3().setFromObject(copy),v=b.getSize(new V()),parent=new T.Group()
if(showroom)copy.traverse(o=>{
 if(o.isLight)o.visible=false
 if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(showroomMaterial):showroomMaterial(o.material)
})
copy.position.sub(b.getCenter(new V()));copy.position.y+=v.y*.5
parent.add(copy);parent.scale.setScalar(size/Math.max(v.x,v.y,v.z));return parent}
function buildItem(a,full=true,showroom=true){
if(a.photo)return photoFrame(a)
let key=modelKeys[a.type]
if(full&&models[key])return fitModel(key,modelSize[a.type],showroom)
let g=new T.Group,old=root;root=g;product(a);root=old;return g}
function updateCases(){
cast.refresh()
for(let d of displayObjects){
let options=owned(d.owner).filter(a=>a.type===d.slot&&(d.room===penthouse||a.policy!==4))
let a=options.find(a=>a.wear)||options[options.length-1]
let version=a?a.id+'-'+!!models[modelKeys[a.type]]+'-'+!!a.photo:'empty'
if(d.version===version)continue
d.version=version;d.item=a;d.anchor.clear()
if(a){let o=buildItem(a);o.rotation.y=d.slot%2?.35:-.22;d.anchor.add(o);d.fine=o;d.simple=null
if(!a.photo&&models[modelKeys[a.type]]){d.simple=buildItem(a,false);d.simple.rotation.y=o.rotation.y;d.anchor.add(d.simple);d.simple.visible=false}}}
signature.color.set(interiorPalette[state.theme])
}
const creditInfo=[
['MaterialsVariantsShoe','Shopify, 2021 · CC BY 4.0'],
['ChronographWatch','Darmstadt Graphics Group GmbH, 2025 · Eric Chadwick · CC BY 4.0 · Khronos logo'],
['SunglassesKhronos','Darmstadt Graphics Group GmbH, 2024 · Eric Chadwick · CC BY 4.0 · Khronos and 3D Commerce logos'],
['SheenChair','Wayfair LLC, 2020 · Eric Chadwick · CC0'],
['GlamVelvetSofa','Wayfair LLC, 2021 · Eric Chadwick · CC BY 4.0']]
function uploadPanel(){
show('Add a piece','<p>Choose a photo from this device. It stays in your browser. The 3D display uses a framed photo and the avatar uses a colored garment or accessory.</p><form id="upload"><label>Item name</label><input name="title" maxlength="36" required placeholder="Midnight bomber"><label>Category</label><select name="type">'+options(slots,0)+'</select><label>Accent color</label><input name="tint" type="color" value="#1849ed" style="height:45px"><label>Photo</label><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required><label>Display setting</label><select name="policy">'+options(policies,4)+'</select><label>Price or private minimum ($)</label><input name="price" type="number" required min="1" max="9999999" value="100"><p id="error"></p><button type="submit" class="cta">Add to wardrobe</button></form>')
$('#upload').onsubmit=async e=>{
e.preventDefault()
let f=e.currentTarget,values=new FormData(f),title=values.get('title').trim()
let fail=t=>{if($('#error'))$('#error').textContent=t}
if(!title||/[<>&]/.test(title))return fail('Please use a name without angle brackets or ampersands.')
let file=values.get('file')
if(file.size>20000000||!['image/png','image/jpeg','image/webp'].includes(file.type))return fail('Use a JPG, WebP or PNG up to 20 MB.')
let submit=f.querySelector('button');submit.disabled=true
try{
let im=await createImageBitmap(file),c=document.createElement('canvas'),ratio=Math.min(1,768/Math.max(im.width,im.height))
c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio))
let ctx=c.getContext('2d');ctx.fillStyle='#f5f3ee';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);im.close()
if(!sheet.open||!f.isConnected)return
let item={id:state.items.length,owner:0,origin:0,photo:c.toDataURL('image/jpeg',.81),name:title,type:+values.get('type'),price:+values.get('price'),policy:+values.get('policy'),wear:true,tint:parseInt(values.get('tint').slice(1),16)}
for(let a of owned(0))if(a.type===item.type)a.wear=false
state.items.push(item);saveState();updateCases();notice=persistent?'Added to your wardrobe.':'Added for this session only. Browser storage is full or unavailable.';dashboard()
}catch{fail('Could not process the picture. Try a smaller JPEG.')}finally{submit.disabled=false}}
}
function photoFrame(a){
let old=root,g=new T.Group;root=g
box(0,.33,0,.59,.66,.065,bronze)
let map=new T.TextureLoader().load(a.photo,tex=>{
let ar=tex.image.width/tex.image.height
plane.scale.set(Math.min(.52,.58*ar),Math.min(.58,.52/ar),1)})
map.colorSpace=T.SRGBColorSpace
let plane=mesh(quad,new T.MeshBasicMaterial({map}),0,.33,.039,.52,.58,1)
root=old;return g}
const skies={},hdr=new HDRLoader()
let settled=false
async function lightSetup(){
let env=new T.PMREMGenerator(r)
let images=new T.TextureLoader()
async function environment(name){
let tex=await hdr.loadAsync(asset(name+'.hdr'))
tex.mapping=T.EquirectangularReflectionMapping
skies[name]=env.fromEquirectangular(tex).texture;tex.dispose()
}
async function material(m,name,u,v){
let maps=await Promise.all(['diff','rough','nor_gl'].map(k=>images.loadAsync(asset(name+'_'+k+'_1k.jpg'))))
maps[0].colorSpace=T.SRGBColorSpace
for(let map of maps){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(u,v);map.anisotropy=2}
m.bumpMap=null;m.map=maps[0];m.roughnessMap=maps[1];m.normalMap=maps[2];m.normalScale.set(.34,.34)
m.roughness=name==='marble_01'?.64:.82;m.needsUpdate=true
}
await Promise.allSettled([environment('modern_buildings'),material(floor.material,'marble_01',7,23),material(mats[wood],'oak_veneer_02',1,1)])
env.dispose();settled=true
}
function setEnvironment(){
const indoor=cam.position.z<47||cam.position.y>18
let target=skies.modern_buildings
if(target&&target!==scene.environment){scene.environment=target;r.shadowMap.needsUpdate=true}
scene.environmentIntensity=indoor?.31-fade*.15:.29-fade*.16
scene.environmentRotation.y=-1.4
r.toneMappingExposure=(indoor?.96:.76)+fade*.30
}
const loader=new GLTFLoader(),requested=new Set()
async function requestModel(key){
if(!key||requested.has(key))return
requested.add(key)
try{
let g=await loader.loadAsync(asset(key+'.glb'))
models[key]=g.scene;modelCount++
for(let stage of stages.filter(a=>a.key===key)){
let loaded=fitModel(key,stage.size);stage.pivot.add(loaded);stage.fallback.visible=false
let ownerRoom=rooms.indexOf(stage.pivot.parent)
if(ownerRoom>=0)stage.owner=ownerRoom
stage.model=loaded}
updateCases()
if(viewing&&modelKeys[viewing.type]===key&&sheet.open&&$('#inspect'))inspect(viewing)
}catch(e){console.warn(key,e)}}
function inspect(a){
if(!a.photo)requestModel(modelKeys[a.type])
try{startInspector(a)}catch{viewing=null;$('#inspect').textContent='Close-up unavailable. You can still view the piece in the store.'}}
function startInspector(a){
if(!studioRenderer){
studioRenderer=new T.WebGLRenderer({alpha:true,antialias:true});studioRenderer.setSize(680,396,false)
studio=new T.Scene;eye=new T.PerspectiveCamera(33,680/396,.01,20)
let l=new T.DirectionalLight(0xffecd5,2.7);l.position.set(3,4,5)
let rim=new T.DirectionalLight(0xb8d6ff,2.2);rim.position.set(-2,1,-2)
studio.add(l,rim,new T.HemisphereLight(0xffffff,0xe4d5c4,1.64))
let c=studioRenderer.domElement
c.onpointerdown=e=>c.setPointerCapture(e.pointerId)
c.onpointermove=e=>{if(preview&&c.hasPointerCapture(e.pointerId)){preview.rotation.y+=e.movementX*.014;preview.rotation.x=clamp(preview.rotation.x+e.movementY*.014,-1.47,1.47);preview.userData.fixed=true}}
}
if(preview)studio.remove(preview)
let g=buildItem(a,true,false),bounds=new T.Box3().setFromObject(g),v=bounds.getSize(new V())
g.position.sub(bounds.getCenter(new V()))
preview=new T.Group;preview.add(g);studio.add(preview)
let dist=Math.max(v.y,v.x*.66,v.z*.72)*2.45
eye.position.set(0,dist*.19,dist);eye.lookAt(0,0,0)
preview.rotation.y=-.3
$('#inspect').replaceChildren(studioRenderer.domElement)
}
let notice=''
function button(t,op,cls=''){return '<button class="'+cls+'" data-op="'+op+'">'+t+'</button>'}
function pair(a,b){return '<div class="row">'+a+b+'</div>'}
function show(title,html,back='dash'){
keys={};viewing=null
page.innerHTML='<div class="bar">'+button(back?'←':'⌂',back||'dash')+'<b>SHELF <small> / CITY</small></b>'+button('×','quit')+'</div><h2>'+title+'</h2>'+(notice?'<p class="notice">'+notice+'</p>':'')+html+'<p class="sub">Local demo · Sample items and profiles · '+(persistent?'Saved in this browser':'Session only')+'</p>'
notice='';if(!sheet.open)sheet.showModal();sheet.scrollTop=0}
function itemRow(a){
return button('<span class="chip" style="background:'+hex(tone(a))+'">'+['J','S','W','G'][a.type]+'</span><span class="title"><b>'+a.name+'</b><br><span class="sub">'+policies[a.policy]+(a.wear?' · Wearing':'')+'</span></span><b>'+(a.policy===0?dollars(a.price):'↗')+'</b>','item:'+a.id)}
function dashboard(){
show('My Shelf','<p>Local collection · '+owned(0).length+' pieces · '+state.following.length+' following</p>'+pair(button('Your store','go:21'),button('Apartment','go:20'))+button('Explore sample stores →','owners','cta')+button('＋ Add your own piece','upload')+pair(button('Offers ('+state.offers.length+')','offers'),button('Saved ('+state.saved.length+')','saved'))+'<h3>Wardrobe</h3>'+owned(0).map(itemRow).join('')+'<h3>Interior finish</h3>'+pair(...['Olive','Plum'].map((v,i)=>button((i===state.theme?'✓ ':'')+v,'theme:'+i)))+pair(...['Walnut','Lagoon'].map((v,i)=>button((i+2===state.theme?'✓ ':'')+v,'theme:'+(i+2))))+button('Model credits & controls','credits'),'')}
function owners(){
show('Store directory','<p>Sample collections are separate from live visitors.</p>'+profiles.slice(1).map(a=>button('<span class="chip" style="background:'+hex(a.tone)+'">'+a.name[0]+'</span><span class="title"><b>'+a.name+'</b><br><span class="sub">'+(state.following.includes(a.id)?'Following · ':'')+'Unit '+(101+a.id)+'</span></span>View →','browse:'+a.id)).join(''))}
function browse(id,look=false){
let p=profiles[id],list=owned(id).filter(a=>(!id||a.policy!==4)&&(!look||a.wear))
show(look?'Shop the look':p.name+'’s Shelf','<p>@'+p.name.toLowerCase()+' · Unit '+(id+101)+'</p>'+button('Visit '+(id?p.name+'’s store':'your store')+' →','go:'+(21+id),'cta')+
(id?pair(button(state.following.includes(id)?'Following ✓':'Follow','follow:'+id),button(look?'Entire store':'Shop the look',(look?'browse:':'look:')+id)):'')+
'<h3>'+(look?'Currently wearing':'Collection')+'</h3>'+(list.map(itemRow).join('')||'<p>No public items here.</p>'),id?'owners':'dash')}
function options(list,selected){return list.map((x,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+x+'</option>').join('')}
function detail(id){
let a=state.items[id],mine=!a.owner,owner=profiles[a.owner],canTrade=owned(0).filter(x=>x.policy!==4)
let html='<p>@'+owner.name.toLowerCase()+' · '+slots[a.type]+' · '+policies[a.policy]+'</p><div class="look" id="inspect"></div><p class="sub">Drag to rotate · Illustrative 3D model</p>'
if(a.photo)html=html.replace('Illustrative 3D model','Your photo · framed display')
if(mine)html+=button(a.wear?'Remove from outfit':'Wear this piece','wear:'+id,'cta')+'<label>Who can see or offer on this piece?</label><select id="policy">'+options(policies,a.policy)+'</select><label>Price or private Tempt Me minimum ($)</label><input id="price" type="number" min="1" max="9999999" value="'+a.price+'">'+button('Save listing','listing:'+id,'cta')+'<p class="sub">Private pieces stay in your wardrobe. The store shows one public piece per category.</p>'
else{
html+=pair(button(state.saved.includes(id)?'Saved ✓':'Save item','save:'+id),button('Visit store','go:'+(21+a.owner)))
if(a.policy<2)html+='<label>'+(a.policy===0?'Asking '+dollars(a.price):'Tempt Me · private minimum')+'</label><input type="number" id="bid" min="1" max="9999999" placeholder="Your offer in dollars">'+button('Simulate offer','bid:'+id,'cta')
if(a.policy<=2&&canTrade.length)html+='<label>Offer a piece in exchange</label><select id="swap">'+canTrade.map(x=>'<option value="'+x.id+'">'+x.name+'</option>').join('')+'</select>'+button('Simulate trade','trade:'+id,'cta')
if(a.policy===3)html+='<p>Display only. This owner has disabled offers.</p>'}
if(a.photo&&mine)html+=button('Remove my photo…','confirm:'+id)
show(a.name,html+'<p class="sub">This demo does not verify possession or authenticity. No real payments or messages.</p>',mine?'dash':'browse:'+a.owner);viewing=a;inspect(a)}
function toggle(list,id){let i=list.indexOf(id);if(i<0)list.push(id);else list.splice(i,1);saveState()}
function offers(){
show('Offers','<p>Sample offers are saved as local drafts. No messages are sent.</p>'+(state.offers.map((o,i)=>'<h3>'+state.items[o.item].name+' · @'+profiles[o.seller].name.toLowerCase()+'</h3><p>'+(o.trade!=null?'Trade for '+state.items[o.trade].name:'Offered '+dollars(o.amount)+(o.counter?' · Counter '+dollars(o.counter):''))+' · '+o.status+'</p>'+(['Countered','Accepted'].includes(o.status)?pair(button(o.counter?'Accept counter':'Complete demo','finish:'+i),button('Decline','cancel:'+i)):'')).join('')||'<p>No offers yet.</p>')+button('Browse stores','owners','cta'))}
function deal(a,trade){
if(!a.owner||a.policy>2||!trade&&a.policy===2)return
let o={item:a.id,seller:a.owner,status:'Draft'}
if(trade){
let b=state.items[+$('#swap').value];if(!b||b.owner||b.policy===4)return
o.trade=b.id}
else{
let n=+$('#bid').value;if(!Number.isInteger(n)||n<1||n>9999999){notice='Enter a whole dollar amount from $1 to $9,999,999.';return detail(a.id)}
o.amount=n
}
state.offers.unshift(o);saveState();offers()}
function complete(i){
let o=state.offers[i],a=state.items[o.item],b=state.items[o.trade]
if(!['Accepted','Countered'].includes(o.status))return
if(a.owner!==o.seller||b&&(b.owner||b.policy===4))o.status='Expired'
else{
if(b){b.owner=o.seller;b.wear=false;b.policy=3}
a.owner=0;a.wear=false;a.policy=3;o.status='Completed'
state.saved=state.saved.filter(n=>n!==a.id)
for(let other of state.offers)if(['Accepted','Countered'].includes(other.status)&&(other.item===a.id||b&&other.trade===b.id))other.status='Expired'
notice='Added to your wardrobe. Choose Wear this piece to put it on.';updateCases()}
saveState();offers()}
function credits(){show('About the demo','<p>Walk with WASD or arrows. Drag to look. V toggles third person. Hold Shift to run. Select a person or display, or press E for the nearby action. Open Directory to travel.</p><p>'+loadState+'</p><h3>3D assets</h3><p class="sub">Characters from Avatar Studio and Microsoft Rocketbox (MIT). Textures and lighting from Poly Haven (CC0). <a href="'+asset('CREDITS.txt')+'" target="_blank" rel="noopener">Full credits</a>. Product models from Khronos glTF Sample Assets. Scaled and placed in the scene. Logos belong to their owners. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a></p>'+creditInfo.map(([k,c])=>'<p class="sub"><a href="'+sourceBase+k+'" target="_blank" rel="noopener">'+k+'</a><br>'+c+'</p>').join('')+'<p>Profiles, activity and transactions are simulated. No items are shipped or purchased.</p>')}
page.onclick=e=>{
let op=e.target.closest('button')?.dataset.op;if(!op)return
let [cmd,num]=op.split(':'),id=+num,a=state.items[id]
switch(cmd){
case 'upload':return uploadPanel()
case 'confirm':return show('Remove photo?','<p>This removes the photo from your browser and keeps the piece as a 3D sample. You cannot undo this.</p>'+pair(button('Cancel','item:'+id),button('Remove photo','erase:'+id)),'item:'+id)
case 'erase':if(a.owner===0){delete a.photo;saveState();updateCases();return detail(id)}return
case 'dash':return dashboard()
case 'quit':return sheet.close()
case 'owners':return owners()
case 'item':return detail(id)
case 'go':return visit(id)
case 'follow':toggle(state.following,id);return browse(id)
case 'look':return browse(id,true)
case 'browse':return browse(id)
case 'offers':return offers()
case 'saved':return show('Saved pieces',state.saved.map(i=>itemRow(state.items[i])).join('')||'<p>Save pieces from another person’s store to see them here.</p>')
case 'save':toggle(state.saved,id);return detail(id)
case 'wear':{if(a.owner)return;let enable=!a.wear;for(let b of owned(0))if(b.type===a.type)b.wear=false;a.wear=enable;network.wear(a);updateCases();saveState();notice='Outfit updated. Private pieces are only visible in the apartment.';return dashboard()}
case 'listing':{let price=+$('#price').value;if(!Number.isInteger(price)||price<=0||price>9999999){notice='Enter a valid price in whole dollars.';return detail(id)}
a.price=price;a.policy=+$('#policy').value;updateCases();saveState();notice='Listing updated.';return dashboard()}
case 'bid':case 'trade':return deal(a,cmd==='trade')
case 'finish':return complete(id)
case 'cancel':state.offers[id].status='Declined';saveState();return offers()
case 'theme':state.theme=id;saveState();updateCases();return dashboard()
case 'credits':return credits()
}}
$('#phone').onclick=dashboard
sheet.onclose=()=>{keys={};viewing=null}
const pins=Array.from({length:3},()=>{let node=document.createElement('button');$('#hotspots').append(node);return node})
let targets=[]
canvas.onpointerup=e=>{
if(!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>6)return
let t=targets.find(a=>Math.abs(e.clientX-a.x)<a.w&&Math.abs(e.clientY-a.y)<a.h)
if(t)t.open()}
function socialFrame(t,dt){
if(viewing&&sheet.open&&preview){if(!preview.userData.fixed)preview.rotation.y=-.26+.47*sin(t*.68);studioRenderer.render(studio,eye)}
let p=cam.position,room=shopAt(p.x,p.y,p.z)?.profile,home=p.y>18
if(room||home){
 requestModel('MaterialsVariantsShoe');requestModel('SunglassesKhronos')
 if(tier===2)requestModel('ChronographWatch')
 if(tier>0)requestModel('SheenChair')
 if(home)requestModel('GlamVelvetSofa')
}
if(room)accentLight.position.set(room.side*14.42,3.29,room.z)
else if(home)accentLight.position.set(1,22,20)
else accentLight.position.set(p.x,p.y+1.86,p.z)
accentLight.intensity=home?34:room?27:4
for(let d of displayObjects){d.anchor.visible=home?d.room===penthouse:d.room!==penthouse&&Math.abs(p.z-profiles[d.owner].z)<12&&Math.abs(p.x-profiles[d.owner].side*13)<14
if(d.simple&&d.anchor.visible){d.fine.visible=(d.slot!==2||tier===2)&&(home||room?.id===d.owner);d.simple.visible=!d.fine.visible}}
for(let stage of stages)if(stage.model)stage.model.visible=stage.owner==null?home:tier>0&&room?.id===stage.owner
for(let stage of stages)if(stage.model)stage.fallback.visible=!stage.model.visible
targets=[]
function target(obj,h,label,open,person){
let v=obj.getWorldPosition(new V);v.y+=h
let dist=v.distanceTo(view.position);if(dist>6.5||dist<.5)return
v.project(view);if(v.z>1||v.z< -1||Math.abs(v.x)>.98||Math.abs(v.y)>.96)return
let x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
targets.push({x,y,dist,w:Math.max(19,innerHeight*.24/dist),h:Math.max(22,innerHeight*(person?.65:.29)/dist),top:y-innerHeight*(person?.79:.45)/dist,label,open,person})}
if(!dialog.open&&!sheet.open&&!media.open&&!ride&&!lift){
for(let a of people)if(a.shown&&Math.abs(a.body.position.y+1.7-p.y)<1.3)
target(a.body,1.04,a.avatar.name+(a.dance?' · Dancing':''),()=>$('#presence').click(),true)
for(let d of displayObjects)if(d.item&&(home?d.room===penthouse:room?.id===d.owner&&d.room!==penthouse))target(d.anchor,.27,d.item.name,()=>detail(d.item.id),false)}
targets.sort((a,b)=>a.dist-b.dist)
let visible=[]
for(let a of [...targets].sort((a,b)=>Number(b.person)-Number(a.person)||a.dist-b.dist)){
if(a.top<90||a.top>innerHeight-143||a.x<77||a.x>innerWidth-77||visible.some(b=>Math.abs(a.x-b.x)<159&&Math.abs(a.top-b.top)<47))continue
visible.push(a);if(visible.length===(innerWidth<620?1:room?3:1))break}
pins.forEach((node,i)=>{let a=visible[i];node.style.display=a?'flex':'none';if(!a)return
node.style.left=a.x+'px';node.style.top=a.top+'px';if(node.textContent!==a.label)node.textContent=a.label;node.onclick=a.open})
}
updateCases()

const meter=document.createElement('output')
meter.style='position:fixed;top:212px;left:20px;background:black;color:white;z-index:100'
if(new URLSearchParams(location.search).has('stats'))document.body.append(meter)
addEventListener('keydown',e=>{if(e.code==='KeyF'&&!network.open&&!dialog.open&&!sheet.open&&!media.open&&!e.repeat){if(meter.isConnected)meter.remove();else document.body.append(meter)}})
r.info.autoReset=false
const reflective=[]
scene.traverse(o=>{if(o===floor||o===paving||o.material===water.material)reflective.push(o)})
let velocityX=0,velocityZ=0
let last=0,lastMirror=-1,mirrorPos=new V(),mirrorRot=new T.Quaternion()
function frame(ms){
if(document.hidden){last=ms*.001;sampleStart=frames=0;requestAnimationFrame(frame);return}
if(!sampleStart){sampleStart=ms;frames=0}
if(ms-sampleStart>1000){
 let rate=Math.round(frames*1000/(ms-sampleStart))
 if(meter.isConnected)meter.textContent=rate+' FPS / '+r.info.render.calls+' calls / '+r.info.render.triangles+' triangles / tier '+tier
 if(ms>2500&&!modeIndex&&!sheet.open&&!media.open&&!dialog.open){
 low=rate<45?low+1:0;stable=rate>=57?stable+1:0
 if(low>=2&&scale>.67){scale=Math.max(.66,scale-.17);resize();low=stable=0}
 if(stable>=12&&scale<1){scale=Math.min(1,scale+.085);resize();stable=0}
 }
 sampleStart=ms;frames=0
}
frames++;r.info.reset()

let t=ms*.001,dt=Math.max(0,Math.min(.055,t-last));last=t
network.tick(t,dt)
if(network.open||sheet.open||dialog.open||media.open){
 velocityX=velocityZ=0
 if(media.open)play(dt)
 if(sheet.open&&viewing&&preview) socialFrame(t,dt)
 frames=sampleStart=0;requestAnimationFrame(frame);return
}
let f=+!!(keys.KeyW||keys.ArrowUp)-!!(keys.KeyS||keys.ArrowDown),s=+!!(keys.KeyD||keys.ArrowRight)-!!(keys.KeyA||keys.ArrowLeft),v=(keys.ShiftLeft||keys.ShiftRight?4.1:2.03)/Math.max(1,Math.hypot(f,s))
if(!lastPlayer||ride||lift)velocityX=velocityZ=0
if((f||s)&&dance){dance=0;if(playing)music(false)}
const blend=1-Math.exp(-dt*(s||f?15:23))
velocityX+=((s*cos(yaw)-f*sin(yaw))*v-velocityX)*blend
velocityZ+=((-f*cos(yaw)-s*sin(yaw))*v-velocityZ)*blend
move(velocityX*dt,velocityZ*dt)
animateNew(t,dt);updateZones(t,dt);cam.rotation.set(pitch,yaw,0,'YXZ');art.rotation.y=t*.27;if(jets.visible)spray(t)
setEnvironment();followPlayer(t,dt);adjustDetail();socialFrame(t,dt);r.getDrawingBufferSize(res);refCam.copy(view);refCam.position.y*=-1;refCam.rotation.set(-view.rotation.x,yaw,0,'YXZ')
rippleTime.value=t;if(streams.visible)fountains(t)
let shifted=view.position.distanceToSquared(mirrorPos)>.002||view.quaternion.angleTo(mirrorRot)>.002
reflectionOn.value=tier===2&&cam.position.y<5.1&&cam.position.z> -48&&cam.position.z<80&&Math.abs(cam.position.x)<21?1:0
if(reflectionOn.value&&((shifted&&(tier===2||t-lastMirror>.032||mirrorPos.distanceToSquared(view.position)>1))||t-lastMirror>.22||lastMirror<0)){
mirrorPos.copy(view.position);mirrorRot.copy(view.quaternion);lastMirror=t
const plane=new T.Plane(new V(0,1,0),-.025)
refCam.updateMatrixWorld();plane.applyMatrix4(refCam.matrixWorldInverse)
const clip=new T.Vector4(...plane.normal,plane.constant),m=refCam.projectionMatrix.elements
const q=new T.Vector4((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
clip.multiplyScalar(2/clip.dot(q));m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
const hide=reflective.filter(o=>o.visible);for(let o of hide)o.visible=false
r.setRenderTarget(mirror);r.render(scene,refCam);r.setRenderTarget(null);for(let o of hide)o.visible=true}
r.render(scene,view);requestAnimationFrame(frame)}
frame(0)
lightSetup().catch(()=>{loadState='Some models could not load'})
}

main()
