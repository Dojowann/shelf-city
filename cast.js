import * as T from './three.module.min.js'
import {clone} from './SkeletonUtils.js'

const looks = ['ryan_smart','mia_smart','marcus_formal','priya_casual']
const outfitNames = /^(Outfit_|Skin_|Top_|Trousers|Shoes)/
export function createCast(scene,loader,asset,worn,tone){
  const library=new Map(),actors=new Map()
  let player=null, revision=0
  function dress(actor,style,local=false,home=false){
    let fit=['original','formal','shirt','tee'][style.fit]
    if(fit==='formal'&&!actor.formal)fit='shirt'
    const show=new Set(['Skin_'+fit,...(['shirt','tee'].includes(fit)?['Top_'+fit,'Trousers','Shoes']:['Outfit_'+fit])])
    const tint=new T.Color([0xffffff,0x8395fc,0x435261,0xd49382,0x71af94,0xecc181][style.color])
    for(const m of actor.meshes){
      if(outfitNames.test(m.name))m.visible=show.has(m.name)
      const c=m.material.color.copy(m.userData.neutral)
      if(/^(Outfit_|Top_)/.test(m.name))c.multiply(tint)
      if(m.name==='Trousers')c.set(0x272937)
      if(local&&m.name==='Shoes'&&worn(0,1)&&(home||worn(0,1).policy!==4))c.set(tone(worn(0,1)))
    }
    actor.obj.scale.setScalar(actor.baseScale*[.95,1,1.055][style.height])
    actor.shades.visible=!!style.glasses;actor.watch.visible=!!style.watch
    actor.key=JSON.stringify(style)+revision+home
  }
  function accessories(obj,part,mode){
    const bone=obj.getObjectByName(part),g=new T.Group()
    if(!bone)return g
    obj.updateMatrixWorld(true)
    const color=new T.MeshStandardMaterial({color:0x151c26,metalness:.33,roughness:.18})
    const brass=new T.MeshStandardMaterial({color:0xcbac68,metalness:.63,roughness:.22})
    const make=(shape,mat,x,y,z)=>{let m=new T.Mesh(shape,mat);m.position.set(x,y,z);g.add(m);return m}
    if(mode==='face'){
      for(let s of [-1,1]){
        make(new T.SphereGeometry(1,14,10),color,.034*s,0,0).scale.set(.032,.021,.006)
        make(new T.BoxGeometry(.003,.004,.109),brass,.067*s,.004,-.05)
      }
      make(new T.BoxGeometry(.018,.004,.004),brass,0,.003,0)
      let eyes=['Left','Right'].map(e=>obj.getObjectByName('mixamorig'+e+'Eye'))
      if(eyes.every(Boolean)){
        const center=eyes[0].getWorldPosition(new T.Vector3()).lerp(eyes[1].getWorldPosition(new T.Vector3()),.5)
        g.position.copy(center);g.position.z+=.031
      }else return new T.Group()
    }else{
      make(new T.CylinderGeometry(.038,.038,.022,12),brass,0,0,0)
      make(new T.CylinderGeometry(.021,.021,.009,16),color,-.036,0,0).rotation.z=Math.PI/2
      g.position.copy(bone.getWorldPosition(new T.Vector3()))
      const elbow=obj.getObjectByName('mixamorigLeftForeArm')
      if(elbow){const axis=elbow.getWorldPosition(new T.Vector3()).sub(g.position).normalize()
        g.position.addScaledVector(axis,.046);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)}
    }
    obj.add(g);bone.attach(g);return g
  }
  // Screen-space coverage fades out small distant silhouettes without a second mesh.
  function fadeDistance(shader){
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    float distanceMask=smoothstep(32.,41.,length(vViewPosition));
    if(distanceMask>0. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))<distanceMask)discard;`)
  }
  function spawn(which,owner){
    const source=library.get(which);if(!source)return null
    let obj=clone(source.scene),meshes=[],mixer=new T.AnimationMixer(obj)
    let actions={}
    for(let clip of source.animations)actions[clip.name]=mixer.clipAction(clip)
    obj.traverse(m=>{
      if(!m.isMesh)return
      m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true
      m.material=m.material.clone();m.userData.neutral=m.material.color.clone()
      if(m.name.startsWith('Hair')){m.material.alphaTest=.39;m.material.transparent=false;m.material.depthWrite=true}
      meshes.push(m)
    })
    const shades=accessories(obj,'mixamorigHead','face'),watch=accessories(obj,'mixamorigLeftHand','watch')
    obj.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.onBeforeCompile=fadeDistance})
    const actor={obj,meshes,mixer,actions,watch,shades,formal:!!obj.getObjectByName('Outfit_formal'),owner}
    actor.baseScale=obj.scale.x;actor.bones={};obj.traverse(o=>{if(o.isBone)actor.bones[o.name.replace("mixamorig","")]=o});return actor
  }
  function run(actor,mode,speed,dt,time){
    const next=actor.actions[mode]||actor.actions.Idle
    if(actor.active!==next){
      actor.active?.fadeOut(.23);next.reset().fadeIn(actor.active?.23:0).play();if(!actor.active)next.time=(actor.offset||0)*next.getClip().duration
      actor.active=next
    }
    next.timeScale=mode==='Walk'?Math.max(.35,Math.min(2.35,speed/1.38)):mode==='Cheer'?.89+.22*actor.offset:1
    actor.mixer.update(dt)
    let phase=(time+actor.owner*.63)%4.61
    for(const m of actor.meshes)if(m.name==='Body'&&m.morphTargetDictionary){
      for(const key of ['eyeBlinkLeft','eyeBlinkRight']){
        let i=m.morphTargetDictionary[key]
        if(i!==undefined)m.morphTargetInfluences[i]=Math.max(0,1-Math.abs(phase-.09)/.09)
      }
    }
  }
  // Layer a beat-driven step, weight transfer and arm sequence on top of the idle pose.
  function pose(a,move,speed,t,dt){
    if(a.rest)for(const [o,q] of a.rest)o.quaternion.copy(q)
    a.rest=null
    run(a,!move&&speed>.18?'Walk':'Idle',speed,dt,t)
    a.obj.rotation.z=0
    if(!move)return
    // Aim limbs relative to the performer's torso, independent of the rig's bone rolls.
    function point(name,child,x,y,z){
      const bone=a.bones[name],tip=a.bones[child]
      if(!bone||!tip)return
      a.rest.push([bone,bone.quaternion.clone()])
      const target=new T.Vector3(x,y,z).normalize().applyQuaternion(a.obj.quaternion)
      target.applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert())
      const current=tip.position.clone().normalize().applyQuaternion(bone.quaternion)
      bone.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(current,target))
    }
    const beat=t*Math.PI*2,side=Math.sin(beat),bounce=.5-.5*Math.cos(2*beat),hop=move===2,reach=move===3
    a.rest=[]
    function bend(name,x,y,z){
      let b=a.bones[name];if(!b)return
      a.rest.push([b,b.quaternion.clone()])
      b.rotateX(x);b.rotateY(y);b.rotateZ(z)
    }
    a.obj.position.y-=.035*bounce
    a.obj.translateX((hop?.14:.075)*side)
    bend('Hips',.045*bounce,.17*side,-.09*side)
    bend('Spine',.09*bounce,-.29*side,.14*side)
    bend('Head',.09*Math.sin(2*beat),.12*side,0)
    for(const sign of [-1,1]){
      const leg=sign===1?'Left':'Right',weight=Math.max(0,sign*side)
      let lift=weight*(hop?.58:.2)
      bend(leg+'UpLeg',-.19*bounce-lift,0,.13*weight*sign)
      bend(leg+'Leg',.38*bounce+lift,0,0)
      bend(leg+'Foot',-.19*bounce,0,0)
      const raise=reach?.6+.4*sign*side:hop?.15+.1*bounce:.1+.25*weight
      point(leg+'Arm',leg+'ForeArm',sign*(.46+.18*bounce),-1+1.8*raise,.22+.24*weight)
      point(leg+'ForeArm',leg+'Hand',sign*(.16-.48*weight),-.14+1.24*raise+.24*Math.cos(beat)*sign,.72-.49*raise)
    }
  }
  function drop(actor){
    if(!actor)return
    actor.obj.removeFromParent();actor.mixer.stopAllAction()
    actor.obj.traverse(m=>{if(m.isMesh){m.material.dispose();if(!actor.meshes.includes(m))m.geometry.dispose();m.skeleton?.dispose()}})
  }
  function ensure(actor,style,root,local=false,home=false){
    if(!library.has(looks[style.face])){load(looks[style.face]);return actor}
    if(actor?.face!==style.face){
      drop(actor);actor=spawn(looks[style.face],0);actor.face=style.face;root.add(actor.obj)
    }
    if(actor.key!==JSON.stringify(style)+revision+home)dress(actor,style,local,home)
    return actor
  }
  const pending=new Set()
  async function load(name){
    if(!name||library.has(name)||pending.has(name))return
    pending.add(name)
    try{library.set(name,await loader.loadAsync(asset(name+'.glb')))}
    catch(err){console.warn('Preset unavailable',name,err);setTimeout(()=>pending.delete(name),5000)}
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.4)
  function update(people,p,showPlayer,heading,speed,floor,t,dt,view,tier,style,dance){
    player=ensure(player,style,scene,true,p.y>18)
    if(player){
      player.obj.visible=showPlayer
      player.obj.position.set(p.x,floor,p.z);player.obj.rotation.y=heading
      if(showPlayer)pose(player,dance,speed,t,dt)
    }
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
    for(const [id,actor] of actors)if(!people.some(a=>a.id===id)){drop(actor);actors.delete(id)}
    for(const a of people){
      const pos=a.body.position,dist=pos.distanceToSquared(view.position)
      bounds.center.copy(pos);bounds.center.y+=.96
      let actor=actors.get(a.id)
      if(dist<42*42)load(looks[a.avatar.face])
      a.shown=p.y<18&&dist<42*42&&frustum.intersectsSphere(bounds)&&library.has(looks[a.avatar.face])
      a.foot.visible=a.shown&&dist<1225
      if(!a.shown){if(actor)actor.obj.visible=false;continue}
      actor=ensure(actor,a.avatar,scene);actors.set(a.id,actor)
      actor.obj.visible=true;actor.obj.position.copy(pos);actor.obj.rotation.y=a.body.rotation.y
      pose(actor,a.dance,a.pace,t,dt)
    }
  }
  let mannequin
  function preview(root,style,angle,t,dt,move){
    mannequin=ensure(mannequin,style,root)
    if(!mannequin)return false
    mannequin.obj.position.set(0,0,0);mannequin.obj.rotation.y=angle
    pose(mannequin,move,0,t,dt)
    return mannequin.face===style.face
  }
  return {get ready(){return !!player},get count(){return library.size},update,preview,refresh(){revision++}}
}
