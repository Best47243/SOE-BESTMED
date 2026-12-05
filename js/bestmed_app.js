/* BestMed Tower (Erbil) - rooftop PV 3D simulation, options A (facing south) and B (facing west) (SOE ENGINEERING)
   Geometry: SOE BestMed model (building from the Oct-2025 street photo and satellite image; site sizes TBC), 178 x LONGi 650 W
   on an elevated steel canopy (15 deg, facing 161 deg). Energy: hour-by-hour typical year for Erbil (Solargis-based average-day
   dataset), 3D shading of every half-cell with the bypass-diode layout, sky view factor per panel. three.js r147 classic build. */
(function () {
'use strict';
const OPT = window.BM_OPT, VO = window['VDO_' + OPT], CMP = window.VCMP;
const A = Object.assign({}, window.VDC, VO, { geo: Object.assign({}, window.VDC.geo, VO.geo) }), TX = window.VTX, H = A.hourly;
const LITE = /lite/.test(location.search) || innerWidth < 820, STILL = /still/.test(location.search);
const MOBILE = innerWidth < 900;
if (STILL) document.body.classList.add('still');
const D2R = Math.PI / 180, LAT = 36.218566, LON = 44.006974, TZ = 3;
const $ = id => document.getElementById(id);
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MDAYS = [31,28,31,30,31,30,31,31,30,31,30,31]; const CUM = MDAYS.reduce((a, d, i) => (a.push(a[i] + d), a), [0]);
const fmt = (x, d = 0) => Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const iqd = x => Math.abs(x) >= 1e6 ? fmt(x / 1e6, 2) + ' million IQD' : fmt(Math.round(x / 1000) * 1000) + ' IQD';
const monthOf = d => { let m = 0; while (m < 11 && d > CUM[m + 1]) m++; return m; };
const dayName = n => { const m = monthOf(n); return (n - CUM[m]) + ' ' + MONTHS[m]; };
const tName = t => { const h = Math.floor(t), m = Math.round((t - h) * 60) % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function b64(s, T) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); }
function toast(t, ms = 2200) { const e = $('toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', ms); }
// building axes in the scene: BestMed is turned 19 deg (its front faces bearing 161 deg)
const TH = A.th * D2R;
const XM = new THREE.Vector3(Math.cos(TH), 0, -Math.sin(TH)), YM = new THREE.Vector3(-Math.sin(TH), 0, -Math.cos(TH)); // building 'east' and 'north'
const BTH = TH, ROOFY = A.roofY, BC = A.bc;
const at = (u, v, y = 0) => new THREE.Vector3().addScaledVector(XM, u - BC[0]).addScaledVector(YM, v - BC[1]).setY(y);   // building metres -> world

// ---------------- renderer / scene ----------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: LITE, powerPreference: 'high-performance', preserveDrawingBuffer: STILL });
renderer.setPixelRatio(STILL ? 1 : LITE ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const POST = !LITE;
renderer.outputEncoding = POST ? THREE.LinearEncoding : THREE.sRGBEncoding; renderer.toneMapping = POST ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xc8d3dc, 0.0016);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 20000);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.497; controls.minDistance = 0.8; controls.maxDistance = 420;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const sky = new THREE.Sky(); sky.scale.setScalar(15000); scene.add(sky);
const envScene = new THREE.Scene(); const skyEnv = new THREE.Sky(); skyEnv.scale.setScalar(1000); envScene.add(skyEnv);
const gEnv = new THREE.Mesh(new THREE.CircleGeometry(900, 32), new THREE.MeshBasicMaterial({ color: 0x8a7a64 })); gEnv.rotation.x = -Math.PI / 2; gEnv.position.y = -2; envScene.add(gEnv);
[sky, skyEnv].forEach(s => { const u = s.material.uniforms; u.turbidity.value = 8; u.rayleigh.value = 1.5; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.82; });
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null, lastEnv = null;
function updateEnv(dir) { if (lastEnv && lastEnv.distanceTo(dir) < 0.012) return; lastEnv = dir.clone(); skyEnv.material.uniforms.sunPosition.value.copy(dir);
  const ex = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0.02); scene.environment = envRT.texture; renderer.toneMapping = ex; }
const sun = new THREE.DirectionalLight(0xfff4e5, 3.4);
sun.castShadow = true; sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.HemisphereLight(0xcfe0f2, 0x8a7356, 0.2); scene.add(fill);
const night = new THREE.AmbientLight(0x6c7f9c, 0); scene.add(night);
let composer = null, aces = null, fxaa = null;
if (POST) {
  const rt = new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), { type: THREE.HalfFloatType, samples: STILL ? 4 : 0 });
  composer = new THREE.EffectComposer(renderer, rt); composer.addPass(new THREE.RenderPass(scene, camera));
  composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.18, 0.6, 1.6));
  aces = new THREE.ShaderPass(THREE.ACESFilmicToneMappingShader); aces.uniforms.exposure.value = 1.0; composer.addPass(aces);
  composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
  const vig = new THREE.ShaderPass(THREE.VignetteShader); vig.uniforms.offset.value = 0.9; vig.uniforms.darkness.value = 0.9; composer.addPass(vig);
  fxaa = new THREE.ShaderPass(THREE.FXAAShader); composer.addPass(fxaa); setFXAA();
}
function setFXAA() { if (fxaa) { const pr = renderer.getPixelRatio(); fxaa.material.uniforms.resolution.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); } }

// ---------------- textures ----------------
const ANISO = renderer.capabilities.getMaxAnisotropy();
function ctex(w, h, draw, opt = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = opt.linear ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = ANISO;
  if (opt.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.rep[0], opt.rep[1]); } return t; }
// LONGi Hi-MO X10 (LR7-72HVD-650M): 144 back-contact half-cells (6 x 24), no front busbars, split in the middle, silver frame
const modTex = ctex(320, 672, (g, w, h) => {
  g.fillStyle = '#b9c0c8'; g.fillRect(0, 0, w, h); const f = 4; g.fillStyle = '#10141c'; g.fillRect(f, f, w - 2 * f, h - 2 * f);
  const cols = 6, rows = 24, gw = w - 2 * f, gh = h - 2 * f - 6, cw = gw / cols, ch = gh / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = f + c * cw + 1.4, y = f + r * ch + (r >= 12 ? 6 : 0) + 1.2, ww = cw - 2.8, hh = ch - 2.4; const v = 16 + rnd() * 5;
    const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, `rgb(${v},${v + 8},${v + 24})`); gr.addColorStop(1, `rgb(${v - 5},${v},${v + 12})`); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
    g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x, y, ww, 1); }
  g.fillStyle = 'rgba(70,76,88,0.9)'; g.fillRect(f, f + gh / 2 + 1.5, gw, 3);
});
modTex.wrapS = modTex.wrapT = THREE.ClampToEdgeWrapping;
const noise = (w, h, base, amp, rep) => ctex(w, h, (g) => { const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const x = i % w, y = i / w | 0;
  const n = (Math.sin(x * 0.07) * Math.cos(y * 0.05) + Math.sin((x + y) * 0.013)) * amp * 0.25 + rnd() * amp; im.data.set([base[0] + n, base[1] + n, base[2] + n, 255], i * 4); } g.putImageData(im, 0, 0); }, { rep });
const groundTex = noise(512, 512, [150, 138, 115], 18, [140, 140]);

