import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createRestaurant } from './restaurant.js';

const $ = (id) => document.getElementById(id);
const base = import.meta.env.BASE_URL;
const asset = (path) => new URL(path, new URL(base, location.href)).href;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let config, products, scene, camera, renderer, controls, model, hotspots = [];
let frame = null, flight = null, hovered = null, selected = null, debug = false;
let homePosition, homeTarget, modelSize = 8, pointerStart;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const price = (value) => new Intl.NumberFormat(config.locale, { style: 'currency', currency: config.moneda }).format(value);

// La carta sigue disponible aunque el dispositivo no permita WebGL.
async function readJSON(path) {
  const response = await fetch(asset(path));
  if (!response.ok) throw new Error(`No se pudo leer ${path} (${response.status})`);
  return response.json();
}

async function init() {
  try {
    [config, products] = await Promise.all([readJSON('config.json'), readJSON('products.json')]);
    if (!Array.isArray(products) || !products.every((p) => typeof p.id === 'string' && typeof p.nombre === 'string' && Number.isFinite(p.precio) && typeof p.descripcion === 'string' && typeof p.imagen === 'string' && Array.isArray(p.posicion) && p.posicion.length === 3 && p.posicion.every(Number.isFinite)) || new Set(products.map(p => p.id)).size !== products.length) {
      throw new Error('Revisa products.json: cada producto necesita un id único, nombre, precio numérico, descripcion, imagen y posicion con tres números.');
    }
    debug = new URLSearchParams(location.search).get('debug') === '1' || config.debug === true;
    $('debug').setAttribute('aria-pressed', String(debug));
    createMenu();
  } catch (error) {
    $('loader').hidden = true;
    $('viewer-error').hidden = false;
    $('notice').textContent = error.message;
    console.error(error);
    return;
  }
  try {
    createViewer();
    await loadModel();
    fitCamera();
    createHotspots();
    connectEvents();
    invalidate();
  } catch (error) {
    console.error(error);
    $('viewer-error').hidden = false;
    $('model-status').textContent = 'Carta disponible';
    $('notice').textContent = 'El visor 3D no está disponible. Selecciona cualquier producto de la carta para pedirlo.';
    renderer?.dispose();
    renderer = null;
  } finally {
    $('loader').hidden = true;
  }
}

function createMenu() {
  $('product-count').textContent = `${products.length} platos para descubrir`;
  for (const product of products) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'menu-product';
    button.dataset.id = product.id;
    button.setAttribute('aria-pressed', 'false');
    const image = document.createElement('img');
    image.src = asset(product.imagen);
    image.alt = product.nombre;
    const details = document.createElement('span');
    const category = document.createElement('small');
    category.textContent = product.categoria || 'FAVORITO DE LA CASA';
    const name = document.createElement('strong');
    name.textContent = product.nombre;
    const cost = document.createElement('span');
    cost.className = 'price';
    cost.textContent = price(product.precio);
    details.append(category, name, cost);
    const plus = document.createElement('span');
    plus.className = 'plus';
    plus.textContent = '+';
    plus.setAttribute('aria-hidden', 'true');
    button.append(image, details, plus);
    button.addEventListener('click', () => selectProduct(product));
    $('product-list').append(button);
  }
  $('close-card').addEventListener('click', closeCard);
  $('whatsapp').addEventListener('click', (event) => {
    if ($('whatsapp').getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeCard(); });
}

