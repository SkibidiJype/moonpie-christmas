import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeTree} from './trees.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';

export function createScene(canvas, calm, photos = []) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const LEAVES = small ? 280 : 400, LOOSE = small ? 70 : 120, N = LEAVES + LOOSE; // loose hearts always fall; the others swirl in and melt into the tree
  const WATER = -3.1, RIP = 18;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2b0618'); scene.fog = new THREE.Fog('#2b0618', 14, 34);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  const R = Math.random, rand = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], cols = a => a.map(c => new THREE.Color(c));

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShaderMaterial({depthWrite: false, fog: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;void main(){vec2 p=(v-vec2(.5,.47))*vec2(1.8,1.);float d=length(p);
      vec3 c=mix(vec3(.34,.025,.095),vec3(.035,.003,.016),smoothstep(0.,.42,d));gl_FragColor=vec4(c,1.);}`}));
  sky.position.set(0, 0, -20); scene.add(sky);
  const key = new THREE.DirectionalLight('#ffe3cf', 1.9); key.position.set(4, 7, 8); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff4f86', 1.3); rim.position.set(-6, 3, -4); scene.add(rim);

  // ---- heart shapes ----
  const s = new THREE.Shape(); s.moveTo(0, -1);
  s.bezierCurveTo(-.35, -.62, -1.08, -.2, -1.08, .36); s.bezierCurveTo(-1.08, .78, -.78, .98, -.52, .98); s.bezierCurveTo(-.26, .98, -.07, .8, 0, .58);
  s.bezierCurveTo(.07, .8, .26, .98, .52, .98); s.bezierCurveTo(.78, .98, 1.08, .78, 1.08, .36); s.bezierCurveTo(1.08, -.2, .35, -.62, 0, -1);
  const heart = (curve, bevel) => { // welded vertices: smooth shading and little work per frame
    let g = new THREE.ExtrudeGeometry(s, {depth: .16, bevelEnabled: true, bevelSize: .2, bevelThickness: .3, bevelOffset: -.2, bevelSegments: bevel, curveSegments: curve});
    g.center(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); return g; };
  const withUV = g => { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const geo = heart(small ? 4 : 5, 2), low = heart(3, 1), pgeo = withUV(heart(small ? 8 : 10, 4)), plow = withUV(heart(4, 1));

  // ---- the snowy tree (built in trees.js), prepared while she logs in ----
  const mirror = new THREE.Group(); mirror.scale.y = -1; mirror.position.y = 2 * WATER; scene.add(mirror);
  const onTree = (f, a, k = 1) => ({y: WATER + .8 + f * 4.9, r: (2.3 * (1 - f) ** .88 + .06) * k, ang: a});
  let tree = null;
  Promise.all(photos.filter((_, i) => i !== 7).map(async src => { const i = new Image(); i.src = src; await i.decode(); return i; })) // photo 8 (dark face mask) is too dark to read at this size
    .then(imgs => { const t = makeTree(1, {photos: imgs, small, calm}); t.group.position.y = WATER; t.group.traverse(o => { if (o.material?.map) renderer.initTexture(o.material.map); }); renderer.compile(t.group, camera, scene); t.group.visible = false; scene.add(t.group); tree = t; }).catch(e => console.warn('Tree unavailable', e));

  // ---- plain glossy hearts ----
  const reds = cols(['#e3123f', '#c80a34', '#ff3d6e', '#ff7fa3', '#ffd3dc', '#a8062b']);
  const mat = new THREE.MeshPhysicalMaterial({roughness: .34, metalness: .05, clearcoat: .7, clearcoatRoughness: .2});
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
  const H_ = []; let halfW = 12, mode = 'rain';
  for (let i = 0; i < N; i++) {
    const h = {p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: R() * 6.3, spin: rand(-1.2, 1.2), sway: R() * 6.3, fall: rand(1.3, 2.9), size: rand(.1, .27), col: pick(reds).clone(), leaf: i >= LOOSE};
    h.cs = h.size; if (h.leaf) { const f = 1 - Math.sqrt(1 - (i - LOOSE + .5) / LEAVES); Object.assign(h, onTree(f, i * 2.39996, .8), {t: f}); }
    H_.push(h); place(h, true); mesh.setColorAt(i, h.col);
  }
  function place(h, any) { h.p.set(rand(-halfW, halfW), any ? rand(WATER, 9) : rand(7.5, 10), mode === 'tree' && R() < .9 ? rand(-11, -3) : rand(-11, h.leaf ? 4 : 2)); }
  const refl = new THREE.InstancedMesh(low, mat, N); refl.instanceMatrix = mesh.instanceMatrix; refl.instanceColor = mesh.instanceColor; refl.frustumCulled = false; mirror.add(refl);

  // ---- soft halo around every falling heart (aG = glow strength, fades once a heart sits on the tree) ----
  const halo = new THREE.ShaderMaterial({uniforms: {gain: {value: 1}}, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aG;varying vec2 q;varying vec3 col;varying float k;void main(){q=position.xy;col=instanceColor;k=aG;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*step(.02,aG),1.);}',
    fragmentShader: `varying vec2 q;varying vec3 col;varying float k;uniform float gain;float d2(vec2 v){return dot(v,v);}
      float heart(vec2 p){p=(p+vec2(0.,1.))/1.8;p.x=abs(p.x);float d;if(p.y+p.x>1.)d=sqrt(d2(p-vec2(.25,.75)))-.35355;else d=sqrt(min(d2(p-vec2(0.,1.)),d2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);return d*1.8;}
      void main(){float d=heart(q),a=exp(-max(d,0.)*4.2)*.62*smoothstep(1.15,.55,d)*k*gain;if(a<.01)discard;gl_FragColor=vec4(col*1.25,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const photoHalo = halo.clone(), quad = n => { const g = new THREE.PlaneGeometry(4.6, 4.6), a = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); g.setAttribute('aG', a); return [g, a]; };
  const [qg] = quad(N), clouds = [mesh, refl];
  const glow = (src, g, m, order) => { const x = new THREE.InstancedMesh(g, m, src.count); x.instanceMatrix = src.instanceMatrix; x.instanceColor = src.instanceColor; x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
  clouds.push(glow(mesh, qg, halo, 6));

  // ---- hearts carrying her photos ----
  const PN = small ? 132 : 209, per = photos.length ? Math.ceil(PN / photos.length) : 0, PH = [], warm = ['#ff4f7e', '#ff8fb0', '#ffb36b', '#ff5f8f', '#ff7fa3'];
  const pm = photos.map((src, k) => {
    const map = new THREE.TextureLoader().load(src); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const m = new THREE.InstancedMesh(pgeo, new THREE.MeshPhysicalMaterial({map, color: '#cfcfcf', emissive: '#fff', emissiveMap: map, emissiveIntensity: .42, roughness: .5, clearcoat: .35, clearcoatRoughness: .3}), per);
    const r = new THREE.InstancedMesh(plow, m.material, per); r.instanceMatrix = m.instanceMatrix; m.frustumCulled = r.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); mirror.add(r);
    const tint = new THREE.Color(warm[k % 5]); for (let i = 0; i < per; i++) m.setColorAt(i, tint);
    glow(m, quad(per)[0], photoHalo, 6); m.instanceColor = null; // tint is for the glow only
    for (let i = 0; i < per; i++) PH.push({k, i, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: R() * 6.3, sway: R() * 6.3, fall: rand(1, 1.7), size: rand(.3, .54)});
    return m;
  });
  const lanes = PH.map((_, i) => i).sort(() => R() - .5); // shuffled lanes keep faces from piling up
  PH.forEach((h, n) => { h.lane = (lanes[n] + .5) / PH.length * 2 - 1; h.cs = h.size; placeP(h); h.p.y = WATER + ((n * .618034) % 1) * 11; });
  function placeP(h) { h.p.set(h.lane * halfW * .95 + rand(-.3, .3), rand(7.6, 9), mode === 'tree' ? rand(-9, -4) : rand(-7, 3.2)); }

  // some photo hearts fly to the tree and turn into the round framed pictures
  PH.filter((h, n) => n % 3 === 0).forEach((h, i, all) => { const f = 1 - Math.sqrt(1 - (i + .5) / all.length * .93); Object.assign(h, onTree(f, i * 2.39996 + .3, 1.02), {seat: true, t: f}); });

  // water with heart-shaped ripples
  const rip = Array.from({length: RIP}, () => new THREE.Vector4(0, 0, -99, 1)); let ri = 0, lastR = 0;
  const wm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: {value: 0}, rip: {value: rip}},
    vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 w;uniform float t;uniform vec4 rip[${RIP}];float dd(vec2 v){return dot(v,v);}
      float heart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(dd(p-vec2(.25,.75)))-.35355;return sqrt(min(dd(p-vec2(0.,1.)),dd(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
      void main(){float g=0.;for(int i=0;i<${RIP};i++){float a=(t-rip[i].z)/2.2;if(a<0.||a>1.)continue;
        float s=(.15+a*1.5)*rip[i].w;vec2 p=(w.xz-rip[i].xy)/s;p.y=-p.y+.55;float d=heart(p)*s;g+=(smoothstep(.05,0.,abs(d))+.4*smoothstep(.04,0.,abs(d+.16*s)))*(1.-a)*(1.-a);}
        float far=smoothstep(4.,-13.,w.z);vec3 c=mix(vec3(.05,.004,.022),vec3(.13,.01,.04),far);
        c+=vec3(1.,.32,.48)*g*.75;gl_FragColor=vec4(c,clamp(.7+g*.3,0.,1.)*smoothstep(-19.,-7.,w.z));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), wm); water.rotation.x = -Math.PI / 2; water.position.set(0, WATER, -4); water.renderOrder = 5; scene.add(water);
  function ripple(x, z, k) { rip[ri].set(x, z, time, k); ri = (ri + 1) % RIP; }

  // out-of-focus lights in the distance
  const B = 70, bp = new Float32Array(B * 3), bk = new Float32Array(B * 3), bs = new Float32Array(B), far = cols(['#ff2f5f', '#ffc04a', '#ffc04a', '#ffc2d0', '#ff6f98']);
  for (let i = 0; i < B; i++) { bp.set([rand(-17, 17), rand(-2.2, 9), rand(-17, -11)], i * 3); const c = pick(far); bk.set([c.r, c.g, c.b], i * 3); bs[i] = R() * 6.3; }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('c', new THREE.BufferAttribute(bk, 3)); bg.setAttribute('s', new THREE.BufferAttribute(bs, 1));
  const bm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: 1}},
    vertexShader: 'attribute vec3 c;attribute float s;uniform float t,px;varying vec4 k;void main(){k=vec4(c,.1+.12*(.5+.5*sin(t*1.1+s*5.)));vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=px*(.5+fract(s*3.7))/-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(k.rgb,k.a*smoothstep(.5,.44,d)*(.6+d));}'});
  scene.add(new THREE.Points(bg, bm));

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}));
  composer.addPass(new RenderPass(scene, camera)); 
  // One broken or far-too-bright pixel must never flood the picture with glow, so both steps clean their input first.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .32, .6, .9), out = new OutputPass(), safe = (m, cap, bits) => { const s = m.fragmentShader, f = s.replace(/texture2D\(\s*tDiffuse,\s*vUv\s*\)/, 'safePixel(texture2D(tDiffuse,vUv))'); if (f === s) console.warn('Glow guard not applied');
    m.fragmentShader = f.replace('void main()', `float safeValue(float v){return ${bits ? '(floatBitsToUint(v)&0x7f800000u)==0x7f800000u?0.:' : ''}min(max(v,0.),${cap});}vec4 safePixel(vec4 c){return vec4(safeValue(c.r),safeValue(c.g),safeValue(c.b),1.);}\nvoid main()`); m.needsUpdate = true; };
  safe(bloom.materialHighPassFilter, '2.5', true); safe(out.material, '6.'); { const m = out.material, s = m.fragmentShader, i = s.lastIndexOf('}'); m.fragmentShader = s.slice(0, i) + 'float grey=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));gl_FragColor.rgb=clamp(mix(vec3(grey),gl_FragColor.rgb,1.22),0.,1.);' + s.slice(i); } /* 1.22 = a bit more color; 1 = none added */ composer.addPass(bloom); composer.addPass(out);

  let W, Hh, off = 0, since = 0, time = 0, mx = 0, my = 0, cx = 0, cy = 0;
  function resize() {
    W = innerWidth; Hh = innerHeight; const a = W / Hh;
    camera.aspect = a; camera.userData.z = a < 1 ? Math.min(21, Math.max(17.6, 8.5 / a)) : 14; halfW = a < 1 ? 7 : 13;
    renderer.setPixelRatio(dpr); renderer.setSize(W, Hh, false); composer.setPixelRatio(dpr); composer.setSize(W, Hh);
    bm.uniforms.px.value = Hh * dpr * 1.7; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => { mx = e.clientX / W * 2 - 1; my = e.clientY / Hh * 2 - 1; });

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), tg = new THREE.Vector3();
  let last = performance.now(), slow = 0, frames = 0, rot = 0, behind = false, odd = false, seen = last;
  function fly(h, a, dt, settled) { // swirl towards a seat, then ride along with the turning tree
    tg.set(Math.sin(a) * h.r, h.y, Math.cos(a) * h.r); const dx = tg.x - h.p.x, dz = tg.z - h.p.z, d = Math.min(1, Math.hypot(dx, dz) / 5);
    h.p.lerp(tg, 1 - Math.exp(-dt * (settled ? 12 : 3.3))); h.p.x += dz * d * dt * 1.6; h.p.z -= dx * d * dt * 1.6;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = seen = now; return; }
    const gap = (now - seen) / 1000; seen = now; if (behind && (odd = !odd) && gap < .03) return;
    const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .08), sp = calm ? .35 : 1;
    if (++frames > 40 && raw < .5) { slow += gap > .03 ? 1 : -.5; slow = Math.max(0, slow); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .35); slow = 0; resize(); } }
    time += dt; since += dt; rot += dt * .15 * sp;
    const on = mode === 'tree', burst = on && since < 1.1, drag = Math.exp(-dt * 2.4);
    const count = on && since > 6 ? LOOSE : N; for (const c of clouds) c.count = count;
    for (let i = 0; i < count; i++) {
      const h = H_[i], delay = h.leaf ? .75 + h.t * 1.9 : 0; let rx, yaw, size;
      if (on && h.leaf && since > delay) {
        const a = h.ang + rot; fly(h, a, dt, false); h.cs *= Math.exp(-dt * (since > delay + 1 ? 4 : .5)); size = h.cs; yaw = a; h.yaw = 0; rx = 0;
      } else {
        if (burst) { h.p.addScaledVector(h.v, dt); h.v.multiplyScalar(drag); }
        h.p.y -= h.fall * dt * sp; h.p.x += Math.sin(time * .9 + h.sway) * dt * .22; h.yaw += h.spin * dt * sp;
        yaw = Math.sin(h.yaw) * .8; rx = Math.sin(time + h.sway) * .15; size = h.cs * 1.15;
        if (h.p.y < WATER - .1) { if (h.p.z > -7 && time - lastR > .11) { ripple(h.p.x, h.p.z, .6 + h.size * 3); lastR = time; } if (!on || !h.leaf) place(h); }
      }
      e.set(rx, yaw, 0, 'YXZ'); q.setFromEuler(e); if (size < .004) m4.makeScale(1, 1, 1).setPosition(0, -60, 0); else m4.compose(h.p, q, sc.setScalar(size)); mesh.setMatrixAt(i, m4);
    }
    for (const h of PH) {
      const wait = 1.5 + (h.t || 0) * 1.3;
      if (on && h.seat && since > wait) {
        const a = h.ang + rot, u = Math.min(1, (since - wait) / 2.6); fly(h, a, dt, u >= 1); h.cs *= Math.exp(-dt * (u > .55 ? 5 : .3));
        const f = Math.atan2(Math.sin(a), Math.cos(a)) * .74; // faces lean towards the viewer so they stay readable
        e.set(-.1, f + (calm ? 0 : (1 - u) ** 3 * Math.PI * 4), 0, 'YXZ'); q.setFromEuler(e); sc.setScalar(h.cs);
      } else {
        if (burst) { h.p.addScaledVector(h.v, dt); h.v.multiplyScalar(drag); }
        h.p.y -= h.fall * dt * sp; h.p.x += Math.sin(time * .8 + h.sway) * dt * .16;
        if (h.p.y < WATER - .5) { ripple(h.p.x, h.p.z, 1.5); placeP(h); }
        e.set(Math.sin(time * .9 + h.sway) * .12, Math.sin(time * .7 + h.yaw) * .5, Math.sin(time * .6 + h.sway) * .14, 'YXZ'); q.setFromEuler(e); sc.setScalar(h.cs);
      }
      if (h.cs < .004) m4.makeScale(1, 1, 1).setPosition(0, -60, 0); else m4.compose(h.p, q, sc); pm[h.k].setMatrixAt(h.i, m4);
    }
    for (const m of pm) m.instanceMatrix.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;
    if (tree) { tree.group.visible = on; if (on) tree.update(time, since - .9, {px: Hh * dpr * 1.7}); }
    { const k = 1 - Math.exp(-dt * 1.5); bloom.strength += ((on ? .2 : .32) - bloom.strength) * k; bloom.threshold += ((on ? 1.15 : .9) - bloom.threshold) * k; } // calmer glow around the white tree
    photoHalo.uniforms.gain.value += ((on && since > 2.5 ? .6 : 1) - photoHalo.uniforms.gain.value) * (1 - Math.exp(-dt * 2));
    cx += (mx * .7 - cx) * dt * 2; cy += (my * .35 - cy) * dt * 2;
    camera.position.set(calm ? 0 : cx, .7 - (calm ? 0 : cy), camera.userData.z); camera.lookAt(0, .35, 0);
    off += ((on ? 1 : 0) - off) * (1 - Math.exp(-dt * 1.8)); const land = W / Hh >= 1; camera.setViewOffset(W, Hh, land ? -W * .2 * off : 0, land ? 0 : -Hh * .012 * off, W, Hh);
    wm.uniforms.t.value = bm.uniforms.t.value = time;
    composer.render();
  }
  requestAnimationFrame(frame);
  return {
    get since() { return mode === 'tree' ? since : 0; }, get tree() { return tree; }, info: renderer.info,
    quiet(b) { behind = b; }, // the book or letter is in front: keep moving, but draw every second frame
    light() { // everything bursts outwards, then gathers into the tree
      mode = 'tree'; since = 0;
      for (const h of H_) { h.v.copy(h.p); h.v.z *= .5; h.v.normalize().multiplyScalar(rand(4, 11)); h.v.y += 2; }
      for (const h of PH) h.v.set(h.p.x, h.p.y, -4).normalize().multiplyScalar(rand(5, 10));
      for (let i = 0; i < 4; i++) ripple(0, i * .1, 2 + i * 1.6);
    }
  };
}