// ---------------- materials ----------------
const MAT = {};
const col = c => new THREE.Color(c[0], c[1], c[2]).convertSRGBToLinear();
Object.entries(A.mats).forEach(([k, c]) => { MAT[k] = new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8, metalness: 0.0, envMapIntensity: 0.35 }); });
const setM = (k, o) => { if (MAT[k]) Object.assign(MAT[k], o); };
['steel_galv', 'clamp', 'pv_frame'].forEach(k => setM(k, { roughness: 0.35, metalness: 0.75, envMapIntensity: 0.6 }));
['steel_post', 'plate', 'anchor', 'room_steel', 'mullion', 'fence_y'].forEach(k => setM(k, { roughness: 0.45, metalness: 0.6, envMapIntensity: 0.55 }));
['glass_dark', 'glass_blue'].forEach(k => setM(k, { roughness: 0.08, metalness: 0.35, envMapIntensity: 1.0 }));
setM('glass_rail', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, envMapIntensity: 1.0, depthWrite: false });
setM('car_w', { roughness: 0.25, metalness: 0.5 }); setM('car_d', { roughness: 0.3, metalness: 0.5 });
['slab_white', 'room', 'parapet', 'chk_white', 'kerb', 'col'].forEach(k => MAT[k] && MAT[k].color.multiplyScalar(0.82));
setM('sheet', { roughness: 0.5, metalness: 0.5 }); setM('asphalt', { roughness: 0.95 }); setM('chk_black', { roughness: 0.4 });
MAT.PV_Glass = new THREE.MeshPhysicalMaterial({ map: modTex, roughness: 0.28, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.05, envMapIntensity: 0.9 });
// lit at night like the photo: warm windows, light box, white roof sign
const GLOW = [['glass_blue', 0xffc46b], ['glass_dark', 0xffb85c], ['lightbox', 0xffffff], ['sign_white', 0xffffff], ['teal', 0x1aa6a8]];
GLOW.forEach(([k, c]) => { if (MAT[k]) { MAT[k].emissive = new THREE.Color(c); MAT[k].emissiveIntensity = 0; } });

// ---------------- model ----------------
const G = { pv: new THREE.Group(), steel: new THREE.Group(), bld: new THREE.Group() };
Object.values(G).forEach(g => scene.add(g));
const BOX = {}; let cellsGeo = null;
Object.entries(A.geo).forEach(([key, e]) => {
  const [cat, mname] = key.split('|');
  const q = b64(e.p, Int16Array), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = q[i] / A.sc;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (e.uv) g.setAttribute('uv', new THREE.BufferAttribute(b64(e.uv, Float32Array), 2));
  g.computeVertexNormals(); g.computeBoundingBox();
  const mat = MAT[mname] || MAT.parapet;
  const m = new THREE.Mesh(g, mat); m.castShadow = mname !== 'glass_rail' && mname !== 'lane'; m.receiveShadow = true; (G[cat] || G.bld).add(m);
  BOX[cat] = BOX[cat] ? BOX[cat].union(g.boundingBox) : g.boundingBox.clone();
  if (mname === 'PV_Glass') { cellsGeo = g; cellsGeo.userData.mod = b64(e.mod, Uint8Array); }
});
const NM = A.modArray.length, MODC = Array.from({ length: NM }, () => new THREE.Vector3()), MODN = new Float32Array(NM);
{ const p = cellsGeo.attributes.position, mod = cellsGeo.userData.mod; for (let t = 0; t < mod.length; t++) for (let k = 0; k < 3; k++) { const i = t * 3 + k; MODC[mod[t]].x += p.getX(i); MODC[mod[t]].y += p.getY(i); MODC[mod[t]].z += p.getZ(i); MODN[mod[t]]++; }
  MODC.forEach((c, i) => c.divideScalar(MODN[i])); }
const PNRM = new THREE.Vector3(cellsGeo.attributes.normal.getX(0), cellsGeo.attributes.normal.getY(0), cellsGeo.attributes.normal.getZ(0)).normalize();   // panel normal
const ovGeo = cellsGeo.clone(); { const p = ovGeo.attributes.position, n = ovGeo.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.01, p.getY(i) + n.getY(i) * 0.01, p.getZ(i) + n.getZ(i) * 0.01); }
const ovCol = new Float32Array(ovGeo.attributes.position.count * 4); ovGeo.setAttribute('color', new THREE.BufferAttribute(ovCol, 4));
const overlay = new THREE.Mesh(ovGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); overlay.visible = false; overlay.renderOrder = 2; G.pv.add(overlay);
function paintModules(fn) { const mod = cellsGeo.userData.mod; for (let t = 0; t < mod.length; t++) { const c = fn(mod[t]); for (let k = 0; k < 3; k++) ovCol.set(c, (t * 3 + k) * 4); } ovGeo.attributes.color.needsUpdate = true; }
const heat = f => { f = Math.max(0, Math.min(1, f)); const a = [0.18, 0.75, 0.44], b = [0.95, 0.79, 0.3], c = [0.92, 0.34, 0.34]; const u = f < 0.5 ? f * 2 : (f - 0.5) * 2, p = f < 0.5 ? a : b, q = f < 0.5 ? b : c; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, 0.82]; };

// ---------------- surroundings (context only, approximate from the satellite image) ----------------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; ground.receiveShadow = true; scene.add(ground);
function flat(w, d, mat, u, v, y) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.copy(at(u, v, y)); m.rotation.y = BTH; m.receiveShadow = true; G.bld.add(m); return m; }
function box(w, h, d, mat, u, v, y) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, mat); m.position.copy(at(u, v, y || 0)); m.rotation.y = BTH; m.castShadow = m.receiveShadow = true; G.bld.add(m); return m; }
const asph = MAT.asphalt, kerb = MAT.kerb;
flat(14, 260, asph, 85, 40, -0.035); flat(3, 260, kerb, 76.5, 40, -0.02); flat(3, 260, kerb, 93.5, 40, -0.02);     // Husain Sherwani St (east)
flat(240, 10, asph, 30, 97, -0.035);                                                                          // street north of the block
const hallM = new THREE.MeshStandardMaterial({ color: 0xb9bcbf, roughness: 0.6, metalness: 0.3 }), hallW = new THREE.MeshStandardMaterial({ color: 0xd7d2c6, roughness: 0.85 });
box(64, 10, 43, hallW, 34, 69.5, 0); box(64.4, 0.6, 43.4, hallM, 34, 69.5, 10);                                // Land Rover / Sardar Trading hall
const nbA = new THREE.MeshStandardMaterial({ color: 0xd8cdb5, roughness: 0.85 }), nbB = new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.85 });
box(40, 15, 40, nbA, 118, 52, 0); box(30, 9, 26, nbB, 118, 18, 0);                                              // Balsam Hospital area (east of Husain Sherwani St)
for (let i = 0; i < 10; i++) { const u = -70 + i * 22 + rnd() * 6, v = -70 - rnd() * 20; box(14 + rnd() * 6, 6 + rnd() * 12, 12 + rnd() * 6, rnd() < 0.5 ? nbA : nbB, u, v, 0); }  // south of Gulan St
for (let i = 0; i < 6; i++) { const v = -10 + i * 22 + rnd() * 5; box(14 + rnd() * 5, 5 + rnd() * 10, 14 + rnd() * 5, rnd() < 0.5 ? nbA : nbB, -45 - rnd() * 8, v, 0); }  // west of the west street
const trees = A.trees.map(t => [t[0], t[1], 6.5 + rnd() * 2.5]);
for (let k = -6; k <= 6; k++) { const p = at(-20 + k * 13, -50); trees.push([p.x, p.z, 5 + rnd() * 2]); }
{ const NT = trees.length, NC = 5;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 7), new THREE.MeshStandardMaterial({ color: 0x5e4a33, roughness: 1 }), NT);
  const cg = new THREE.SphereGeometry(1, 24, 16); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 7.1) * Math.cos(p.getY(i) * 6.3 + p.getZ(i) * 5.7)) * 0.12; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } cg.computeVertexNormals(); }
  const crown = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.3 }), NT * NC); const o = new THREE.Object3D(), cl = new THREE.Color();
  trees.forEach((t, i) => { const h = t[2]; o.rotation.set(0, 0, 0); o.position.set(t[0], h * 0.28, t[1]); o.scale.set(1, h * 0.56, 1); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
    for (let c = 0; c < NC; c++) { const r = h * (0.2 + rnd() * 0.1), a = rnd() * 6.28, d = c ? h * 0.17 : 0;
      o.position.set(t[0] + Math.cos(a) * d, h * (0.62 + rnd() * 0.18) + (c ? 0 : h * 0.08), t[1] + Math.sin(a) * d); o.scale.set(r, r * 0.85, r); o.rotation.y = rnd() * 3; o.updateMatrix(); crown.setMatrixAt(i * NC + c, o.matrix);
      crown.setColorAt(i * NC + c, cl.setRGB(0.16 + rnd() * 0.06, 0.27 + rnd() * 0.08, 0.10 + rnd() * 0.04)); } });
  trunk.castShadow = crown.castShadow = true; crown.receiveShadow = true; G.bld.add(trunk, crown); }