function selectProduct(product) {
  selected = product;
  $('welcome-card').hidden = true;
  $('product-card').hidden = false;
  $('card-image').src = asset(product.imagen);
  $('card-image').alt = product.nombre;
  $('card-name').textContent = product.nombre;
  $('card-category').textContent = product.categoria || 'FAVORITO DE LA CASA';
  $('card-description').textContent = product.descripcion;
  $('card-price').textContent = price(product.precio);
  // Usa código de país y solo dígitos; nunca se inventa un número de destino.
  const number = String(config.whatsapp || '').replace(/[\s+()-]/g, '');
  const validNumber = /^[1-9]\d{7,14}$/.test(number);
  const link = $('whatsapp');
  link.setAttribute('aria-disabled', String(!validNumber));
  if (validNumber) {
    const message = `¡Hola! Vi su restaurante en 3D y quisiera pedir: ${product.nombre} (${price(product.precio)}). ¿Está disponible?`;
    link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    link.textContent = 'Pedir por WhatsApp';
    $('order-note').textContent = 'Tu pedido se coordina directamente con el local.';
  } else {
    link.removeAttribute('href');
    link.textContent = 'WhatsApp pendiente de configurar';
    $('order-note').textContent = 'Este restaurante es una demo de GUHUB. Aún no recibe pedidos.';
  }
  document.querySelectorAll('.menu-product').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === product.id)));
  updateHotspots();
  if (renderer && homePosition) {
    const target = new THREE.Vector3(...product.posicion);
    const direction = homePosition.clone().sub(homeTarget).normalize();
    flyTo(target.clone().addScaledVector(direction, Math.max(modelSize * 0.3, controls.minDistance * 1.2)), target);
  }
  if (matchMedia('(max-width: 700px)').matches) $('product-card').scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'nearest' });
}

function closeCard() {
  selected = null;
  $('product-card').hidden = true;
  $('welcome-card').hidden = false;
  document.querySelectorAll('.menu-product').forEach(button => button.setAttribute('aria-pressed', 'false'));
  updateHotspots();
}

function createViewer() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#eaf0f6');
  camera = new THREE.PerspectiveCamera(40, 1, 0.01, 1000);
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
  renderer.domElement.setAttribute('aria-label', 'Local en 3D. Arrastra para girar y usa la rueda o dos dedos para acercarte. Los productos también están en la carta.');
  renderer.domElement.tabIndex = 0;
  $('canvas-host').append(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8499ad', 2.6));
  const sun = new THREE.DirectionalLight('#fff2df', 3.3);
  sun.position.set(-4, 9, 7);
  scene.add(sun);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI * 0.12;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.addEventListener('change', invalidate);
  controls.addEventListener('start', () => { flight = null; controls.enableDamping = true; invalidate(); });
  new ResizeObserver(resize).observe($('canvas-host'));
  resize();
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    $('viewer-error').hidden = false;
    $('notice').textContent = 'Se perdió el contexto gráfico. Recarga la página para volver al recorrido.';
  });
}

async function loadModel() {
  const draco = new DRACOLoader();
  draco.setDecoderPath(asset('draco/'));
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  try {
    const gltf = await loader.loadAsync(asset(config.modelo || 'local.glb'), (event) => {
      // Sin Content-Length no es posible calcular un porcentaje honesto.
      if (event.total > 0) {
        const percent = Math.round(event.loaded / event.total * 100);
        $('progress').value = percent;
        $('load-label').textContent = `Cargando el local… ${percent}%`;
      } else {
        $('progress').removeAttribute('value');
        $('load-label').textContent = `Cargando el local… ${(event.loaded / 1048576).toFixed(1)} MB`;
      }
    });
    model = gltf.scene;
    // Conserva escala, origen y ejes: las coordenadas de debug son del mundo.
    scene.add(model);
    $('model-status').textContent = 'Tu local · Vista interactiva';
    $('notice').textContent = '';
  } catch (error) {
    console.info('No hay local.glb; se muestra el restaurante 3D incluido.', error);
    model = createRestaurant();
    scene.add(model);
    $('model-status').textContent = 'El Rocoto · Vista interactiva';
    $('notice').textContent = '';
  } finally {
    draco.dispose();
  }
}

function fitCamera() {
  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) throw new Error('El modelo no contiene geometría visible.');
  const size = bounds.getSize(new THREE.Vector3());
  modelSize = Math.max(size.x, size.y, size.z, .01);
  homeTarget = bounds.getCenter(new THREE.Vector3());
  const distance = modelSize / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.35 / Math.min(camera.aspect, 1);
  homePosition = homeTarget.clone().add(new THREE.Vector3(1, .83, 1.35).normalize().multiplyScalar(distance));
  camera.near = modelSize / 1000;
  camera.far = Math.max(distance * 8, modelSize * 100);
  camera.updateProjectionMatrix();
  controls.minDistance = modelSize * .12;
  controls.maxDistance = distance * 1.6;
  camera.position.copy(homePosition);
  controls.target.copy(homeTarget);
  controls.update();
}

