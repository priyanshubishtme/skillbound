import * as T from "three";

export function createRoom(canvas:HTMLCanvasElement,prints:SVGSVGElement[],fallback:()=>void){
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true});
  if(!gl)throw Error("WebGL unavailable");
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,2,.1,40);
  scene.background=new T.Color(0xffedce);
  const ring=new T.Group();
  scene.add(ring,new T.HemisphereLight(0xfff8ed,0xffeed7,2.05));
  const sun=new T.DirectionalLight(0xfff6eb,1.65);
  sun.position.set(3,5,4);
  scene.add(sun);
  const tiles:T.Mesh[]=[];
  const textures:T.Texture[]=[];
  const radius=Math.max(6,prints.length*.46);
  const step=Math.PI*2/prints.length;
  let target=0,current=0,frame=0,dead=false,zoom=false;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function draw(){
    frame=0;
    if(dead||!canvas.clientWidth)return;
    const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));
    const z=(zoom?.7:2.6)-(radius-6);
    current+=delta*(reduced.matches?1:.16);
    camera.position.z+=(z-camera.position.z)*(reduced.matches?1:.16);
    ring.rotation.y=current;
    renderer.render(scene,camera);
    if(!reduced.matches&&(Math.abs(delta)>.0001||Math.abs(z-camera.position.z)>.001))schedule()
  }
  function schedule(){if(!frame&&!dead)frame=requestAnimationFrame(draw)}
  function block(group:T.Group,w:number,h:number,d:number,color:number,x:number,y:number,z:number){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    mesh.position.set(x,y,z);group.add(mesh);return mesh
  }
  const floor=new T.Mesh(new T.CircleGeometry(9,96),new T.MeshStandardMaterial({color:0xeacda4}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-2;ring.add(floor);
  for(const r of [4,4.08,5.65]){
    const trim=new T.Mesh(new T.RingGeometry(r,r+.025,128),new T.MeshBasicMaterial({color:0xba8246}));
    trim.rotation.x=-Math.PI/2;trim.position.y=-1.99;ring.add(trim)
  }
  prints.forEach((svg,i)=>{
    const bay=new T.Group();
    bay.rotation.y=-i*step;
    bay.position.set(Math.sin(i*step)*radius,0,-Math.cos(i*step)*radius);
    ring.add(bay);
    const width=(radius*2+.6)*Math.tan(step/2);
    block(bay,width+.04,6,.18,0xfff4dc,0,.98,-.35);
    block(bay,width,.16,.25,0xc89c68,0,-1.91,-.24);
    block(bay,width,.17,.3,0xf5d6aa,0,2.16,-.21);
    block(bay,.14,4.2,.22,0xf5dfc0,width/2,0,-.16);
    block(bay,2.2,2.8,.2,0x845129,0,.18,-.12);
    block(bay,2.14,2.74,.07,0xd89b44,0,.18,0);
    block(bay,2.08,2.68,.05,0xfff8ef,0,.18,.04);
    const clone=svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width","600");clone.setAttribute("height","780");
    const src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(clone));
    const texture=new T.TextureLoader().load(src,schedule,undefined,fallback);
    texture.colorSpace=T.SRGBColorSpace;
    textures.push(texture);
    const art=new T.Mesh(new T.PlaneGeometry(1.94,2.52),new T.MeshBasicMaterial({map:texture}));
    art.position.set(0,.18,.07);bay.add(art);tiles.push(art);
    const lamp=new T.PointLight(0xffe7b6,2,4);
    lamp.position.set(0,1.88,1.3);bay.add(lamp)
  });
  const observer=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);schedule()
  });
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost",fallback);
  return {
    update(index:number,drag:number,focus:boolean){
      zoom=focus;
      target=(index-drag/Math.min(220,canvas.clientWidth*.46||220))*step;
      if(drag)current=target;
      schedule()
    },
    pick(x:number,y:number){
      const box=canvas.getBoundingClientRect();
      const ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height),camera);
      return tiles.indexOf(ray.intersectObjects(tiles,false)[0]?.object as T.Mesh)
    },
    dispose(){
      dead=true;cancelAnimationFrame(frame);observer.disconnect();
      canvas.removeEventListener("webglcontextlost",fallback);
      scene.traverse(item=>{if(item instanceof T.Mesh){item.geometry.dispose();item.material.dispose()}});
      textures.forEach(t=>t.dispose());renderer.dispose()
    }
  }
}