// north arrow on the plaza
let NORTH_P; { const s = new THREE.Shape([new THREE.Vector2(0, 4), new THREE.Vector2(1.4, -1.4), new THREE.Vector2(0, -0.4), new THREE.Vector2(-1.4, -1.4)]); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf47920 })); NORTH_P = at(-8, -6, 0.05); m.position.copy(NORTH_P); G.bld.add(m); }

// ---------------- labels ----------------
const labelsEl = $('labels'), labels = [], tmpV = new THREE.Vector3(); const labelGroups = { bld: true, arr: true, detail: false };
function addLabel(text, pos, cls, group) { const el = document.createElement('div'); el.className = 'lbl ' + (cls || ''); el.textContent = text; labelsEl.appendChild(el); const l = { el, pos, group }; labels.push(l); return l; }
const KEYS = Object.keys(H.arrays), COLS = ['#3987e5', '#eb6834', '#1baf7a', '#c9a227', '#9b6bd6'];
const ARRC = {}; KEYS.forEach(k => { const c = new THREE.Vector3(); let n = 0; A.modArray.forEach((a, i) => { if (a === k) { c.add(MODC[i]); n++; } }); ARRC[k] = c.divideScalar(n); });
const RC = at(BC[0], BC[1], ROOFY), ROOMC = at((A.room[0] + A.room[2]) / 2, (A.room[1] + A.room[3]) / 2, ROOFY);
addLabel('BestMed Tower', RC.clone().add(new THREE.Vector3(0, 8.5, 0)), 'o', 'bld');
addLabel('Generator room', ROOMC.clone().add(new THREE.Vector3(0, 6.2, 0)), '', 'bld');
addLabel('Gulan St', at(BC[0], -23, 0.5), '', 'bld');
addLabel('N', NORTH_P.clone().add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(YM, 5), 'd', 'bld');
const arrLbl = {}; KEYS.forEach(k => { arrLbl[k] = addLabel(H.arrays[k].name, ARRC[k].clone().add(new THREE.Vector3(0, 2.2, 0)), '', 'arr'); });
// structure labels at the west end frame of row 4
const AX = new THREE.Vector3(...A.axisW).normalize(), FWD = new THREE.Vector3(...A.fwd).normalize();   // table length direction, facing direction
const ROWF = OPT === 'A' ? 'R4' : 'R2', ROWV = OPT === 'A' ? 'R3' : 'R2';
const r4 = A.modArray.map((a, i) => a === ROWF ? i : -1).filter(i => i >= 0);
const endMod = r4.reduce((b, i) => MODC[i].dot(AX) < MODC[b].dot(AX) ? i : b, r4[0]);
let FR = new THREE.Vector3(); { const lowEnd = r4.filter(i => Math.abs(MODC[i].dot(AX) - MODC[endMod].dot(AX)) < 0.6); lowEnd.forEach(i => FR.add(MODC[i])); FR.divideScalar(lowEnd.length); }
[['LONGi 650 Wp panels, 2 up the slope', FR.y + 0.9], ['40×40×2 tube purlins on 40×40×2 rafter', FR.y - 0.25], ['40×40×2 posts (3 per frame) + braces', ROOFY + 1.5], ['Base plate 200×200×12 + 4 × M16 anchors', ROOFY + 0.25]].forEach(([t, y], i) =>
  addLabel(t, FR.clone().addScaledVector(AX, -0.7).addScaledVector(FWD, -(i - 1.5) * 0.9).setY(y), 'd', 'detail'));
function updateLabels() { const w = innerWidth, h = innerHeight;
  labels.forEach(l => { if (!labelGroups[l.group] || STILL) { l.el.style.display = 'none'; return; } tmpV.copy(l.pos).project(camera); const dist = camera.position.distanceTo(l.pos);
    const vis = tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05 && dist < (l.group === 'detail' ? 30 : 320);
    l.el.style.display = vis ? 'block' : 'none'; if (vis) { l.el.style.left = ((tmpV.x + 1) / 2 * w) + 'px'; l.el.style.top = ((1 - tmpV.y) / 2 * h) + 'px'; } }); }

// ---------------- sun (NOAA equations, same as the energy simulation) ----------------
function sunPos(doy, clock) {
  const g = 2 * Math.PI / 365 * (doy - 1 + (clock - 12) / 24);
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = ((clock * 60 + eot + 4 * LON - 60 * TZ) / 4 - 180) * D2R, phi = LAT * D2R;
  const cz = Math.max(-1, Math.min(1, Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha))), alt = 90 - Math.acos(cz) / D2R;
  const az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / D2R + 180 + 360) % 360;
  const a = alt * D2R, E = Math.cos(a) * Math.sin(az * D2R), N = Math.cos(a) * Math.cos(az * D2R);
  return { alt, az, dir: new THREE.Vector3(E, Math.sin(a), -N).normalize() };
}

