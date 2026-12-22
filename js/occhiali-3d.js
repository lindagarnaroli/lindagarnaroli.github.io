/* LGA · modello 3D degli occhiali Kapriol
   - trascina per ruotare
   - Esplodi / Ricomponi: separa i pezzi
   - Chiudi / Apri stanghette
   - colori delle stanghette
   - ingrandisci / rimpicciolisci (pulsanti, pinch o ctrl + rotella)
   - Provali sul viso: con la fotocamera, solo quando l'utente la accende, con il riconoscimento del volto di MediaPipe
     (le immagini restano sul dispositivo, nulla viene inviato) */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODELLO = 'assets/models/occhiali-kapriol.glb';
const COLORI = {
  originale: { stanghette: 0x1c1c1e, snodo: 0xe8732a },
  salvia:    { stanghette: 0x7d9a5a, snodo: 0x1c1c1e },
  cipria:    { stanghette: 0xd98a80, snodo: 0x1c1c1e },
  cielo:     { stanghette: 0x5f93ab, snodo: 0x1c1c1e },
  senape:    { stanghette: 0xd9a93a, snodo: 0x1c1c1e },
};
// cerniere delle stanghette (metri, coordinate del modello: il davanti guarda verso -z)
const CERNIERA = { x: 0.07, y: 0.012, z: -0.036 };
const PIEGA = THREE.MathUtils.degToRad(84);

let coloreAttivo = 'originale';
const modelliAttivi = new Set();   // tutti i modelli caricati (vista 3D e prova sul viso)
const loader = new GLTFLoader();
let gltfPromise = null;
function caricaModello() {
  if (!gltfPromise) gltfPromise = new Promise((ok, ko) => loader.load(MODELLO, ok, undefined, ko));
  return gltfPromise.then((g) => {
    const m = g.scene.clone(true);
    m.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); });
    modelliAttivi.add(m);
    applicaColore(m, coloreAttivo);
    return m;
  });
}
function applicaColore(modello, nome) {
  const c = COLORI[nome];
  modello.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === 'stanghette nere') o.material.color.setHex(c.stanghette);
    if (o.material.name === 'snodo arancione') o.material.color.setHex(c.snodo);
  });
}

/* Per ogni pezzo: direzione di esplosione e, per stanghette e snodi, la cerniera attorno a cui piegare */
function preparaPezzi(modello) {
  const pezzi = [];
  modello.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
    const s = o.geometry.boundingBox.getSize(new THREE.Vector3());
    const lato = Math.sign(c.x) || 1;
    const lente = s.x > 0.05 && s.x < 0.07;
    const stanghetta = o.name.startsWith('STANGHETTE');
    const snodo = o.name.startsWith('prima parte');
    const dir = new THREE.Vector3();
    if (lente) dir.set(0.018 * lato, 0.004, -0.075);
    else if (stanghetta) dir.set(0.075 * lato, 0, 0.06);
    else if (snodo) dir.set(0.05 * lato, 0.012, 0.02);
    else if (s.x < 0.01) dir.set(0.03 * lato, 0.022, 0);
    pezzi.push({
      o, dir,
      piega: stanghetta || snodo,
      perno: new THREE.Vector3(CERNIERA.x * lato, CERNIERA.y, CERNIERA.z),
      angolo: -PIEGA * lato,
    });
  });
  return pezzi;
}
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _asseY = new THREE.Vector3(0, 1, 0);
function posaPezzi(pezzi, esplosione, piega) {
  for (const p of pezzi) {
    if (p.piega) {
      _q.setFromAxisAngle(_asseY, p.angolo * piega);
      _v.copy(p.perno).negate().applyQuaternion(_q).add(p.perno);   // rotazione attorno alla cerniera
      p.o.quaternion.copy(_q);
      p.o.position.copy(_v);
    } else {
      p.o.quaternion.identity();
      p.o.position.set(0, 0, 0);
    }
    p.o.position.addScaledVector(p.dir, esplosione);
  }
}
const morbido = (t) => t * t * (3 - 2 * t);

