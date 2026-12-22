// Five Christmas trees. makeTree(kind, {photos, small, calm}) -> {group, update(t, since)}; ground is y = 0, the star sits near y = 6.
import * as THREE from 'three';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), TAU = Math.PI * 2;
const pop = x => { x = clamp(x); return x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; }, bounce = x => { x = clamp(x); return x < .55 ? (x / .55) ** 2 : 1 - .16 * Math.sin((x - .55) / .45 * Math.PI) * (1 - (x - .55) / .6); };
export const NAMES = ['Real pine', 'Snowy pine', 'Tree of lights', 'Storybook tree', 'Ribbon tree'];
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
const dotTex = () => paint(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.12, '#fffc'); g.addColorStop(.3, '#fff4'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

export function makeTree(kind, {photos, small, calm}) {
  let seed = 7 + kind; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rand = (a, b) => a + R() * (b - a);
  const group = new THREE.Group(), spin = new THREE.Group(), steps = []; group.add(spin); let rot = 0;
  const TOP = 5.75, BASE = .8, RAD = 2.3, cone = y => RAD * (1 - clamp((y - BASE) / (TOP - BASE))) ** .88 + .06;

  // ---- parts the trees share ----
  function star(y, at, size = 1) {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .2 : .48; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    const g = new THREE.ExtrudeGeometry(s, {depth: .05, bevelSize: .05, bevelThickness: .12, bevelSegments: 3}); g.center();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#ffb52e', emissive: '#ff9a1a', emissiveIntensity: 1.2, roughness: .3, metalness: .2})), h = new THREE.Sprite(new THREE.SpriteMaterial({map: dotTex(), color: '#ffb84d', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); m.position.y = h.position.y = y; group.add(m, h);
    steps.push((t, s) => { const g = pop((s - at) / .7) * size; m.scale.setScalar(Math.max(g, .001)); m.rotation.y = Math.sin(t * .8) * .5 + (1 - clamp((s - at) / 1.2)) ** 3 * 9; m.material.emissiveIntensity = 1.1 + .35 * Math.sin(t * 2.2); h.scale.setScalar(Math.max(.001, g * (2.3 + .2 * Math.sin(t * 2.2)))); h.material.opacity = .3; });
  }
  function bulbs(pts, at, size = 1, col = ['#ffd58a', '#ffc46b']) { // warm fairy lights, switching on from the bottom up
    const g = new THREE.BufferGeometry(), c = col.map(c => new THREE.Color(c)); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => [p.x, p.y, p.z]), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(pts.map(() => R() * TAU), 1)); g.setAttribute('c', new THREE.Float32BufferAttribute(pts.flatMap((_, i) => c[i % c.length].toArray()), 3));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: 1}, on: {value: 0}, z: {value: size}},
      vertexShader: 'attribute float s;attribute vec3 c;uniform float t,px,on,z;varying vec4 k;void main(){k=vec4(c,clamp(on*7.-position.y,0.,1.)*(.55+.45*pow(.5+.5*sin(t*1.6+s),2.)));vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=px*.3*z/-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(k.rgb,vec3(1.,.96,.86),smoothstep(.16,.03,d))*1.6,k.a*(pow(smoothstep(.5,.0,d),2.)*.42+smoothstep(.13,.06,d)));}'});
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; spin.add(p); steps.push((t, s, e) => { m.uniforms.t.value = t; m.uniforms.px.value = e.px; m.uniforms.on.value = clamp((s - at) / 1.8, 0, 1.2); }); return m;
  }
  function balls(list, at) { // glass baubles with gold caps: [{p, r, c}]
    const g = new THREE.SphereGeometry(1, 24, 18), b = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({roughness: .14, metalness: .5, clearcoat: 1, envMapIntensity: 2.2}), list.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.26, .3, .26, 10), new THREE.MeshStandardMaterial({color: '#ffcf6b', metalness: .9, roughness: .3, envMapIntensity: 2}), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), z = new THREE.Vector3();
    b.frustumCulled = cap.frustumCulled = false; list.forEach((o, i) => b.setColorAt(i, new THREE.Color(o.c))); spin.add(b, cap); let done = false;
    steps.push((t, s) => { if (s < at) done = false; if (done) return; done = s > at + 3; list.forEach((o, i) => { const k = Math.max(.0001, pop((s - at - o.p.y * .22) / .6)) * o.r; m.compose(o.p, q, z.setScalar(k)); b.setMatrixAt(i, m); m.compose(v.copy(o.p).setY(o.p.y + k * 1.04), q, z); cap.setMatrixAt(i, m); }); b.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = true; });
  }
  const discs = photos.map(im => srgb(paint(320, 320, x => { x.filter = 'contrast(1.18) saturate(1.25)'; x.drawImage(im, 0, 0, 320, 320); x.filter = 'none'; const g = x.createRadialGradient(110, 80, 10, 160, 160, 170); g.addColorStop(0, '#ffffff2e'); g.addColorStop(.4, '#ffffff00'); g.addColorStop(.86, '#3a001600'); g.addColorStop(1, '#3a001666'); x.fillStyle = g; x.fillRect(0, 0, 320, 320); })));
  function pictures(list, at, frame = {}) { // her photos in round frames, always leaning towards the viewer: [{a, r, y, s}]
    const disc = new THREE.CircleGeometry(1, 40), ring = new THREE.TorusGeometry(1.03, frame.w || .085, 10, 44), rm = new THREE.MeshPhysicalMaterial({color: frame.c || '#ffc85c', metalness: frame.m ?? .85, roughness: .26, clearcoat: .6, envMapIntensity: 2}), mats = discs.map(map => new THREE.MeshBasicMaterial({map, color: '#b8b0b0'})), used = [];
    list.forEach((o, i) => { // choose the picture that is furthest from its own copies
      let best = 0, bd = -1; for (let k = 0; k < mats.length; k++) { let d = 9 - used.filter(u => u.k === k).length * .3; for (const u of used) if (u.k === k) d = Math.min(d, Math.hypot(Math.sin(u.a) * u.r - Math.sin(o.a) * o.r, u.y - o.y, Math.cos(u.a) * u.r - Math.cos(o.a) * o.r)); if (d > bd) { bd = d; best = k; } } used.push({...o, k: best});
      const g = new THREE.Group(), f = new THREE.Mesh(disc, mats[best]), b = new THREE.Mesh(disc, mats[best]); b.rotation.y = Math.PI; b.position.z = -.02; g.add(f, new THREE.Mesh(ring, rm), b); group.add(g);
      steps.push((t, s) => { const a = o.a + rot, k = pop((s - at - o.y * .2) / .7); g.visible = k > 0; const sway = Math.sin(t * 1.1 + i * 2) * .04; g.position.set(Math.sin(a) * o.r, o.y + (o.bob ? Math.sin(t * .9 + i) * .07 : 0), Math.cos(a) * o.r); g.rotation.set(-.06, Math.atan2(Math.sin(a), Math.cos(a)) * .72 + (1 - clamp((s - at - o.y * .2) / 1.2)) ** 3 * 7, sway); g.scale.setScalar(Math.max(.001, k * o.s)); });
    });
  }
  function gifts(at) {
    const box = (x, z, w, h, c, rc, a, n) => { const g = new THREE.Group(), b = new THREE.MeshPhysicalMaterial({color: c, roughness: .45, clearcoat: .4}), r = new THREE.MeshPhysicalMaterial({color: rc, roughness: .28, metalness: .35, clearcoat: .6}), add = (sx, sy, sz, y, m) => { const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); k.position.y = y; g.add(k); };
      add(w, h, w, h / 2, b); add(w * 1.07, h * .2, w * 1.07, h * .96, b); add(w * .16, h * 1.08, w * 1.09, h * .54, r); add(w * 1.09, h * 1.08, w * .16, h * .54, r);
      for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(w * .17, w * .05, 8, 24), r); l.scale.set(1.25, .8, 1); l.position.set(s * w * .19, h * 1.08 + w * .1, 0); l.rotation.z = s * .5; g.add(l); } const k = new THREE.Mesh(new THREE.SphereGeometry(w * .08, 12, 10), r); k.position.y = h * 1.1 + w * .05; g.add(k);
      g.position.set(x, 0, z); g.rotation.y = a; group.add(g); steps.push((t, s) => { const k = bounce((s - at - n * .16) / .8); g.visible = s > at + n * .16; g.position.y = (1 - k) * 1.6; }); };
    box(-1.35, 1.15, .68, .54, '#c4123a', '#ffcf6b', .4, 0); box(1.3, 1.25, .76, .46, '#ffe1e6', '#c4123a', -.35, 1); box(-.5, 1.75, .46, .38, '#ffcf6b', '#c4123a', -.2, 2); box(.55, 1.8, .4, .5, '#0f6b43', '#ffcf6b', .25, 3); box(2, .5, .5, .62, '#a50d33', '#ffe1e6', .2, 4);
  }
  function ground(at, c0 = '#ffe9ee', c1 = '#d98aa4') { // soft patch of snow that melts into the dark
    const m = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, map: srgb(paint(256, 256, x => { const g = x.createRadialGradient(128, 128, 8, 128, 128, 128); g.addColorStop(0, '#6b2a40'); g.addColorStop(.3, c1 + 'ee'); g.addColorStop(.5, c0 + 'cc'); g.addColorStop(.74, c1 + '55'); g.addColorStop(1, c1 + '00'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); })), color: '#8f7a84'})); m.rotation.x = -Math.PI / 2; m.position.y = .01; m.renderOrder = 6; group.add(m); steps.push((t, s) => m.scale.setScalar(Math.max(.001, smooth((s - at) / 1.2)))); }
  const trunk = (h, c, at) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, h, 16), new THREE.MeshStandardMaterial({color: c, roughness: .9})); m.position.y = h / 2; group.add(m); steps.push((t, s) => m.scale.setScalar(Math.max(.001, smooth((s - at) / .8)))); };
  const onSurface = (y, a, k = 1, dy = 0) => new THREE.Vector3(Math.sin(a) * cone(y) * k, y + dy, Math.cos(a) * cone(y) * k);
  const picSpots = (n, k, size, bob) => Array.from({length: n}, (_, i) => { const f = 1 - Math.sqrt(1 - (i + .5) / n * .93), y = mix(BASE + .28, TOP - .55, f); return {a: i * 2.39996 + .3, r: cone(y) * k, y, s: size * mix(1.08, .7, f), bob}; });

  // ---- 1 and 2: a real fir, every branch covered in needles ----
  function fir(snowy) {
    const tex = paint(512, 256, x => { const line = (x0, y0, a, l, w, s) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); x.stroke(); }; x.lineCap = 'round';
      const twig = (x0, y0, a, l, w) => { line(x0, y0, a, l, w, 'rgb(40,0,190)'); for (let d = 3; d < l + 2; d += 3.6) for (const s of [-1, 1]) { const px = x0 + Math.cos(a) * d, py = y0 + Math.sin(a) * d, tip = d / l, b = 45 + 90 * tip + R() * 110 | 0; line(px, py, a + s * rand(.5, .95), rand(13, 21) * (1 - .35 * tip), 1.5, `rgb(${b},0,0)`); } };
      const side = []; for (let d = 26; d < 440; d += 21) for (const s of [-1, 1]) side.push([d + rand(-5, 5), s, Math.min(122, (490 - d) * .4 + 14) * Math.min(1, .45 + d / 150) * rand(.85, 1.06)]);
      side.sort(() => R() - .5).forEach(([d, s, l]) => { const a = s * rand(.72, .92); twig(d, 128, a, l, 3); if (l > 60) for (const k of [.4, .68]) for (const q of [-1, 1]) twig(d + Math.cos(a) * l * k, 128 + Math.sin(a) * l * k, a + q * .62, l * .34, 2); }); twig(0, 128, 0, 486, 5);
      if (snowy) { x.globalCompositeOperation = 'lighter'; const clump = (px, py, r) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(0,255,0,.95)'); g.addColorStop(.6, 'rgba(0,235,0,.7)'); g.addColorStop(1, 'rgba(0,200,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }; for (const [d, s, l] of side) for (let k = .22; k < 1; k += .16) if (R() < .82) clump(d + Math.cos(.82) * l * k, 128 + s * Math.sin(.82) * l * k, rand(8, 15)); for (let d = 30; d < 480; d += 12) clump(d, 128 + rand(-4, 4), rand(8, 14)); } });
    tex.premultiplyAlpha = true; tex.generateMipmaps = true;
    const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1, 5, 2); g.index = pl.index; g.attributes = {...pl.attributes}; const A = [], B = [], rows = small ? 25 : 30;
    for (let j = 0; j < rows; j++) { const f = j / (rows - 1), y = mix(BASE, TOP - .12, f ** .96), n = Math.round(mix(15, 5, f)), r = cone(y);
      for (let i = 0; i < n * 2; i++) { const inner = i % 2, L = r * (inner ? rand(.55, .8) : rand(.88, 1.1)) + .12, a = (i + rand(-.3, .3)) / (n * 2) * TAU + j * 1.13, pitch = mix(-.12, .75, f ** 1.6) + rand(-.09, .09) + (inner ? .22 : 0); for (const roll of inner ? [rand(-.3, .3)] : [.42, -.42]) { A.push(y + rand(-.05, .05), a, L, pitch); B.push(roll, rand(.16, .3) * (1 - f * .7), rand(.78, 1.16), R()); } } }
    for (let i = 0; i < 6; i++) { A.push(TOP - .22, i / 6 * TAU, .34, 1.15); B.push(.4, 0, 1.1, R()); }
    g.setAttribute('A', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('B', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
    const turns = 7.5, m = new THREE.ShaderMaterial({side: THREE.DoubleSide, alphaToCoverage: true, uniforms: {map: {value: tex}, t: {value: 0}, grow: {value: 0}, lit: {value: 0}, snow: {value: 0}},
      vertexShader: `attribute vec4 A,B;uniform float t,grow,lit;varying vec2 u;varying vec3 n,glow;varying float ao,tint,up;
        void main(){float g=clamp(grow*2.2-A.x/6.*1.2,0.,1.);g=g*g*(3.-2.*g);float x=uv.x,w=(uv.y-.5);float L=A.z*g;vec3 p=vec3(x*L,-B.y*x*x*L+.10*x*x*x*x*L-abs(w)*.12*L,w*L*.62);
          float c=cos(B.x),s=sin(B.x);p.yz=mat2(c,s,-s,c)*p.yz;float q=A.w+sin(t*.9+A.y*3.+A.x)*.012;c=cos(q);s=sin(q);p.xy=mat2(c,s,-s,c)*p.xy;c=sin(A.y);s=cos(A.y);p=vec3(p.x*c+p.z*s,p.y+A.x,p.x*s-p.z*c);
          u=uv;vec3 o=normalize(vec3(p.x,.75*length(p.xz)+.12,p.z)+1e-4);n=normalize(mat3(modelMatrix)*o);ao=mix(.16,1.,smoothstep(.15,.95,x));tint=B.z;up=clamp(1.-abs(B.x)*.5+.2,0.,1.);
          float f=clamp((p.y-${BASE.toFixed(2)})/${(TOP - BASE).toFixed(2)},0.,1.),k=fract(f*${turns.toFixed(1)}-(dot(p.xz,p.xz)<1e-6?0.:atan(p.x,p.z))/6.28318);float d=min(k,1.-k);glow=vec3(1.,.52,.16)*exp(-d*d*42.)*lit*smoothstep(.45,1.,x)*.17;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D map;uniform float snow;varying vec2 u;varying vec3 n,glow;varying float ao,tint,up;
        void main(){vec4 c=texture2D(map,u);float a=c.a;c.rgb=clamp(c.rgb/max(a,.02),0.,1.);vec2 dx=dFdx(u)*vec2(512.,256.),dy=dFdy(u)*vec2(512.,256.);float lod=.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6);a*=1.+max(0.,lod)*.24;a=(a-.45)/max(fwidth(a),.08)+.5;if(a<.02)discard;
          float b=c.r;vec3 g=mix(vec3(.001,.012,.006),vec3(.008,.085,.034),smoothstep(.12,.6,b));g=mix(g,vec3(.045,.21,.07),smoothstep(.6,1.,b));g=mix(g,vec3(.06,.025,.012),step(.5,c.b));g*=clamp(tint,.5,1.3);float s=smoothstep(.3,.7,c.g*snow*up)*.94;g=mix(g,mix(vec3(.20,.24,.34),vec3(.52,.55,.61),smoothstep(.3,.95,c.g)),s);
          float key=clamp(dot(n,normalize(vec3(.45,.62,.68)))*.62+.38,0.,1.),rim=pow(clamp(dot(n,normalize(vec3(-.9,.15,-.25))),0.,1.),1.5);vec3 l=vec3(1.,.9,.8)*key*key*2.3+vec3(1.,.16,.36)*rim*1.3+vec3(.22,.11,.17);
          vec3 o=g*l*clamp(ao,0.,1.)*mix(1.,.62,s)+clamp(glow,0.,.2)*(.25+b)*(1.-s*.45);gl_FragColor=vec4(clamp(o,0.,1.2),clamp(a,0.,1.));}`});
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; spin.add(mesh); const core = new THREE.Mesh(new THREE.ConeGeometry(1.25, 4.9, 20), new THREE.MeshBasicMaterial({color: '#02120a'})); core.position.y = BASE + 2.4; spin.add(core);
    trunk(1, '#4a2a1a', 0); ground(.2, snowy ? '#fff6fa' : '#ffe9ee');
    steps.push((t, s) => { const u = m.uniforms, gr = clamp((s - .2) / 3); u.t.value = calm ? 0 : t; u.grow.value = gr; core.scale.setScalar(Math.max(.001, smooth(gr * 1.4 - .4))); u.lit.value = smooth((s - 4.3) / 1.6); u.snow.value = smooth((s - 2.6) / 2.4); });
    const lp = []; for (let i = 0, N = small ? 150 : 210; i < N; i++) { const f = 1 - Math.sqrt(1 - i / N * .985), y = mix(BASE + .02, TOP - .1, f); lp.push(onSurface(y, f * turns * TAU, .97, .02)); } bulbs(lp, 4.2, snowy ? 1.1 : 1, snowy ? ['#fff0cf', '#ffdca0'] : undefined);
    const cs = snowy ? ['#d4143f', '#ffbf47', '#e8edf5', '#d4143f'] : ['#d4143f', '#ffbf47', '#b30a30', '#ff8fab', '#ffbf47'], bl = [], pics = picSpots(small ? 20 : 24, 1.06, .33);
    for (let i = 0; i < 74; i++) { const f = 1 - Math.sqrt(1 - (i + .5) / 74 * .95), y = mix(BASE + .02, TOP - .4, f), a = i * 2.39996 + 1.7, p = onSurface(y, a, 1.01, -.12); if (pics.every(q => Math.hypot(Math.sin(q.a) * q.r - p.x, q.y - p.y, Math.cos(q.a) * q.r - p.z) > q.s + .15)) bl.push({p, r: rand(.1, .155) * mix(1, .7, f), c: cs[i % cs.length]}); }
    balls(bl, 3); pictures(pics, 3.4); gifts(1.2); star(TOP + .34, 4.4);
    if (snowy) { const n = small ? 260 : 420, sp = []; for (let i = 0; i < n; i++) sp.push(rand(-7, 7), rand(0, 9), rand(-4, 5)); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const sm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: {value: 0}, px: {value: 1}, k: {value: 0}}, vertexShader: 'uniform float t,px;varying float a;void main(){vec3 p=position;float r=fract(p.x*7.31+p.z*3.7);p.y=mod(p.y-t*(.45+r*.5),9.);p.x+=sin(t*.6+r*20.)*.35;a=smoothstep(0.,.8,p.y)*(.4+.6*r);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(.05+.06*r)/-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float k;varying float a;void main(){gl_FragColor=vec4(1.,.97,.98,a*k*smoothstep(.5,.15,length(gl_PointCoord-.5)));}'}); const fl = new THREE.Points(sg, sm); fl.frustumCulled = false; fl.renderOrder = 7; group.add(fl); steps.push((t, s, e) => { sm.uniforms.t.value = calm ? 0 : t; sm.uniforms.px.value = e.px; sm.uniforms.k.value = smooth((s - 1.8) / 1.5); }); }
  }

  // ---- 3: made only of light ----
  function lights() {
    const N = small ? 11000 : 19000, a = new Float32Array(N * 4), b = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const st = i % 9, dusty = i % 6 === 0; a.set([1 - Math.sqrt(1 - R()), dusty ? R() * TAU : st / 9 * TAU, dusty ? 1 : 0, R()], i * 4); const g = (R() + R() + R() - 1.5) / 1.5; b.set([g, (R() + R() - 1), R(), st % 3], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); g.setAttribute('b', new THREE.BufferAttribute(b, 4));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, s: {value: 0}, px: {value: 1}},
      vertexShader: `attribute vec4 a,b;uniform float t,s,px;varying vec4 k;void main(){float f=fract(a.x+t*.012*(.6+b.z*.8));float r=2.35*pow(1.-f,.9)+.03;float an=a.y+f*13.+t*.1;r=mix(r+b.x*.07*(1.-f*.6),r*sqrt(a.w)*.96,a.z);vec3 p=vec3(sin(an)*r,.25+f*5.45+b.y*.09,cos(an)*r);
          float q=clamp((s-.15-f*2.2-a.w*.5)/1.7,0.,1.);q=q*q*(3.-2.*q);float w=an+(1.-q)*5.;vec3 far=vec3(sin(w)*(5.+b.z*4.),b.y*6.+2.5,cos(w)*(5.+b.z*3.));p=mix(far,p,q);
          vec3 gold=vec3(1.,.68,.26),rose=vec3(1.,.27,.44),wh=vec3(1.,.88,.72);vec3 c=b.w<.5?gold:b.w<1.5?rose:wh;float tw=.45+.55*pow(.5+.5*sin(t*(1.5+b.z*3.)+a.w*60.),3.);float ends=smoothstep(0.,.03,f)*smoothstep(1.,.96,f);k=vec4(c*1.25,tw*ends*mix(1.1,.3,smoothstep(.25,.95,f))*(a.z>.5?.4:.8)*smoothstep(0.,.25,q+.15));
          vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=max(1.2,px*(.026+.085*pow(a.w,9.)+.012*b.z)*1.35/-v.z);gl_Position=projectionMatrix*v;}`,
      fragmentShader: 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(k.rgb,k.a*pow(smoothstep(.5,.0,d),1.4));}'}); const p = new THREE.Points(g, m); p.frustumCulled = false; spin.add(p);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: paint(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff8'); g.addColorStop(.5, '#fff2'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), color: '#ff7a4d', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); glow.position.y = 2.2; glow.scale.set(6, 7, 1); group.add(glow);
    const rings = [1.5, 2.3, 3.1].map((r, i) => { const q = new THREE.Mesh(new THREE.RingGeometry(r - .015, r + .015, 90), new THREE.MeshBasicMaterial({color: i % 2 ? '#ff6f98' : '#ffc76b', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); q.rotation.x = -Math.PI / 2; q.position.y = .03; group.add(q); return q; });
    steps.push((t, s, e) => { m.uniforms.t.value = calm ? 0 : t; m.uniforms.s.value = s; m.uniforms.px.value = e.px; glow.material.opacity = .34 * smooth((s - 1.5) / 2.5); rings.forEach((q, i) => { const f = (t * .16 + i / 3) % 1; q.scale.setScalar(.6 + f * .8); q.material.opacity = Math.sin(f * Math.PI) * .55 * smooth(s / 2); }); });
    pictures(picSpots(small ? 18 : 22, 1.08, .37, true), 3, {w: .05}); star(TOP + .3, 3.8);
  }

  // ---- 4: round and soft, like a Christmas picture book ----
  function storybook() {
    const T = 5, clay = c => new THREE.MeshPhysicalMaterial({color: c, roughness: .58, clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide, envMapIntensity: .7}), pics = [], bl = [], cs = ['#e3123f', '#ffbf47', '#ff8fab', '#fff0ea']; trunk(1.1, '#7a4528', 0); ground(.1);
    for (let j = 0; j < T; j++) { const f = j / T, r = 2.35 * (1 - f) ** .82 + .06, h = mix(1.95, 1.42, f), y = .72 + j * .98, n = 11 - j, g = new THREE.Group(), top = j === T - 1 ? .02 : r * .3;
      const surf = (v, a, off) => { const e = Math.min(v, 1), sc = Math.cos(n * a + j), rr = mix(top, r, Math.sin(e * 1.35) / Math.sin(1.35) * .35 + e * .65) * (1 + .055 * sc * e * e) + off, lip = Math.max(0, v - 1); return [Math.sin(a) * (rr - lip * .9 * (lip > .12 ? 1 : .1)), h * (1 - e) - .1 * sc * e ** 3 - Math.min(lip, .12) * .9 + Math.max(0, lip - .12) * .3 + off * .6, Math.cos(a) * (rr - lip * .9 * (lip > .12 ? 1 : .1))]; };
      const sheet = (v0, v1, off, rowsN) => { const S = 120, pos = [], idx = []; for (let k = 0; k <= rowsN; k++) for (let i = 0; i <= S; i++) { const a = i / S * TAU; pos.push(...surf(mix(v0, typeof v1 === 'function' ? v1(a) : v1, k / rowsN), a, typeof off === 'function' ? off(k / rowsN) : off)); } for (let k = 0; k < rowsN; k++) for (let i = 0; i < S; i++) { const p = k * (S + 1) + i, q = p + S + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); return G; };
      g.add(new THREE.Mesh(sheet(0, 1.55, 0, 22), clay(['#04331d', '#053a22', '#074227', '#094b2d', '#0c5533'][j])));
      g.add(new THREE.Mesh(sheet(0, a => .5 + .13 * Math.cos(n * a + j + 2.6) + .05 * Math.cos(3 * a + j), k => .055 * Math.sqrt(Math.max(0, 1 - k ** 5)), 16), clay('#dccfd3')));
      const beads = n * 4, bm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), clay('#dccfd3'), beads), m = new THREE.Matrix4(); for (let i = 0; i < beads; i++) { const p = surf(1, i / beads * TAU, .02); m.makeScale(.062, .062, .062).setPosition(...p); bm.setMatrixAt(i, m); } g.add(bm); g.position.y = y; spin.add(g);
      const at = .5 + j * .42; steps.push((t, s) => { const k = clamp((s - at) / .75), b = bounce(k), sq = k > .5 && k < 1 ? Math.sin((k - .5) * TAU) * .12 : 0; g.visible = s > at; g.position.y = y + (1 - b) * 5; g.scale.set(1 + sq, 1 - sq, 1 + sq); });
      const c = [6, 5, 5, 4, 0][j]; for (let i = 0; i < c; i++) { const a = (i + (j % 2) * .5) / c * TAU + .2, p = surf(.8, a, .1); pics.push({a, r: Math.hypot(p[0], p[2]) + .2, y: y + p[1] + .06, s: mix(.37, .27, f)}); const q = surf(.82, a + Math.PI / c, .06); bl.push({p: new THREE.Vector3(q[0], y + q[1], q[2]), r: .13, c: cs[(i + j) % 4]}); } }
    const lp = []; for (let j = 0; j < T; j++) { const f = j / T, r = (2.35 * (1 - f) ** .82) * .98, n = Math.round(9 + 16 * (1 - f)); for (let i = 0; i < n; i++) { const a = i / n * TAU + .1; lp.push(new THREE.Vector3(Math.sin(a) * r, .72 + j * .98 + .13, Math.cos(a) * r)); } } bulbs(lp, 3.8, .85);
    balls(bl, 2.9); pictures(pics, 3.1, {c: '#fff3ee', m: 0, w: .12}); gifts(1.4); star(.72 + 4 * .98 + 1.42 + .32, 3.6, 1.12);
  }

  // ---- 5: one long satin ribbon ----
  function ribbon() {
    const S = 620, Wd = 6, turns = 5, geo = (w0, w1, off, dy) => { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((S + 1) * (Wd + 1) * 3), 3)); for (let i = 0; i < S; i++) for (let k = 0; k < Wd; k++) { const p = i * (Wd + 1) + k, q = p + Wd + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); } g.setIndex(idx); g.userData = {w0, w1, off, dy}; return g; };
    const at = (f, v, o, t) => { const a = f * turns * TAU, y = .35 + f * 5.2, w = (.74 * (1 - f) ** .55 + .1) * smooth(f / .035 + .02), r = 2.4 * (1 - f) ** .92 + .05 + o.off + Math.sin(a * 5 + t * 1.2) * .035 * (1 - f) + v * w * -.24, curl = .05 * Math.cos(v * 5); return [Math.sin(a) * (r + curl), y + o.dy + v * w, Math.cos(a) * (r + curl)]; };
    const shape = (g, t) => { const p = g.attributes.position.array, o = g.userData; let n = 0; for (let i = 0; i <= S; i++) for (let k = 0; k <= Wd; k++) { const q = at(i / S, mix(o.w0, o.w1, k / Wd), o, t); p[n++] = q[0]; p[n++] = q[1]; p[n++] = q[2]; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
    const satin = new THREE.MeshPhysicalMaterial({color: '#034a2a', roughness: .36, metalness: .3, sheen: .35, sheenColor: new THREE.Color('#3fbf80'), sheenRoughness: .4, clearcoat: .3, side: THREE.DoubleSide, envMapIntensity: 1.3}), gold = new THREE.MeshPhysicalMaterial({color: '#ffc65a', roughness: .25, metalness: .85, side: THREE.DoubleSide, envMapIntensity: 2.2});
    const parts = [[geo(-.5, .5, 0, 0), satin], [geo(-.53, -.42, .012, 0), gold], [geo(.42, .53, .012, 0), gold]].map(([g, m]) => { shape(g, 0); const x = new THREE.Mesh(g, m); x.frustumCulled = false; spin.add(x); return g; }); let n = 0;
    const lit = new THREE.PointLight('#ffb35c', 0, 7); lit.position.y = 2; group.add(lit); ground(.1); trunk(.01, '#000', 0);
    steps.push((t, s) => { const k = smooth((s - .3) / 3.4), c = Math.floor(k * S) * Wd * 6; parts.forEach(g => g.setDrawRange(0, c)); if (!calm && n++ % 2 === 0) parts.forEach(g => shape(g, t)); lit.intensity = 9 * smooth((s - 3.6) / 1.5); });
    const lp = [], pics = [], bl = [], cs = ['#d4143f', '#ffbf47', '#ff8fab', '#ffe1e6'], o = {off: .02, dy: 0}; for (let i = 0, N = small ? 130 : 180; i < N; i++) { const f = 1 - Math.sqrt(1 - i / N * .97), q = at(f, .62, o, 0); lp.push(new THREE.Vector3(...q)); } bulbs(lp, 3.6, .95);
    const np = small ? 19 : 22; for (let i = 0; i < np; i++) { const f = 1 - Math.sqrt(1 - (i + .4) / np * .9), q = at(f, .02, {off: .13, dy: 0}, 0); pics.push({a: Math.atan2(q[0], q[2]), r: Math.hypot(q[0], q[2]), y: q[1], s: mix(.4, .24, f)}); const h = f + .02; if (h < .9) { const b = at(h, -.78, o, 0); bl.push({p: new THREE.Vector3(...b), r: mix(.15, .09, f), c: cs[i % 4]}); } }
    balls(bl, 3.2); pictures(pics, 3.2); gifts(1.4); star(5.98, 4);
  }

  [() => fir(false), () => fir(true), lights, storybook, ribbon][kind]();
  let last = null; return {group, update(t, since, env) { const dt = last === null ? 0 : clamp(t - last, 0, .1); last = t; rot += dt * (calm ? .03 : .16); spin.rotation.y = rot; for (const f of steps) f(t, since, env); }, get rot() { return rot; }};
}