// ---------------- energy model ----------------
const st = { day: 172, hour: 12, dust: 1, cons: 120000, tar: 160, cost: 0, out: 10, ost: 8, gkva: 500, fuel: 1600, mode: 'plant', playing: false, shYear: false, ddays: 15, dustOn: true, clean: null, xray: false, bldOn: true };
const UPH = b64(A.uph, Uint16Array), SHQ = b64(A.shade, Uint8Array), UPIDX = new Int32Array(8760).fill(-1); UPH.forEach((h, i) => UPIDX[h] = i);
const INVP = H.INV, PAC = H.PAC, etaInv = x => x > 0 ? x / (x + INVP[0] + INVP[1] * x + INVP[2] * x * x) : 0;
const KWP = 115.7, CO2 = 0.518, CO2D = 2.68;           // Iraq grid 517.8 g CO2/kWh (Ember); diesel 2.68 kg CO2/L
function simulatePV(o) {
  const N = 8760, per = KEYS.map(() => new Float32Array(N)), tot = new Float32Array(N);
  const soilAdj = H.SOIL.map(s => (1 - Math.min(0.35, s * o.dust)) / (1 - s));
  for (let h = 0; h < N; h++) { const m = monthOf(Math.floor(h / 24) + 1); let pdc = 0; const parts = [];
    for (let k = 0; k < KEYS.length; k++) { const v = H.arrays[KEYS[k]].Pdc[h] * 10 * soilAdj[m]; parts.push(v); pdc += v; }
    if (pdc <= 0) continue; let pac = Math.min(pdc * etaInv(pdc / PAC), PAC); pac *= 1 - H.ACL * pac / H.PEAK; pac *= 1 - H.AVAIL;
    tot[h] = pac; for (let k = 0; k < KEYS.length; k++) per[k][h] = pac * parts[k] / pdc; }
  let E = 0; const mon = new Array(12).fill(0); for (let h = 0; h < N; h++) { E += tot[h]; mon[monthOf(Math.floor(h / 24) + 1)] += tot[h]; }
  return { tot, per, E: E / 1000, mon: mon.map(v => v / 1000) };
}
// hospital / medical-tower load: clinics open in the day and evening, labs, lifts and servers around the clock,
// air-conditioning peaks on summer afternoons. Month factors average to 1.
const MF = [0.95, 0.88, 0.85, 0.88, 1.0, 1.2, 1.32, 1.32, 1.15, 0.95, 0.85, 0.92];
const SUMMER = [0.55,0.52,0.50,0.50,0.50,0.55,0.65,0.80,0.95,1.05,1.12,1.18,1.22,1.25,1.27,1.27,1.22,1.12,1.00,0.92,0.85,0.75,0.65,0.60];
const WINTER = [0.55,0.52,0.50,0.50,0.52,0.60,0.75,0.92,1.05,1.08,1.08,1.08,1.06,1.05,1.05,1.05,1.05,1.05,1.00,0.95,0.88,0.78,0.68,0.60];
function loadProfile(cons) { const L = new Float32Array(8760); const ms = MF.reduce((a, b) => a + b, 0) / 12;
  for (let d = 0; d < 365; d++) { const m = monthOf(d + 1), w = m >= 4 && m <= 8 ? 1 : (m <= 1 || m >= 10 ? 0 : 0.5);
    const sh = SUMMER.map((v, i) => w * v + (1 - w) * WINTER[i]), s = sh.reduce((a, b) => a + b, 0), day = cons * MF[m] / ms * 12 / 365;
    for (let h = 0; h < 24; h++) L[d * 24 + h] = day * sh[h] / s; } return L; }
const outage = (h, o) => o.out > 0 && ((((h % 24) - o.ost) + 24) % 24) < o.out;
const F0 = 0.08415, F1 = 0.25;       // generator fuel curve, L/h per kW rating and L/kWh delivered (typical 500 kVA diesel set, TBC)
function dispatch(pv, L, o) {   // pv in W (hourly mean) -> kWh
  const N = 8760, use = new Float32Array(N), gen = new Float32Array(N); const Pg = o.gkva * 0.8, minL = 0.3 * Pg;
  let usedOn = 0, usedOff = 0, curt = 0, held = 0, loadOff = 0, genH = 0, fuel = 0, fuel0 = 0, gridKWh = 0, gridKWh0 = 0, unmet = 0;
  const monUse = new Array(12).fill(0), monL = new Array(12).fill(0);
  for (let h = 0; h < N; h++) { const p = pv[h] / 1000, l = L[h], m = monthOf(Math.floor(h / 24) + 1); monL[m] += l;
    if (outage(h, o)) { const u = Math.max(0, Math.min(p, l - minL)); const g = l - u; use[h] = u; gen[h] = Math.min(g, Pg); if (g > Pg) unmet += g - Pg;
      usedOff += u; held += p - u; loadOff += l; genH++; fuel += F0 * Pg + F1 * Math.min(g, Pg); fuel0 += F0 * Pg + F1 * Math.min(l, Pg); }
    else { const u = Math.min(p, l); use[h] = u; usedOn += u; curt += p - u; gridKWh += l - u; gridKWh0 += l; }
    monUse[m] += use[h]; }
  return { use, gen, usedOn, usedOff, curt, held, loadOff, genH, fuel, fuel0, gridKWh, gridKWh0, unmet, monUse, monL };
}
let RES = simulatePV(st), LOAD = loadProfile(st.cons), DSP0 = dispatch(RES.tot, LOAD, Object.assign({}, st, { out: 0 })), DSP = dispatch(RES.tot, LOAD, st);
function interp(arr, h0, t) { const f = t - 0.5, i = Math.floor(f), w = f - i; if (i < 0) return arr[h0] * Math.max(0, 1 + f); if (i >= 23) return arr[h0 + 23] * Math.max(0, 1 - (f - 23)); return arr[h0 + i] + (arr[h0 + i + 1] - arr[h0 + i]) * w; }

// ---------------- day chart ----------------
const chart = $('chart'), cg = chart.getContext('2d');
$('leg').innerHTML = KEYS.map((k, i) => `<span><i style="background:${COLS[i]}"></i>${H.arrays[k].name}</span>`).join('');
function drawChart() { const w = chart.width, h = chart.height, h0 = (st.day - 1) * 24; cg.clearRect(0, 0, w, h);
  const X = t => 46 + (t - 4.5) / 15.5 * (w - 56), Y = v => h - 26 - v / 100 * (h - 40);
  cg.strokeStyle = 'rgba(255,255,255,.12)'; cg.fillStyle = '#9FB0C4'; cg.font = '19px Consolas,monospace';
  [0, 25, 50, 75, 100].forEach(v => { cg.beginPath(); cg.moveTo(46, Y(v)); cg.lineTo(w - 10, Y(v)); cg.stroke(); cg.fillText(v, 0, Y(v) + 6); });
  [6, 9, 12, 15, 18].forEach(t => cg.fillText(String(t).padStart(2, '0'), X(t) - 11, h - 3));
  const base = new Float32Array(24);
  KEYS.forEach((k, i) => { const up = [], dn = []; for (let j = 0; j < 24; j++) { const v = RES.per[i][h0 + j] / 1000; dn.push([X(j + 0.5), Y(base[j])]); base[j] += v; up.push([X(j + 0.5), Y(base[j])]); }
    cg.beginPath(); up.forEach((p, n) => n ? cg.lineTo(...p) : cg.moveTo(...p)); dn.reverse().forEach(p => cg.lineTo(...p)); cg.closePath(); cg.fillStyle = COLS[i]; cg.fill(); });
  cg.strokeStyle = '#fff'; cg.lineWidth = 2; cg.beginPath(); cg.moveTo(X(st.hour), 8); cg.lineTo(X(st.hour), h - 26); cg.stroke(); cg.lineWidth = 1; }

// ---------------- updates ----------------
let SUN = sunPos(st.day, st.hour);
function shadeNow() { const h = (st.day - 1) * 24 + Math.min(23, Math.max(0, Math.floor(st.hour))), i = UPIDX[h]; return i < 0 ? null : SHQ.subarray(i * NM, i * NM + NM); }
const behind = () => SUN.dir.dot(PNRM) <= 0.01;           // sun behind the panel plane: no direct light on the panels
function paintOverlay() {
  if (st.mode === 'shade') { overlay.visible = true;
    if (st.shYear) { const mx = Math.max(0.02, ...A.modAnnual); paintModules(m => heat(A.modAnnual[m] / mx * 0.5)); }
    else { const s = shadeNow(); paintModules(m => (SUN.alt > 0 && !behind() && s) ? heat(s[m] / 16) : [0.2, 0.25, 0.35, 0.55]); } }
  else if (st.mode === 'dust' && st.dustOn) { overlay.visible = true; paintModules(m => [0.72, 0.6, 0.42, dustAlpha(m)]); }
  else overlay.visible = false; }