function nuovoRenderer() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  return r;
}
function nuovaScena(renderer) {
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const luce = new THREE.DirectionalLight(0xffffff, 1.2);
  luce.position.set(-1, 2, -2);
  scene.add(luce);
  return scene;
}

/* ------------------------------------------------------------------ vista 3D */
document.querySelectorAll('[data-modello]').forEach((box) => {
  const barra = document.querySelector('[data-barra-3d]');
  const renderer = nuovoRenderer();
  renderer.domElement.className = 'viewer-canvas';
  box.prepend(renderer.domElement);
  const scene = nuovaScena(renderer);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 0.28;
  controls.maxDistance = 1.1;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;
  renderer.domElement.style.touchAction = 'pan-y';
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  // la rotella da sola fa scorrere la pagina; ctrl + rotella (o pinch sul trackpad) ingrandisce
  box.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopPropagation(); }, { capture: true });

  const theta = THREE.MathUtils.degToRad(155), phi = THREE.MathUtils.degToRad(72);
  camera.position.set(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)).multiplyScalar(0.5);
  controls.target.set(0, 0, -0.01);

  let pezzi = [];
  const stato = { esplosione: 0, esplosioneMeta: 0, piega: 0, piegaMeta: 0, distanza: 0.62 };
  caricaModello().then((m) => { scene.add(m); pezzi = preparaPezzi(m); box.classList.add('pronto'); });

  const btn = (nome) => barra && barra.querySelector(`[data-azione="${nome}"]`);
  const aggiornaEtichette = () => {
    btn('esplodi').textContent = stato.esplosioneMeta ? 'Ricomponi' : 'Esplodi';
    btn('esplodi').setAttribute('aria-pressed', String(!!stato.esplosioneMeta));
    btn('stanghette').textContent = stato.piegaMeta ? 'Apri stanghette' : 'Chiudi stanghette';
    btn('stanghette').setAttribute('aria-pressed', String(!!stato.piegaMeta));
  };
  if (barra) {
    btn('esplodi').addEventListener('click', () => {
      stato.esplosioneMeta = stato.esplosioneMeta ? 0 : 1;
      if (stato.esplosioneMeta) stato.piegaMeta = 0;           // per esplodere apre le stanghette
      aggiornaEtichette();
    });
    btn('stanghette').addEventListener('click', () => {
      stato.piegaMeta = stato.piegaMeta ? 0 : 1;
      if (stato.piegaMeta) stato.esplosioneMeta = 0;           // per chiudere ricompone
      aggiornaEtichette();
    });
    const zoom = (f) => {
      controls.autoRotate = false;
      const d = camera.position.distanceTo(controls.target);
      const nd = THREE.MathUtils.clamp(d * f, controls.minDistance, controls.maxDistance);
      camera.position.sub(controls.target).setLength(nd).add(controls.target);
    };
    btn('ingrandisci').addEventListener('click', () => zoom(0.8));
    btn('rimpicciolisci').addEventListener('click', () => zoom(1.25));
    barra.querySelectorAll('[data-colore]').forEach((b) => b.addEventListener('click', () => {
      coloreAttivo = b.dataset.colore;
      modelliAttivi.forEach((m) => applicaColore(m, coloreAttivo));
      barra.querySelectorAll('[data-colore]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    aggiornaEtichette();
  }

  function adatta() {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1.2 ? 42 : 30;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(adatta).observe(box);
  adatta();
  let visibile = true;
  new IntersectionObserver((e) => { visibile = e[0].isIntersecting; }).observe(box);

  renderer.setAnimationLoop(() => {
    if (!visibile) return;
    stato.esplosione += (stato.esplosioneMeta - stato.esplosione) * 0.08;
    stato.piega += (stato.piegaMeta - stato.piega) * 0.08;
    posaPezzi(pezzi, morbido(stato.esplosione), morbido(stato.piega));
    controls.update();
    renderer.render(scene, camera);
  });
});

/* ------------------------------------------------------------------ prova sul viso */
const prova = document.getElementById('prova-occhiali');
if (prova) {
  const area = prova.querySelector('[data-area]');
  const video = prova.querySelector('video');
  const messaggio = prova.querySelector('[data-messaggio]');
  const intro = prova.querySelector('[data-intro]');
  const btnCamera = prova.querySelector('[data-camera]');
  const renderer = nuovoRenderer();
  renderer.domElement.className = 'prova-canvas';
  area.appendChild(renderer.domElement);
  const scene = nuovaScena(renderer);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 20);
  let occhiali = null, landmarker = null, stream = null, modo = null, ultimoTempo = -1;

  // un "volto" invisibile che nasconde le stanghette dietro la testa
  const testa = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ colorWrite: false }));
  testa.scale.set(0.072, 0.1, 0.1);
  testa.position.set(0, -0.02, -0.07);
  testa.renderOrder = -1;
  const supporto = new THREE.Group();      // segue il volto
  supporto.add(testa);
  scene.add(supporto);

  caricaModello().then((m) => {
    occhiali = m;
    posaPezzi(preparaPezzi(m), 0, 0);
    supporto.add(m);
    supporto.visible = false;
  });

  const scrivi = (t) => { messaggio.textContent = t; messaggio.hidden = !t; };

  async function preparaLandmarker(runningMode) {
    if (!landmarker) {
      scrivi('Carico il riconoscimento del volto…');
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      landmarker = await vision.FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: 'GPU' },
        runningMode, numFaces: 1, outputFacialTransformationMatrixes: true,
      });
    } else if (landmarker.__modo !== runningMode) {
      await landmarker.setOptions({ runningMode });
    }
    landmarker.__modo = runningMode;
  }

  function dimensiona(w, h) {
    const box = area.getBoundingClientRect();
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height;
    camera.updateProjectionMatrix();
    return { w, h };
  }

  // converte un punto del volto (coordinate 0..1 dell'immagine) in un punto 3D a profondità D
  const D = 1;
  function punto(lm, sorgente) {
    // l'immagine riempie l'area con object-fit: cover: ricalcolo le coordinate visibili
    const box = area.getBoundingClientRect();
    const sw = sorgente.w, sh = sorgente.h;
    const s = Math.max(box.width / sw, box.height / sh);
    const px = (lm.x * sw * s - (sw * s - box.width) / 2) / box.width;
    const py = (lm.y * sh * s - (sh * s - box.height) / 2) / box.height;
    const ndc = new THREE.Vector3(px * 2 - 1, -(py * 2 - 1), 0.5).unproject(camera);
    return ndc.sub(camera.position).normalize().multiplyScalar(D / Math.cos(0)).add(camera.position);
  }

  const _m = new THREE.Matrix4();
  // regolazioni scelte dall'utente, ricordate per la volta successiva
  const BASE = { orizzontale: 0, altezza: 0, profondita: 0, larghezza: 100, inclinazione: 0 };
  let regola = Object.assign({}, BASE);
  try { Object.assign(regola, JSON.parse(localStorage.getItem('lga-occhiali-regola') || '{}')); } catch (e) {}
  const cursori = prova.querySelectorAll('[data-regola]');
  const mostraValori = () => cursori.forEach((c) => {
    c.value = regola[c.dataset.regola];
    const out = prova.querySelector(`[data-valore="${c.dataset.regola}"]`);
    if (out) out.textContent = c.dataset.regola === 'larghezza' ? regola.larghezza + '%' : (regola[c.dataset.regola] > 0 ? '+' : '') + regola[c.dataset.regola] + (c.dataset.regola === 'inclinazione' ? '°' : ' mm');
  });
  cursori.forEach((c) => c.addEventListener('input', () => {
    regola[c.dataset.regola] = Number(c.value);
    localStorage.setItem('lga-occhiali-regola', JSON.stringify(regola));
    mostraValori();
  }));
  const ripristina = prova.querySelector('[data-ripristina]');
  if (ripristina) ripristina.addEventListener('click', () => {
    regola = Object.assign({}, BASE);
    localStorage.removeItem('lga-occhiali-regola');
    mostraValori();
  });
  mostraValori();

  function posiziona(risultato, sorgente) {
    if (!occhiali || !risultato.faceLandmarks || !risultato.faceLandmarks.length) { supporto.visible = false; return false; }
    const lm = risultato.faceLandmarks[0];
    const centro = punto(lm[168], sorgente);       // radice del naso, tra gli occhi
    const sx = punto(lm[234], sorgente), dx = punto(lm[454], sorgente);   // lati del viso
    const larghezza = sx.distanceTo(dx);
    const scala = (larghezza * 1.02) / 0.146 * (regola.larghezza / 100);   // gli occhiali sono larghi 146 mm
    // rotazione del volto dalla matrice di MediaPipe
    const mat = risultato.facialTransformationMatrixes && risultato.facialTransformationMatrixes[0];
    const q = new THREE.Quaternion();
    if (mat) { _m.fromArray(mat.data); q.setFromRotationMatrix(_m); }
    supporto.quaternion.copy(q);
    // il davanti del modello guarda verso -z: lo giro verso la fotocamera
    occhiali.rotation.set(THREE.MathUtils.degToRad(regola.inclinazione), Math.PI, 0);
    supporto.scale.setScalar(scala);
    // il centro del ponte del modello (z = -0.04 dopo la rotazione diventa +0.04) va sulla radice del naso
    // + le regolazioni dell'utente (in mm): a sinistra/destra (l'immagine è a specchio), più in alto/basso, più avanti/indietro
    const offset = new THREE.Vector3(regola.orizzontale / 1000, 0.014 - regola.altezza / 1000, 0.035 - regola.profondita / 1000).multiplyScalar(scala).applyQuaternion(q);
    supporto.position.copy(centro).sub(offset);
    supporto.visible = true;
    return true;
  }

  function ciclo() {
    if (modo !== 'camera') return;
    if (video.readyState >= 2 && landmarker && video.currentTime !== ultimoTempo) {
      ultimoTempo = video.currentTime;
      const r = landmarker.detectForVideo(video, performance.now());
      const ok = posiziona(r, { w: video.videoWidth, h: video.videoHeight });
      scrivi(ok ? '' : 'Guarda verso la fotocamera');
    }
    renderer.render(scene, camera);
    requestAnimationFrame(ciclo);
  }

  async function avviaCamera() {
    ferma();
    try {
      intro.hidden = true;
      scrivi('Chiedo il permesso di usare la fotocamera…');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      video.srcObject = stream;
      await video.play();
      area.classList.add('specchio');
      intro.hidden = true; video.hidden = false;
      dimensiona(video.videoWidth, video.videoHeight);
      await preparaLandmarker('VIDEO');
      modo = 'camera';
      scrivi('');
      ciclo();
    } catch (e) {
      ferma();
      scrivi('');
      intro.hidden = false;
      intro.querySelector('p').textContent = 'Non riesco ad accedere alla fotocamera. Controlla di aver dato il permesso al browser e riprova.';
    }
  }

  function ferma() {
    modo = null;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    video.srcObject = null;
    video.hidden = true;
    supporto.visible = false;
    renderer.clear();
  }

  new ResizeObserver(() => { if (modo === 'camera') dimensiona(video.videoWidth, video.videoHeight); }).observe(area);

  btnCamera.addEventListener('click', () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) avviaCamera();
    else intro.querySelector('p').textContent = 'Questo browser non permette di usare la fotocamera.';
  });
  prova.addEventListener('hidden.bs.modal', () => {
    ferma(); scrivi(''); intro.hidden = false;
    intro.querySelector('p').innerHTML = 'Accendi la fotocamera e guarda lo schermo:<br>gli occhiali si appoggiano sul tuo viso e seguono i tuoi movimenti.';
  });
}