function createHotspots() {
  const geometry = new THREE.SphereGeometry(modelSize * .019, 16, 12);
  products.forEach(product => {
    const dot = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#00b4d8', depthTest: false }));
    dot.position.set(...product.posicion);
    dot.renderOrder = 2;
    dot.userData.product = product;
    const ring = new THREE.Mesh(new THREE.SphereGeometry(modelSize * .027, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthTest: false, depthWrite: false }));
    dot.add(ring);
    scene.add(dot); hotspots.push(dot);
  });
}

function updateHotspots() {
  hotspots.forEach(dot => {
    const active = dot === hovered || selected?.id === dot.userData.product.id;
    dot.scale.setScalar(active ? 1.3 : 1);
    dot.material.color.set(active ? '#1a365d' : '#00b4d8');
  });
  invalidate();
}

function resize() {
  if (!renderer) return;
  const { width, height } = $('canvas-host').getBoundingClientRect();
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  invalidate();
}

// Solo se programa un fotograma: el render se detiene al terminar la inercia.
function invalidate() { if (renderer && frame === null) frame = requestAnimationFrame(render); }
function render(time) {
  frame = null;
  if (!renderer || document.hidden) return;
  if (flight) {
    const t = Math.min((time - flight.start) / flight.duration, 1);
    const eased = 1 - (1 - t) ** 3;
    camera.position.lerpVectors(flight.from, flight.to, eased);
    controls.target.lerpVectors(flight.targetFrom, flight.targetTo, eased);
    if (t === 1) { flight = null; controls.enableDamping = true; }
  }
  const changed = controls.update();
  renderer.render(scene, camera);
  if (flight || changed) invalidate();
}

function flyTo(position, target) {
  // Elimina la inercia anterior antes de empezar un vuelo nuevo.
  controls.enableDamping = false;
  controls.update();
  flight = { from: camera.position.clone(), to: position, targetFrom: controls.target.clone(), targetTo: target, start: performance.now(), duration: reduceMotion ? 1 : 950 };
  invalidate();
}

function rayFromEvent(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
}

function connectEvents() {
  const canvas = renderer.domElement;
  // Ignora clics al terminar arrastres, incluidos gestos con varios dedos.
  const pointers = new Set();
  canvas.addEventListener('pointerdown', event => {
    pointers.add(event.pointerId);
    if (pointers.size === 1) pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
    else pointerStart = null;
  });
  canvas.addEventListener('pointermove', event => {
    if (pointerStart && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) pointerStart.dragged = true;
    if (event.pointerType === 'touch') return;
    rayFromEvent(event);
    const hit = raycaster.intersectObjects(hotspots, false)[0]?.object || null;
    if (hovered !== hit) { hovered = hit; updateHotspots(); }
    canvas.style.cursor = hit ? 'pointer' : debug ? 'crosshair' : 'grab';
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; updateHotspots(); });
  canvas.addEventListener('pointercancel', event => { pointers.delete(event.pointerId); pointerStart = null; });
  canvas.addEventListener('pointerup', event => {
    pointers.delete(event.pointerId);
    const start = pointerStart; pointerStart = null;
    if (!start || start.id !== event.pointerId || start.dragged) return;
    rayFromEvent(event);
    if (debug) {
      // Posición mundial: copia directamente este arreglo a products.json.
      const hit = raycaster.intersectObject(model, true)[0];
      if (hit) {
        const coordinates = hit.point.toArray().map(value => Number(value.toFixed(3)));
        console.log('posicion:', JSON.stringify(coordinates));
        $('notice').textContent = `Posición: [${coordinates.join(', ')}]. Copia estas coordenadas a products.json. Sube ligeramente Y si quieres que el punto flote.`;
      }
      return;
    }
    const hit = raycaster.intersectObjects(hotspots, false)[0];
    if (hit) selectProduct(hit.object.userData.product);
  });
  $('overview').addEventListener('click', () => { closeCard(); flyTo(homePosition, homeTarget); });
  $('debug').addEventListener('click', () => {
    debug = !debug;
    $('debug').setAttribute('aria-pressed', String(debug));
    canvas.style.cursor = debug ? 'crosshair' : 'grab';
    $('notice').textContent = debug ? 'Debug activo: haz clic sobre el modelo. Las coordenadas aparecerán aquí y en la consola.' : '';
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) invalidate(); });
}

init();