function updateSun() {
  SUN = sunPos(st.day, st.hour); const h0 = (st.day - 1) * 24, s = SUN;
  ['dayv','dayv2'].forEach(id => $(id).textContent = dayName(st.day)); ['hourv','hourv2'].forEach(id => $(id).textContent = tName(st.hour));
  const sv = s.alt > 0 ? s.alt.toFixed(1) + '° / ' + s.az.toFixed(0) + '°' : 'below horizon'; $('sunv').textContent = sv; $('sunv2').textContent = sv;
  const p = Math.max(0, interp(RES.tot, h0, st.hour)) / 1000; $('pw').innerHTML = fmt(p, 1) + '<small>kW</small>';
  $('poav').textContent = s.alt > 0 ? fmt(Math.max(0, interp(H.POA, h0, st.hour))) + ' W/m²' : '–';
  let tc = 0, n = 0; KEYS.forEach(k => { tc += interp(H.arrays[k].Tc, h0, st.hour) * H.arrays[k].n; n += H.arrays[k].n; });
  $('tmpv').textContent = fmt(interp(H.TA, h0, st.hour), 1) + ' / ' + (s.alt > 0 && p > 0.05 ? fmt(tc / n) : '–') + ' °C';
  const sh = shadeNow(); let ns = 0, sl = 0; if (sh && s.alt > 0 && !behind()) for (let i = 0; i < NM; i++) { if (sh[i] > 0) ns++; sl += sh[i] / 16; }
  const shTxt = s.alt <= 0 ? 'night' : behind() ? 'sun behind the panels' : ns + ' of ' + NM;
  $('shv').textContent = shTxt; $('shn').textContent = shTxt; $('shp').textContent = s.alt > 0 && !behind() ? fmt(sl / NM * 100, 1) + ' %' : '–';
  KEYS.forEach((k, i) => { const v = Math.max(0, interp(RES.per[i], h0, st.hour)) / 1000; arrLbl[k].el.textContent = `${H.arrays[k].name} · ${fmt(v, 1)} kW`; });
  let e = 0; for (let j = 0; j < 24; j++) e += RES.tot[h0 + j]; e /= 1000; $('ed').textContent = fmt(e) + ' kWh'; $('edq').textContent = fmt(e * CO2) + ' kg CO₂';
  const dir = s.dir; sky.material.uniforms.sunPosition.value.copy(dir); updateEnv(dir);
  const k = THREE.MathUtils.clamp(s.alt / 20, 0, 1), kd = THREE.MathUtils.clamp((s.alt + 4) / 8, 0, 1);
  sun.intensity = s.alt > 0 ? 0.6 + 3.0 * k : 0; sun.color.setRGB(1, 0.78 + 0.2 * k, 0.55 + 0.38 * k); fill.intensity = 0.05 + 0.15 * kd; night.intensity = s.alt > 0 ? 0 : 0.25;
  scene.fog.color.copy(new THREE.Color(0x1a2433).lerp(new THREE.Color(0xd9a77a), kd).lerp(new THREE.Color(0xc9d4dd), k));
  const exp = 0.30 + 0.20 * kd + 0.16 * (1 - k); if (aces) aces.uniforms.exposure.value = exp; else renderer.toneMappingExposure = exp + 0.25;
  const nightK = 1 - kd; GLOW.forEach(([m]) => { if (MAT[m]) MAT[m].emissiveIntensity = (m === 'lightbox' || m === 'sign_white') ? 0.05 + 1.6 * nightK : m === 'teal' ? 0.6 * nightK : 0.55 * nightK; });
  flareLight.intensity = s.alt > 0 ? 1 : 0; paintOverlay(); drawChart(); if (st.mode === 'gen') drawGen(); }
function placeSunLight() { const dir = SUN.dir, d = camera.position.distanceTo(controls.target); const t = controls.target.clone(); t.y = ROOFY;
  const R = THREE.MathUtils.clamp(d * 0.8 + 14, 26, 160); sun.position.copy(t).addScaledVector(dir, 500); sun.target.position.copy(t);
  const sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 300; sc.far = 800; sc.updateProjectionMatrix();
  flareLight.position.copy(camera.position).addScaledVector(dir, 9000); }
const flareLight = new THREE.PointLight(0xffffff, 0, 1);
if (!LITE && !STILL && THREE.Lensflare) { const fl = new THREE.Lensflare(); const ft = (r0, c) => ctex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, c); gr.addColorStop(r0, c.replace(/[\d.]+\)$/, '0.08)')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  fl.addElement(new THREE.LensflareElement(ft(0.25, 'rgba(255,240,210,1)'), 380, 0, new THREE.Color(1, 0.95, 0.85))); fl.addElement(new THREE.LensflareElement(ft(0.5, 'rgba(255,200,150,.35)'), 70, 0.4)); fl.addElement(new THREE.LensflareElement(ft(0.5, 'rgba(160,200,255,.3)'), 110, 0.7));
  flareLight.add(fl); scene.add(flareLight); }

// ---------------- energy pane ----------------
const mchart = $('mchart'), mg = mchart.getContext('2d');
function lifeFactor() { let f = 0; for (let y = 0; y < 25; y++) f += Math.pow(1 - 0.0035, y); return f; }
function updateEnergy() { RES = simulatePV(st); LOAD = loadProfile(st.cons); DSP0 = dispatch(RES.tot, LOAD, Object.assign({}, st, { out: 0 })); DSP = dispatch(RES.tot, LOAD, st); const E = RES.E;
  $('consv').textContent = fmt(st.cons) + ' kWh'; $('tarv').textContent = fmt(st.tar) + ' IQD';
  $('k1').textContent = fmt(Math.round(E / 10) * 10) + ' kWh'; $('k2').textContent = fmt(Math.round(E / 120) * 10) + ' / ' + fmt(E / 365) + ' kWh';
  const used = DSP0.usedOn; let Ly = 0; for (let h = 0; h < 8760; h++) Ly += LOAD[h];
  $('k8').textContent = fmt(Math.round(used / 10) * 10) + ' kWh (' + fmt(used / E * 100) + ' %)'; $('k9').textContent = fmt(used / Ly * 100, 1) + ' %';
  const sav = DSP0.usedOn * st.tar; $('k3').textContent = iqd(sav); $('k4').textContent = iqd(sav / 12);
  $('k5').textContent = fmt(E / KWP) + ' kWh/kWp'; $('k6').textContent = fmt(A.res.PR * 100 * E / A.res.E, 1) + ' %'; $('k7').textContent = fmt(E * CO2 / 1000, 1) + ' t/yr';
  $('eyear').textContent = fmt(Math.round(E / 10) * 10) + ' kWh'; const lf = lifeFactor(); $('l1').textContent = fmt(E * lf / 1000) + ' MWh';
  $('l2').textContent = iqd(sav * lf);
  $('k10').textContent = DSP0.curt > 1 ? fmt(DSP0.curt) + ' kWh' : 'none';
  const w = mchart.width, h = mchart.height; mg.clearRect(0, 0, w, h); const ml = DSP0.monL;
  const top = Math.ceil(Math.max(...RES.mon, ...ml) / 10000) * 10000, bw = (w - 56) / 12, Y = v => h - 26 - v / top * (h - 40);
  mg.font = '18px Consolas,monospace'; mg.strokeStyle = 'rgba(255,255,255,.12)'; mg.fillStyle = '#9FB0C4';
  for (let v = 0; v <= top; v += top / 4) { mg.beginPath(); mg.moveTo(52, Y(v)); mg.lineTo(w - 6, Y(v)); mg.stroke(); mg.fillText(fmt(v / 1000) + 'k', 0, Y(v) + 6); }
  RES.mon.forEach((v, m) => { mg.fillStyle = '#3987e5'; mg.fillRect(52 + m * bw + bw * 0.14, Y(v), bw * 0.4, h - 26 - Y(v)); mg.fillStyle = '#F47920'; mg.fillRect(52 + m * bw + bw * 0.54, Y(ml[m]), bw * 0.32, h - 26 - Y(ml[m])); mg.fillStyle = '#9FB0C4'; mg.fillText(MONTHS[m][0], 52 + m * bw + bw * 0.38, h - 4); });
  updateGen(); updateSun(); }

