import * as T from './three.module.min.js'
const $=id=>document.getElementById(id)
const films=[
 ['The General','1926 · Silent comedy','DzspLWK9FEc',4700],
 ['His Girl Friday','1940 · Romantic comedy','E21hRISkLBA',5550],
 ['Night of the Living Dead','1968 · Horror','rJDPV3Ol8HI',5850],
 ['Tears of Steel','2012 · Sci-fi short','R6MlUcmOul8',760]]
const faces=['Ryan','Mia','Marcus','Priya'],colors=['#f6f3eb','#8395fc','#435261','#d49382','#71af94','#ecc181']
const initial={name:'',face:0,fit:1,color:0,height:1,watch:1,glasses:0}
const popup=$('worldPanel'),panel=$('worldContent'),join=$('identity'),live=$('presence')
async function rpc(){throw Error("Offline")}
export function world({cast,people,shade,position,clear}){
 let avatar={...initial},draft,online=false,available=false,show=null,cinema=false,angle=.16,zoom=false,move=0
 let renderer,studio,camera,selected=false,cycling=false,epoch=0,liveSince=0,lastPose
 const leave=()=>{epoch++;online=false;clearPeers();live.textContent='Solo'}
 function clearPeers(){for(const a of people)a.foot.removeFromParent();people.length=0}
 function reconcile(rows){
   for(let i=people.length-1;i>=0;i--)if(!rows.some(row=>row.id===people[i].id)){people[i].foot.removeFromParent();people.splice(i,1)}
   for(const row of rows){
     let a=people.find(v=>v.id===row.id)
     if(!a){a={id:row.id,body:new T.Object3D(),foot:shade(0,0,0,.98,.66),pace:0};a.foot.visible=false;people.push(a)}
     const v=new T.Vector3(row.x,row.y,row.z)
     if(!a.goal||a.body.position.distanceToSquared(v)>25){a.body.position.copy(v);a.body.rotation.y=row.angle}
     Object.assign(a,{avatar:row.avatar,goal:v,angle:row.angle,dance:row.dance})
   }
 }
 async function sync(){
   if(cycling||!online||document.hidden)return
   const turn=epoch
   cycling=true
   try{
     const data=await rpc({op:'sync',...position()})
     if(epoch!==turn||!online)return
     liveSince=Date.now();reconcile(data.peers)
     live.textContent=position().y>18?'Private suite':(people.length+1)+' online'
     show=data.show
     if(cinema&&$('screening'))renderShow()
   }catch{if(Date.now()-liveSince>5500)clearPeers();live.textContent='Reconnecting'}
   finally{cycling=false}
 }
 setInterval(()=>{if(!online)return;let p=position(),key=JSON.stringify(p)
 if(key!==lastPose||Date.now()-liveSince>(people.length?480:1500)){lastPose=key;sync()}},300)
 addEventListener('pagehide',()=>{if(online)leave()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
 function open(type){
  clear();cinema=type==='cinema';draft=null;popup.className=type;panel.replaceChildren()
  if(!popup.open)popup.showModal();popup.scrollTop=0
 }
 popup.onclose=()=>{draft=null;cinema=false;clear();panel.replaceChildren()}
 $('worldClose').onclick=()=>popup.close()
 function setup(){
  if(renderer)return
  renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.setSize(520,680,false)
  renderer.toneMapping=T.ACESFilmicToneMapping
  studio=new T.Scene();camera=new T.PerspectiveCamera(33,520/680,.1,20)
  const key=new T.DirectionalLight(0xfff0d5,3.6),rim=new T.DirectionalLight(0xc0ccff,4)
  key.position.set(3,4,5);rim.position.set(-3,2,-3)
  studio.add(key,rim,new T.HemisphereLight(0xfffaff,0xffd3af,1.55))
  let c=renderer.domElement
  c.onpointerdown=e=>c.setPointerCapture(e.pointerId)
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))angle+=e.movementX*.015}
 }
 function options(key,labels){
   return '<div class="choices">'+labels.map((name,i)=>'<button type="button" data-key="'+key+'" data-value="'+i+'" aria-pressed="'+(draft[key]===i)+'" '+(key==='color'?'style="--tint:'+colors[i]+'" aria-label="'+name+'"':'')+'>'+(key==='color'?'':name)+'</button>').join('')+'</div>'
 }
 function edit(){
  open('closet');setup();draft={...avatar};move=0;zoom=false;selected=false
  panel.innerHTML=`<div class="mirror"><div id="model"></div><div class="tools"><button id="turn" aria-label="Rotate">↻</button><button id="focus">Zoom</button><button id="try">Try dance</button></div></div>
  <form id="custom"><small>MY SHELF &nbsp; / &nbsp; 01</small><h2>Avatar studio</h2>
  <label>Display name<input id="nick" placeholder="Your name" maxlength="20" pattern="[a-zA-Z0-9_ &#45;]{1,20}" autocomplete="off"></label>
  <b>Preset</b>${options('face',faces)}
  <b>Wardrobe</b>${options('fit',['Signature','Tailored','Shirt','Tee'])}
  <b>Fabric tint</b>${options('color',['Natural','Indigo','Slate','Rose','Jade','Sand'])}
  <b>Height</b>${options('height',['Petite','Classic','Tall'])}
  <div class="extras"><label><input type="checkbox" id="glasses"> Shades</label><label><input type="checkbox" id="watch"> Watch</label></div>
  <p id="studioNote"></p><button id="apply" class="primary" disabled>Save &amp; join world</button>
  <button type="button" id="solo">${online?'Leave world & play solo':'Save & play solo'}</button></form>`
  popup.scrollTop=0; $('model').append(renderer.domElement);$('nick').value=draft.name
  for(let k of ['watch','glasses']){$(k).checked=!!draft[k];$(k).onchange=()=>draft[k]=+$(k).checked}
  panel.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{
   draft[b.dataset.key]=+b.dataset.value
   b.parentNode.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)))
  })
  $('turn').onclick=()=>angle+=Math.PI/2
  $('focus').onclick=()=>{zoom=!zoom;$('focus').textContent=zoom?'Full body':'Zoom'}
  $('try').onclick=()=>{move=(move+1)%4;$('try').textContent=['Try dance','Groove','Shuffle','Reach'][move]}
  $('studioNote').textContent=available?'Joining shares your name, preset and position with signed-in visitors. Your apartment stays private.':'Solo edition · Your look is saved in this browser.'
  $('solo').onclick=()=>{if(online)leave();avatar={...draft,name:$('nick').value.trim()||'Guest'};try{localStorage.setItem('shelf-look',JSON.stringify(avatar))}catch{}popup.close()}
  $('apply').style.display='none';$('solo').className='primary';$('custom').onsubmit=e=>{e.preventDefault();$('solo').click()};const unused=async e=>{
   e.preventDefault()
   if(!draft||selected)return
   if(!$('nick').value.trim()){$('studioNote').textContent='Enter a display name to join.';return}
   draft.name=$('nick').value.trim()
   const chosen={...draft};selected=true
   try{
    const saved=await rpc({op:'save',avatar:chosen})
    if(!draft)return
    avatar=saved.avatar;available=true;online=true;epoch++;live.textContent='Joining';popup.close();sync()
   }catch{if($('studioNote'))$('studioNote').textContent='Could not join. Check your connection and try again.'}
   finally{selected=false}
  }
 }
 join.onclick=edit
 live.onclick=()=>{
  if(!online)return edit()
  open('roster')
  panel.innerHTML='<small>ATRIA / PRESENCE</small><h2>In the world</h2><div id="roster"></div><button id="disconnect">Leave & play solo</button>'
  $('disconnect').onclick=()=>{leave();popup.close()}
  roster()
 }
 function roster(){
  let box=$('roster');if(!box)return
  box.replaceChildren()
  for(let name of [avatar.name+' · You',...people.map(x=>x.avatar.name+(x.dance?' · Dancing':''))]){
   let n=document.createElement('p');n.textContent=name;box.append(n)
  }
 }
 function cinemaMenu(){
  open('cinema')
  panel.innerHTML='<small>LUNA &nbsp; / &nbsp; CINEMA</small><h2>Now showing</h2><div id="screening"></div><div id="films"></div><p>Free on YouTube. Ads and playback availability vary. Select a title to watch on YouTube. Internet required.</p>'
  films.forEach(([name,genre],i)=>{
   let item=document.createElement('div');item.className='film'
   item.innerHTML='<button><strong>'+name+'</strong><span>'+genre+' · YouTube ↗</span></button><button>Screen together</button>'
   item.lastChild.style.display="none";item.firstChild.onclick=()=>window.open("https://www.youtube.com/watch?v="+films[i][2],"_blank","noopener")
   item.lastChild.onclick=async()=>{
    if(!online){$('screening').textContent='Join the world in Avatar Studio to host a screening.';return}
    try{let data=await rpc({op:'sync',...position(),movie:i});show=data.show
    if(show?.movie===i)play(i,show.elapsed)
    else if($('screening')){$('screening').textContent='A screening just started. Please wait 30 seconds.'}}
    catch{if($('screening'))$('screening').textContent='Screening unavailable. Try another title.'}
   }
   $('films').append(item)
  })
  renderShow()
 }
 function renderShow(){
  const box=$('screening')
  if(!show||show.elapsed>=films[show.movie][3]){if(box.firstElementChild)box.replaceChildren();return}
  let b=box.firstElementChild||document.createElement('button');b.className='primary'
  b.textContent='Join · '+films[show.movie][0]+' · '+Math.floor(show.elapsed/60)+' min in'
  b.onclick=()=>play(show.movie,show.elapsed);if(!b.parentNode)box.append(b)
 }
 function play(i,start){
  if(!cinema)return
  const [name,,id]=films[i]
  popup.className='projector'
  panel.innerHTML=`<small>LUNA CINEMA</small><h2>${name}</h2><iframe title="${name}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube.com/embed/${id}?playsinline=1&start=${start}"></iframe><div class="tools"><button id="browseFilms">← Films</button><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${id}&t=${start}s">Watch on YouTube ↗</a></div>`
  $('browseFilms').onclick=cinemaMenu
 }
 function tick(t,dt){
   if(draft){
     const ok=cast.preview(studio,draft,angle,t,dt,move)
     $('apply').disabled=!ok||selected;$('solo').disabled=!ok||selected
     camera.position.set(0,zoom?1.53:1.04,zoom?1.25:3.58);camera.lookAt(0,zoom?1.5:.92,0)
     renderer.render(studio,camera)
   }
   if($('roster')&&Math.floor(t*3)!==Math.floor((t-dt)*3))roster()
   for(let a of people){
    const before=a.body.position.distanceTo(a.goal)
    a.body.position.lerp(a.goal,1-Math.exp(-dt*9))
    a.pace=Math.min(4,before*6)
    const d=a.angle-a.body.rotation.y
    a.body.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*11))
    a.foot.position.copy(a.body.position);a.foot.position.y+=.02
   }
 }
 try{const saved=JSON.parse(localStorage.getItem('shelf-look'));if(saved?.face>=0&&saved.face<4)avatar=saved}catch{}
 rpc({op:'get'}).then(data=>{available=true;if(!draft&&!online&&data.avatar)avatar=data.avatar}).catch(()=>{})
 return {tick,cinemaMenu,edit,wear(item){
    if(item.policy===4)return
    if(item.type===2)avatar.watch=Number(item.wear)
    if(item.type===3)avatar.glasses=Number(item.wear)
    if(item.type===0){avatar.fit=item.wear?0:3;avatar.color=item.wear?1:0}
    if(online)rpc({op:'save',avatar}).catch(()=>{})
    else try{localStorage.setItem('shelf-look',JSON.stringify(avatar))}catch{}
 },get avatar(){return avatar},get open(){return popup.open}}
}
