// The character and its WebGL dependencies load only after an explicit 3D choice.
// Classic scripts also work when the static quiz is opened via file://.
"use strict";
(() => {
  const root = new URL("assets/sophia/", document.currentScript.src);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const scripts = new Map();
  function load(name) {
    if (!scripts.has(name)) scripts.set(name, new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL(name + ".js?v=tailored112", root);
      script.onload = () => { script.remove(); resolve(); };
      script.onerror = () => { scripts.delete(name); script.remove(); reject(new Error("Sophia: " + name)); };
      document.head.append(script);
    }));
    return scripts.get(name);
  }
  let model;
  async function loadModel() {
    window.SophiaParts ||= [];
    await Promise.all(["model-0", "model-1", "anchors", "graphics", "cloth"].map(load));
    const chunks = window.SophiaParts.map(part => {
      const bin = atob(part), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    });
    const stream = new Blob(chunks).stream().pipeThrough(new DecompressionStream("gzip"));
    const bytes = await new Response(stream).arrayBuffer();
    delete window.SophiaParts;
    return bytes;
  }

  const curve = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };
  const moods = {
    idle: {}, happy: { happy: .82 }, wrong: { sad: .64 }, think: { relaxed: .4 },
    rare: { surprised: .86 }, celebrate: { happy: 1 }
  };
  const phones = { a:"aa", i:"ih", u:"ou", e:"ee", o:"oh" };
  const clamp = x => Math.min(1, Math.max(-1, x));

  function create(canvas, options) {
    const st = { mode: "3d", framing: options.framing, expression:"idle", gaze:[0,0],
      mouth:"closed", tilt:0, nod:0, rate:1, depth:1 };
    let renderer, camera, vrm, scene, THREE, cloth, target, frameId, last = 0, dead = false;
    let gx=0, gy=0, tilt=0, nod=0, phase=0, sigh=0, hop=0, speed=0, blink=2.6;
    const bone = name => vrm.humanoid.getNormalizedBoneNode(name);
    function resize() {
      if (!renderer || !camera || dead) return;
      const w = canvas.clientWidth || 76, h = canvas.clientHeight || 76;
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      const [y,z]=st.framing==="mini" ? [1.448,1.04] : [1.249,2.10];
      camera.position.set(0,y+.045,z); camera.lookAt(0,y,0); camera.updateProjectionMatrix();
      last=0;
    }
    function dispose() {
      if (vrm) {
        THREE.VRMUtils.deepDispose(vrm.scene);
        vrm=null;
      }
      if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer=null; }
      scene=cloth=target=null;
    }
    function destroy() {
      dead=true; cancelAnimationFrame(frameId);
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("webglcontextlost", lost);
      dispose();
    }
    function lost() { if (!dead) options.onError(new Error("WebGL context lost")); }
    function visibility() {
      cancelAnimationFrame(frameId); last=0;
      if (!document.hidden && !dead) frameId=requestAnimationFrame(frame);
    }
    function expressions(dt) {
      const em=vrm.expressionManager, mood=moods[st.expression] || moods.idle;
      const tween=(key,weight,rate)=>em.setValue(key,weight+((em.getValue(key)||0)-weight)*Math.exp(-dt*rate));
      blink-=dt;
      if (blink < -.24) blink=2.2+Math.random()*2.8;
      const shut=blink<0 ? curve(-blink/.08)*(1-curve((-blink-.1)/.14)) : 0;
      const phone=phones[st.mouth];
      for (const v of Object.values(phones)) tween(v,phone === v ? .37 : 0,23);
      const open=Object.values(phones).reduce((sum,v)=>sum+em.getValue(v),0);
      em.setValue("blink",shut*(1-(mood.happy||0)));
      for (const k of ["happy","relaxed","surprised","sad","angry"]) {
        const w=mood[k]||0;
        tween(k+"Brow",w,9);
        tween(k+"Eyes",w*(1-shut*.25),8);
        const lip=k==="happy" && /^(smile|open-smile)$/.test(st.mouth) ? Math.max(w,.26) :
          k==="sad" && st.mouth==="frown" ? .65 : w;
        tween(k+"Lips",lip*Math.max(0,1-open*1.36),12);
      }
    }
    function draw(dt) {
      const still=reduced.matches, approach=1-Math.exp(-dt*10);
      gx+=(st.gaze[0]-gx)*approach; gy+=(st.gaze[1]-gy)*approach;
      tilt+=(st.tilt-tilt)*approach; nod+=(st.nod-nod)*approach;
      phase+=dt*1.5*st.rate; sigh=Math.max(0,sigh-dt);
      if (hop>0 || speed>0) {
        speed-=dt*1.6; hop=Math.max(0,hop+speed*dt);
      }
      vrm.scene.position.y=still?0:hop;
      target.position.set(gx*1.14,1.44-gy*.62,2);
      bone("head").rotation.set(still?0:gy*.12+nod*.012,still?0:gx*.27,still?0:tilt*.018);
      bone("chest").rotation.x=still?0:.012*Math.sin(phase)*st.depth+.055*Math.sin(sigh*Math.PI/1.6);
      bone("chest").rotation.y=still?0:gx*.068;
      expressions(dt); vrm.update(dt);
      if (st.framing!=="mini") cloth.update(dt);
      renderer.render(scene,camera);
    }
    function frame(now) {
      if (dead || document.hidden) return;
      const min=st.framing==="mini"?65:40;
      if (!last || now-last>=min) {
        try { draw(last ? Math.min(.065,(now-last)/1000) : 1/30); }
        catch (error) { options.onError(error); return; }
        last=now;
      }
      frameId=requestAnimationFrame(frame);
    }
    async function start() {
      if (!window.DecompressionStream || !window.WebGL2RenderingContext || !canvas.getContext("webgl2",{alpha:true,antialias:true}))
        throw new Error("Sophia requires WebGL 2 and gzip");
      model ||= loadModel().catch(e=>{model=null;throw e;});
      const bytes=await model;
      if (dead) return;
      THREE=window.SophiaGraphics;
      const loader=new THREE.GLTFLoader();
      loader.register(parser=>new THREE.VRMLoaderPlugin(parser));
      const gltf=await loader.parseAsync(bytes,"");
      vrm=gltf.userData.vrm;
      if (dead) { dispose(); return; }
      // Keep vertex ordering for the jacket and hardware bindings.
      THREE.VRMUtils.combineSkeletons(vrm.scene);
      vrm.scene.traverse(o=>{o.frustumCulled=false;});
      renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
      scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(24,.75,.1,20);
      scene.add(vrm.scene,new THREE.HemisphereLight(0xfffbff,0xe4dcf2,1));
      for(const [color,power,x,y,z] of [[0xfff3e8,1.89,-.7,1.32,2.1],[0xd4e4ff,1.03,1.2,1.3,-1.6],[0xffe2d9,.32,1,-.2,.6]]){
        const light=new THREE.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
      }
      target=new THREE.Object3D();scene.add(target);vrm.lookAt.target=target;
      bone("leftUpperArm").rotation.z=-1.075; bone("rightUpperArm").rotation.z=1.075;
      bone("leftLowerArm").rotation.z=-.12; bone("rightLowerArm").rotation.z=.12;
      cloth=window.SophiaCloth(THREE,vrm,curve,window.SophiaAnchors);
      resize();draw(1/30);
      canvas.addEventListener("webglcontextlost",lost);
      document.addEventListener("visibilitychange",visibility);
      visibility();
    }
    return {
      ready:start(),destroy,resize,
      setFraming(value){st.framing=value;resize();},
      setExpression(name){st.expression=name;},
      setMouth(value){st.mouth=value;},
      setGaze(x,y){st.gaze=[clamp(x),clamp(y)];},
      tilt(v){st.tilt=v;},nod(v){st.nod=v;},
      setBreath({rate,depth}){st.rate=rate;st.depth=depth;},
      hop(v){speed=Math.min(.32,Math.abs(v)*.00068);},
      sigh(){sigh=1.6;},
      setOutfit:async id=>id==="default",
      state:()=>({...st})
    };
  }
  window.SophiaRig={create};
})();