// ---------------- generator pane ----------------
const gchart = $('gchart'), gg = gchart.getContext('2d');
function updateGen() { $('outv').textContent = st.out ? st.out + ' h' : 'none'; $('ostv').textContent = String(st.ost).padStart(2, '0') + ':00';
  $('gkvav').textContent = fmt(st.gkva) + ' kVA'; $('fuelv').textContent = fmt(st.fuel) + ' IQD';
  const saved = DSP.fuel0 - DSP.fuel;
  $('g1').textContent = st.out ? fmt(DSP.genH) + ' h' : 'no outages set';
  $('g2').textContent = st.out && DSP.loadOff > 0 ? fmt(DSP.usedOff / DSP.loadOff * 100, 1) + ' %' : '–';
  $('g3').textContent = fmt(saved) + ' L'; $('g4').textContent = iqd(saved * st.fuel);
  $('g5').textContent = st.out ? fmt(DSP.held) + ' kWh' : '–'; $('g6').textContent = fmt(saved * CO2D / 1000, 1) + ' t/yr';
  if (DSP.unmet > 1) toast('The generator is too small for the load in some outage hours (' + fmt(DSP.unmet) + ' kWh/yr not covered).', 3000);
  drawGen(); }
function drawGen() { const w = gchart.width, h = gchart.height, h0 = (st.day - 1) * 24; gg.clearRect(0, 0, w, h);
  const X = t => 46 + t / 24 * (w - 56); let mx = 10; for (let j = 0; j < 24; j++) mx = Math.max(mx, RES.tot[h0 + j] / 1000, LOAD[h0 + j]);
  const top = Math.ceil(mx / 20) * 20, Y = v => h - 26 - v / top * (h - 40);
  gg.font = '18px Consolas,monospace'; gg.fillStyle = '#9FB0C4'; gg.strokeStyle = 'rgba(255,255,255,.12)';
  for (let v = 0; v <= top; v += top / 4) { gg.beginPath(); gg.moveTo(46, Y(v)); gg.lineTo(w - 10, Y(v)); gg.stroke(); gg.fillText(fmt(v), 0, Y(v) + 6); }
  for (let j = 0; j < 24; j++) if (outage(h0 + j, st)) { gg.fillStyle = 'rgba(235,87,87,.22)'; gg.fillRect(X(j), 8, X(j + 1) - X(j), h - 34); }
  for (let j = 0; j < 24; j++) { const u = DSP.use[h0 + j], g = DSP.gen[h0 + j];
    gg.fillStyle = 'rgba(57,135,229,.9)'; gg.fillRect(X(j) + 2, Y(u), X(j + 1) - X(j) - 4, h - 26 - Y(u));
    if (g > 0) { gg.fillStyle = 'rgba(138,109,59,.95)'; gg.fillRect(X(j) + 2, Y(u + g), X(j + 1) - X(j) - 4, Y(u) - Y(u + g)); }
    const p = RES.tot[h0 + j] / 1000; if (p > u + 0.05) { gg.strokeStyle = 'rgba(57,135,229,.9)'; gg.setLineDash([4, 3]); gg.strokeRect(X(j) + 2, Y(p), X(j + 1) - X(j) - 4, Y(u) - Y(p)); gg.setLineDash([]); } }
  gg.strokeStyle = '#F47920'; gg.lineWidth = 3; gg.beginPath(); for (let j = 0; j < 24; j++) { const p = [X(j + 0.5), Y(LOAD[h0 + j])]; j ? gg.lineTo(...p) : gg.moveTo(...p); } gg.stroke(); gg.lineWidth = 1;
  [0, 6, 12, 18, 24].forEach(t => { gg.fillStyle = '#9FB0C4'; gg.fillText(String(t).padStart(2, '0'), X(t) - 11, h - 3); }); }

// ---------------- shading pane ----------------
{ const S = A.res.shade, all = A.res.shadeAll; const mx = Math.max(...Object.values(S));
  $('shBars').innerHTML = KEYS.map(k => `<div class="bar"><span>${H.arrays[k].name}</span><div><i style="width:${(S[k] / mx * 100).toFixed(0)}%"></i></div><b>${(S[k] * 100).toFixed(2)}%</b></div>`).join('');
  $('shTxt').textContent = `Yearly energy lost to shade: ${(all * 100).toFixed(1)} % for the whole roof. ` + (OPT === 'A'
    ? `Between 12:00 and 15:00 no panel is shaded on any day of the year. The losses come in the early morning: the generator room and its steel canopy (4.5 m) stand east of rows 1–3 and shade their east ends until about 10:00, and in winter the row in front shades the bottom cells of the next row in the morning. `
    : `Between 11:00 and 14:00 no panel is shaded. Facing west, the losses come mostly in the afternoon (14:00–18:00): the low western sun lets each row shade the lower cells of the row east of it; before about 09:00 the generator room shades the east row. `) +
    `Diffuse light lost to the rows and the room is included (sky view ${(A.res.svfMean * 100).toFixed(1)} % on average). The parapet, the glass railing and the roof sign are lower than the panels (lowest panel edge 2.50 m) and cannot shade them.`; }

// ---------------- compare options ----------------
{ const a = CMP.A, b = CMP.B, d = (x, y) => (y >= x ? '+' : '') + fmt((y / x - 1) * 100, 1) + ' %';
  const row = (l, x, y, f, dd) => `<span>${l}</span><span>${f(x)} │ ${f(y)}${dd ? ' (' + dd + ')' : ''}</span>`;
  $('cmpKv').innerHTML = row('Facing', a.facing, b.facing, v => v.toFixed(0) + '°') + row('Electricity per year, kWh', a.E, b.E, v => fmt(Math.round(v / 10) * 10), d(a.E, b.E)) +
    row('Specific yield, kWh/kWp', a.yield_, b.yield_, v => fmt(v)) + row('Sunlight on the panels, kWh/m²', a.POA, b.POA, v => fmt(v)) +
    row('Energy lost to shade', a.shade, b.shade, v => fmt(v * 100, 1) + ' %') + row('Performance ratio', a.PR, b.PR, v => fmt(v * 100, 1) + ' %') +
    row('Frames / posts', a.frames, b.frames, v => fmt(v)) + row('Steel 40×40×2 tube, kg', a.steel, b.steel, v => fmt(v));
  const c = $('cchart'), g = c.getContext('2d'), w = c.width, h = c.height, bw = (w - 56) / 12, Y = v => h - 26 - v / 25000 * (h - 40);
  g.font = '18px Consolas,monospace'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.fillStyle = '#9FB0C4';
  for (let v = 0; v <= 25000; v += 5000) { g.beginPath(); g.moveTo(52, Y(v)); g.lineTo(w - 6, Y(v)); g.stroke(); g.fillText(fmt(v / 1000) + 'k', 0, Y(v) + 6); }
  for (let m = 0; m < 12; m++) { g.fillStyle = '#F47920'; g.fillRect(52 + m * bw + bw * 0.12, Y(a.mon[m]), bw * 0.36, h - 26 - Y(a.mon[m])); g.fillStyle = '#3987e5'; g.fillRect(52 + m * bw + bw * 0.52, Y(b.mon[m]), bw * 0.36, h - 26 - Y(b.mon[m])); g.fillStyle = '#9FB0C4'; g.fillText(MONTHS[m][0], 52 + m * bw + bw * 0.38, h - 4); }
  $('cmpTxt').textContent = `Same 178 panels, same tilt (15°) and height. Facing south (A), the panels make ${fmt(Math.round((a.E - b.E) / 10) * 10)} kWh more per year than facing west (B) – about ${fmt((a.E / b.E - 1) * 100, 1)} % more, mostly in autumn, winter and spring when the sun is low in the south.`; }
function switchOpt(o) { if (o === OPT) return; const q = new URLSearchParams(location.search); q.set('opt', o); q.set('mode', st.mode); q.set('day', st.day); q.set('hour', st.hour.toFixed(2));
  toast('Loading option ' + o + '…', 4000); location.search = q.toString(); }
document.querySelectorAll('[data-opt]').forEach(b => { b.classList.toggle('on', b.dataset.opt === OPT); b.addEventListener('click', () => switchOpt(b.dataset.opt)); });
$('sub').textContent = OPT === 'A' ? 'Option A · facing south (161°) · 5 rows · 178 × LONGi 650 Wp · 115.7 kWp · 15° · elevated canopy · Gulan St, Erbil'
                                   : 'Option B · facing west (251°) · 4 rows · 178 × LONGi 650 Wp · 115.7 kWp · 15° · elevated canopy · Gulan St, Erbil';
$('facev').textContent = OPT === 'A' ? '15° / 161° (S19°E)' : '15° / 251° (W19°S)';
$('facev2').textContent = OPT === 'A' ? '15° / 161°' : '15° / 251°';
$('rowsv1').textContent = OPT === 'A' ? 'Rows 1–3 (beside generator room)' : 'Rows 1–3 (full length)'; $('rowsv2').textContent = OPT === 'A' ? '3 × 30' : '3 × 54';
$('rowsv3').textContent = OPT === 'A' ? 'Rows 4–5' : 'Row 4 (north of generator room)'; $('rowsv4').textContent = OPT === 'A' ? '2 × 44' : '1 × 16';
$('framesv').textContent = fmt(CMP[OPT].frames) + ' / ' + fmt(CMP[OPT].posts); $('steelv').textContent = 'about ' + fmt(CMP[OPT].steel / 1000, 1) + ' t';

// ---------------- dust ----------------
const SOILD = H.SOIL.map(s => s / 15);
$('dustTab').innerHTML = MONTHS.map((m, i) => `<span>${m}</span><span>${(SOILD[i] * 100).toFixed(2)} % per day</span>`).join('');
const dustLoss = () => Math.min(0.25, SOILD[monthOf(st.day)] * st.ddays);
const modDust = new Float32Array(NM).fill(1);
function dustAlpha(m) { return Math.min(0.85, dustLoss() * 3.2) * modDust[m]; }
function updateDust() { const L = dustLoss(); $('ddv').textContent = st.ddays + ' days'; $('dl').textContent = (L * 100).toFixed(1) + ' %';
  const m = monthOf(st.day), dayE = RES.mon[m] / MDAYS[m], lost = dayE * L / (1 - H.SOIL[m]); $('dk').textContent = fmt(lost) + ' kWh'; $('dq').textContent = fmt(lost * MDAYS[m]) + ' kWh';
  $('dv').textContent = iqd(lost * MDAYS[m] * st.tar); paintOverlay(); }
const sprayN = MOBILE ? 600 : 1200, sprayPos = new Float32Array(sprayN * 3), sprayVel = new Float32Array(sprayN * 3);
const sprayGeo = new THREE.BufferGeometry(); sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({ color: 0xcfe8ff, size: 0.06, transparent: true, opacity: 0.85, depthWrite: false })); spray.visible = false; scene.add(spray);
const orderX = Array.from({ length: NM }, (_, i) => i).sort((a, b) => MODC[a].dot(AX) - MODC[b].dot(AX)); const xs = orderX.map(i => MODC[i].dot(AX));
function startClean() { modDust.fill(1); st.clean = { t: 0, d: 9 }; spray.visible = true; }
function stepClean(dt) { if (!st.clean) return; const c = st.clean; c.t += dt; const k = Math.min(1, c.t / c.d), front = xs[0] - 1 + (xs[xs.length - 1] - xs[0] + 2) * k;
  orderX.forEach((m, j) => { if (xs[j] < front) modDust[m] = Math.max(0, modDust[m] - dt * 3); });
  const act = orderX.filter((m, j) => Math.abs(xs[j] - front) < 1.0);
  for (let i = 0; i < sprayN; i++) { if (sprayVel[i * 3 + 1] < -2.5 || sprayPos[i * 3 + 1] === 0) { if (act.length) { const m = act[(Math.random() * act.length) | 0], p = MODC[m];
        sprayPos.set([p.x + (Math.random() - 0.5) * 1.0, p.y + 0.7 + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 1.8], i * 3); sprayVel.set([(Math.random() - 0.5) * 0.8, 1 + Math.random(), (Math.random() - 0.5) * 0.8], i * 3); } else sprayPos[i * 3 + 1] = -50; }
    sprayVel[i * 3 + 1] -= 9.8 * dt; for (let a = 0; a < 3; a++) sprayPos[i * 3 + a] += sprayVel[i * 3 + a] * dt; }
  sprayGeo.attributes.position.needsUpdate = true; paintOverlay();
  if (k >= 1) { st.clean = null; spray.visible = false; st.ddays = 0; $('dd').value = 0; modDust.fill(1); updateDust(); } }

// ---------------- cameras ----------------
const UP = v => new THREE.Vector3(0, v, 0), K = () => THREE.MathUtils.clamp(Math.sqrt(1.6 / (innerWidth / innerHeight)), 1, 2.1);
const back = (p, t, k) => [t.clone().addScaledVector(p.clone().sub(t), k), t];   // move the camera back along its line of sight
const presets = {
  overview: () => back(RC.clone().addScaledVector(FWD, 40).addScaledVector(XM, -28).add(UP(24)), RC.clone().add(UP(1)), Math.pow(K(), 0.75)),
  top: () => [RC.clone().add(new THREE.Vector3(0, 62 * K(), 0.01)), RC.clone()],
  rows: () => back(ARRC[ROWV].clone().addScaledVector(FWD, 15).addScaledVector(AX, -15).add(UP(9)), ARRC[ROWV].clone().addScaledVector(FWD, -4), Math.pow(K(), 0.7)),
  room: () => back(ROOMC.clone().addScaledVector(YM, 17).addScaledVector(XM, -13).add(UP(8)), ROOMC.clone().add(UP(2)), Math.pow(K(), 0.7)),
  under: () => [at(1.2, 24.2, ROOFY + 1.7), at(20, 26, ROOFY + 2.4)],
  street: () => { const [p, t] = back(at(-22, -32, 1.7), at(13, 4, 12.5), Math.pow(K(), 0.8)); p.y = 1.7; return [p, t]; },
  frame: () => [FR.clone().addScaledVector(AX, -5.5).addScaledVector(FWD, 3.2).setY(ROOFY + 2.0), FR.clone().addScaledVector(AX, 1.2).setY(ROOFY + 1.6)],
  side: () => back(RC.clone().addScaledVector(XM, -62).add(UP(2.6)), RC.clone().add(UP(2.6)), K()),
  sunview: () => { const d = SUN.alt > 2 ? SUN.dir : sunPos(st.day, 12).dir; return [RC.clone().addScaledVector(d, 80), RC.clone()]; }
};
let anim = null, tour = null;
function flyTo(p, t, d = 2.2) { tour = null; anim = { p0: camera.position.clone(), t0: controls.target.clone(), p1: p, t1: t, s: performance.now(), d: d * 1000 }; }
function setCam(name, instant) { const [p, t] = presets[name](); if (instant) { anim = null; camera.position.copy(p); controls.target.copy(t); } else flyTo(p, t); document.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('on', b.dataset.cam === name)); }
function startTour() { const keys = ['overview', 'rows', 'frame', 'under', 'room', 'street', 'overview'].map(k => presets[k]());
  tour = { pc: new THREE.CatmullRomCurve3(keys.map(k => k[0])), tc: new THREE.CatmullRomCurve3(keys.map(k => k[1])), s: performance.now(), d: 42000 }; }

// ---------------- modes ----------------
function setMode(m) { st.mode = m;
  document.querySelectorAll('#modes button[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  document.querySelectorAll('.pane').forEach(p => p.hidden = p.dataset.pane !== m);
  labelGroups.detail = m === 'struct' && $('labelsT').classList.contains('on'); labelGroups.arr = labelGroups.bld = m !== 'struct'; setXray(m === 'struct' && st.xray);
  if (m === 'shade' && !st.shYear) { syncDay(+$('day2').value); syncHour(+$('hour2').value); }
  if (m === 'energy' || m === 'gen') updateEnergy(); if (m === 'cmp') setCam('top'); if (m === 'dust') updateDust(); if (m === 'struct') setCam('frame'); if (m === 'shade') setCam('top');
  $('side').scrollTop = 0; paintOverlay(); }
function setXray(on) { [...G.pv.children].forEach(c => { if (c !== overlay) c.visible = !on; }); }

// ---------------- UI ----------------
document.querySelectorAll('#modes button[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => setCam(b.dataset.cam)));
function syncDay(v) { st.day = +v; $('day').value = st.day; $('day2').value = st.day; updateSun(); if (st.mode === 'energy') updateEnergy(); if (st.mode === 'dust') updateDust(); }
function syncHour(v) { st.hour = +v; $('hour').value = st.hour; $('hour2').value = st.hour; updateSun(); }
['day','day2'].forEach(id => $(id).addEventListener('input', e => syncDay(e.target.value)));
['hour','hour2'].forEach(id => $(id).addEventListener('input', e => { setPlay(false); syncHour(e.target.value); }));
function setPlay(on) { st.playing = on; ['play', 'play2'].forEach(id => $(id).textContent = on ? '❚❚ Pause' : '▶ Play day'); if (on && st.hour > 19.8) st.hour = 4.5; }
$('play').addEventListener('click', () => setPlay(!st.playing)); $('play2').addEventListener('click', () => setPlay(!st.playing));
$('d21').addEventListener('click', () => syncDay(355)); $('j21').addEventListener('click', () => syncDay(172)); $('m21').addEventListener('click', () => syncDay(80));
$('shDec').addEventListener('click', () => { setPlay(false); syncDay(355); syncHour(9); });
$('shLive').addEventListener('click', () => { st.shYear = false; $('shLive').classList.add('on'); $('shYear').classList.remove('on'); paintOverlay(); });
$('shYear').addEventListener('click', () => { st.shYear = true; $('shYear').classList.add('on'); $('shLive').classList.remove('on'); paintOverlay(); });
let tmr = null; const later = f => { clearTimeout(tmr); tmr = setTimeout(f, 60); };
$('cons').addEventListener('input', e => { st.cons = +e.target.value; $('consv').textContent = fmt(st.cons) + ' kWh'; later(updateEnergy); });
$('tar').addEventListener('input', e => { st.tar = +e.target.value; later(updateEnergy); });
[['out', 'out'], ['ost', 'ost'], ['gkva', 'gkva'], ['fuel', 'fuel']].forEach(([id, key]) => $(id).addEventListener('input', e => { st[key] = +e.target.value; later(updateEnergy); }));
$('dd').addEventListener('input', e => { st.ddays = +e.target.value; modDust.fill(1); updateDust(); });
$('clean').addEventListener('click', startClean); $('dustOff').addEventListener('click', () => { st.dustOn = !st.dustOn; $('dustOff').textContent = st.dustOn ? 'Hide dust' : 'Show dust'; paintOverlay(); });
$('xray').addEventListener('click', () => { st.xray = !st.xray; $('xray').classList.toggle('on', st.xray); setXray(st.xray); });
$('labelsT').addEventListener('click', () => { const on = !$('labelsT').classList.contains('on'); $('labelsT').classList.toggle('on', on); labelGroups.detail = on && st.mode === 'struct'; });
$('bldT').addEventListener('click', () => { st.bldOn = !st.bldOn; G.bld.visible = st.bldOn; $('bldT').textContent = st.bldOn ? 'Hide building' : 'Show building'; });
$('snap').addEventListener('click', () => { frame(0); try { const a = document.createElement('a'); a.href = renderer.domElement.toDataURL('image/png'); a.download = 'BestMed_PV_' + dayName(st.day).replace(' ', '') + '_' + tName(st.hour).replace(':', '') + '.png'; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { toast('Could not save the image on this device.'); } });
$('tour').addEventListener('click', startTour);
$('fs').addEventListener('click', () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); else toast('On iPhone: Share → Add to Home Screen for full screen.', 3000); });
$('bPanel').addEventListener('click', () => { $('side').classList.toggle('min'); $('bPanel').textContent = $('side').classList.contains('min') ? 'Show panel ▴' : 'Hide panel ▾'; resize(); });
$('lgS').src = TX.soe;
function resize() { camera.aspect = innerWidth / innerHeight;
  // on phones the panel covers the bottom of the screen: shift the view up so the model sits in the free part
  const narrow = innerWidth <= 900 && !(innerHeight <= 500 && innerWidth > innerHeight), min = $('side').classList.contains('min');
  if (narrow && !min && !STILL) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.2, innerWidth, innerHeight); else camera.clearViewOffset();
  camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); if (composer) composer.setSize(innerWidth, innerHeight); setFXAA(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));

// ---------------- loop ----------------
const clock = new THREE.Clock(); const cmpR = $('cmpR');
function frame(dt) { controls.update(); placeSunLight(); stepClean(dt);
  const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z); cmpR.setAttribute('transform', `rotate(${(-az / D2R + 180).toFixed(1)})`);
  composer ? composer.render() : renderer.render(scene, camera); updateLabels(); }
function loop() { requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), 0.1);
  if (st.playing) { st.hour += dt * 0.45; if (st.hour > 20) st.hour = 4.5; $('hour').value = st.hour; $('hour2').value = st.hour; updateSun(); }
  if (tour) { const k = (performance.now() - tour.s) / tour.d; if (k >= 1) tour = null; else { const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; camera.position.copy(tour.pc.getPoint(e)); controls.target.copy(tour.tc.getPoint(e)); } }
  else if (anim) { const k = Math.min(1, (performance.now() - anim.s) / anim.d), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.t0, anim.t1, e); if (k === 1) anim = null; }
  frame(dt); }
resize();
const [p0, t0] = presets.overview(); camera.position.copy(p0); controls.target.copy(t0);
updateEnergy(); updateSun();
{ const q = new URLSearchParams(location.search); if (q.get('day')) syncDay(+q.get('day')); if (q.get('hour')) syncHour(+q.get('hour')); if (q.get('mode') && document.querySelector('[data-pane="' + q.get('mode') + '"]')) setMode(q.get('mode')); }
$('load').remove(); if (!STILL) loop();
window.SIM = { st, setMode, setCam, presets, camera, controls, scene, updateSun, updateEnergy, syncDay, syncHour, frame: () => frame(0.016), RES: () => RES, DSP: () => DSP, at, FWD, XM, YM, ARRC, LOAD: () => LOAD };
})();
