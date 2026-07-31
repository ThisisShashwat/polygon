import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000,);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#bg'), antialias: true,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

const starGeometry = new THREE.SphereGeometry(0.25, 24, 24);
const starMaterial = new THREE.MeshBasicMaterial({color: 0xffffff});

function addStar() {
    const star = new THREE.Mesh(starGeometry, starMaterial);
    const [x, y, z] = Array(3)
        .fill()
        .map(() => THREE.MathUtils.randFloatSpread(200));

    star.position.set(x, y, z);
    scene.add(star);
}

Array(200).fill().forEach(addStar);

const loader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

const pokemon = [{
    id: 'bellsprout',
    name: 'Bellsprout',
    type: 'Grass / Poison',
    stats: 'HP 50  ATK 75  DEF 35',
    model: 'pokemon/Bellsprout.glb',
}, {
    id: 'charmander', name: 'Charmander', type: 'Fire', stats: 'HP 39  ATK 52  DEF 43', model: 'pokemon/Charmander.glb',
}, {
    id: 'eevee', name: 'Eevee', type: 'Normal', stats: 'HP 55  ATK 55  DEF 50', model: 'pokemon/Eevee.glb',
}, {
    id: 'haunter',
    name: 'Haunter',
    type: 'Ghost / Poison',
    stats: 'HP 45  ATK 50  DEF 45',
    model: 'pokemon/Haunter.glb',
}, {
    id: 'jigglypuff',
    name: 'Jigglypuff',
    type: 'Normal / Fairy',
    stats: 'HP 115  ATK 45  DEF 20',
    model: 'pokemon/Jigglypuff.glb',
}, {
    id: 'magnemite',
    name: 'Magnemite',
    type: 'Electric / Steel',
    stats: 'HP 25  ATK 35  DEF 70',
    model: 'pokemon/Magnemite.glb',
}, {
    id: 'mew', name: 'Mew', type: 'Psychic', stats: 'HP 100  ATK 100  DEF 100', model: 'pokemon/Mew.glb',
}, {
    id: 'pikachu', name: 'Pikachu', type: 'Electric', stats: 'HP 35  ATK 55  DEF 40', model: 'pokemon/Pikachu.glb',
}, {
    id: 'snorlax', name: 'Snorlax', type: 'Normal', stats: 'HP 160  ATK 110  DEF 65', model: 'pokemon/Snorlax.glb',
}, {
    id: 'squirtle', name: 'Squirtle', type: 'Water', stats: 'HP 44  ATK 48  DEF 65', model: 'pokemon/Squirtle.glb',
},];


function normalizeAndCenter(model, targetSize) {
    model.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);

    if (maxDimension === 0) return;

    const scale = targetSize / maxDimension;
    model.scale.setScalar(scale);

    model.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = scaledBox.getCenter(new THREE.Vector3());

    model.position.sub(center);
}


let welcomeModel = null;
let welcomeOpacity = 1;
let welcomeTargetOpacity = 1;
const welcomeMaterials = new Map();

function rememberMaterials(root, materialMap) {
    root.traverse((child) => {
        if (!child.isMesh) return;

        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
            if (!material || materialMap.has(material)) return;

            materialMap.set(material, material.opacity);
            material.transparent = true;
        });
    });
}

function applyOpacity(materialMap, opacity) {
    materialMap.forEach((originalOpacity, material) => {
        material.opacity = originalOpacity * opacity;
        material.depthWrite = opacity > 0.98;
    });
}

loader.load('welcome.glb', (gltf) => {
    welcomeModel = gltf.scene;
    normalizeAndCenter(welcomeModel, 108);
    welcomeModel.rotation.y = Math.PI;
    welcomeModel.position.z -= 18;

    rememberMaterials(welcomeModel, welcomeMaterials);
    scene.add(welcomeModel);
}, undefined, (error) => {
    console.error('Error loading welcome.glb:', error);
});


const POKEDEX_WORLD_X = -16;
const POKEDEX_WORLD_Y = 0;
const POKEDEX_WORLD_Z = -18;
const POKEDEX_WORLD_SCALE = 8.5;

const pokedexRig = new THREE.Group();
pokedexRig.position.set(POKEDEX_WORLD_X, POKEDEX_WORLD_Y, POKEDEX_WORLD_Z);
pokedexRig.scale.setScalar(POKEDEX_WORLD_SCALE);
pokedexRig.visible = false;
scene.add(pokedexRig);

const pokedexMaterials = new Map();

const displayCanvas = document.createElement('canvas');
displayCanvas.width = 1024;
displayCanvas.height = 768;
const displayContext = displayCanvas.getContext('2d');

const displayTexture = new THREE.CanvasTexture(displayCanvas);
displayTexture.colorSpace = THREE.SRGBColorSpace;
displayTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

let activePokemon = pokemon[0];

function drawPokedexScreen() {
    const ctx = displayContext;
    const {width, height} = displayCanvas;

    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#173a3f');
    background.addColorStop(1, '#071518');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);


    ctx.fillStyle = 'rgba(185, 255, 207, 0.055)';
    for (let y = 0; y < height; y += 8) ctx.fillRect(0, y, width, 2);

    ctx.fillStyle = '#b9ffcf';
    ctx.font = 'bold 52px monospace';
    ctx.fillText('POKEDEX', 50, 76);


    const cols = 4;
    const startX = 40;
    const startY = 118;
    const gapX = 15;
    const gapY = 12;
    const cardWidth = (width - startX * 2 - (cols - 1) * gapX) / cols;
    const cardHeight = 55;

    pokemon.forEach((entry, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = startX + col * (cardWidth + gapX);
        const y = startY + row * (cardHeight + gapY);
        const selected = entry.id === activePokemon.id;

        ctx.fillStyle = selected ? '#f8d640' : '#d7e2e5';
        ctx.fillRect(x, y, cardWidth, cardHeight);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, cardWidth, cardHeight);

        ctx.fillStyle = '#111';
        ctx.font = 'bold 18px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(entry.name.toUpperCase(), x + 12, y + cardHeight / 2);
    });

    ctx.fillStyle = '#b9ffcf';
    ctx.font = 'bold 52px monospace';
    ctx.fillText(activePokemon.name.toUpperCase(), 52, 620);
    ctx.font = '30px monospace';
    ctx.fillText(activePokemon.type, 52, 670);
    ctx.fillText(activePokemon.stats, 52, 720);

    displayTexture.needsUpdate = true;
}

drawPokedexScreen();

const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(8.5, 6.5, 0.35), new THREE.MeshStandardMaterial({
    color: 0xc41212, metalness: 0.4, roughness: 0.34,
}),);

const screen = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({
    map: displayTexture,
    emissiveMap: displayTexture,
    emissive: new THREE.Color('#71b98c'),
    roughness: 0.48,
    metalness: 0.08,
}),);
screen.position.z = 0.2;


const glassMaterial = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0.06, depthWrite: false,
});
textureLoader.load('pokedex-screen.png', (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    glassMaterial.map = texture;
    glassMaterial.needsUpdate = true;
}, undefined, () => console.warn('Optional texture not found: textures/pokedex-screen.png'),);

const glassOverlay = new THREE.Mesh(new THREE.PlaneGeometry(7.96, 5.96), glassMaterial);
glassOverlay.position.z = 0.22;

const pokedexScreen = new THREE.Group();
pokedexScreen.position.z = 0.7;
pokedexRig.add(screenFrame, screen, glassOverlay, pokedexScreen);
rememberMaterials(pokedexRig, pokedexMaterials);

let selectedPokemonModel = null;
let pokemonLoadId = 0;

function selectPokemon(entry) {
    activePokemon = entry;
    drawPokedexScreen();

    if (selectedPokemonModel) {
        pokedexScreen.remove(selectedPokemonModel);
        selectedPokemonModel = null;
    }

    const loadId = ++pokemonLoadId;
    loader.load(entry.model, (gltf) => {

        if (loadId !== pokemonLoadId) return;

        selectedPokemonModel = gltf.scene;


        normalizeAndCenter(selectedPokemonModel, 120 / POKEDEX_WORLD_SCALE);


        selectedPokemonModel.position.set(-17, 0, 0);
        selectedPokemonModel.rotation.y = Math.PI + 1;
        pokedexScreen.add(selectedPokemonModel);

        rememberMaterials(selectedPokemonModel, pokedexMaterials);
        applyOpacity(pokedexMaterials, pokedexOpacity);
    }, undefined, (error) => {
        console.error(`Error loading ${entry.model}:`, error);
    });
}

selectPokemon(pokemon[0]);


const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

window.addEventListener('pointerdown', (event) => {
    if (pokedexOpacity < 0.8) return;

    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hit = raycaster.intersectObject(screen, false)[0];
    if (!hit?.uv) return;

    const canvasX = hit.uv.x * displayCanvas.width;
    const canvasY = (1 - hit.uv.y) * displayCanvas.height;
    const cols = 4;
    const startX = 40;
    const startY = 118;
    const gapX = 15;
    const gapY = 12;
    const cardWidth = (displayCanvas.width - startX * 2 - (cols - 1) * gapX) / cols;
    const cardHeight = 55;

    const selectedIndex = pokemon.findIndex((entry, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = startX + col * (cardWidth + gapX);
        const y = startY + row * (cardHeight + gapY);

        return (canvasX >= x && canvasX <= x + cardWidth && canvasY >= y && canvasY <= y + cardHeight);
    });

    if (selectedIndex >= 0) selectPokemon(pokemon[selectedIndex]);
});


const capRig = new THREE.Group();
let capModel = null;

const CAP_DISTANCE = 9;
const CAP_X = -11.5;
const CAP_Y = -0.5;
const CAP_HIDDEN_X = -35;
let capTargetX = CAP_HIDDEN_X;

const capSection = Array.from(document.querySelectorAll('main section'))
    .find((section) => section.querySelector('h1')?.textContent.trim() === 'Pokédex');
const pokedexSection = document.querySelector('#pokedex-section');

loader.load('cap.glb', (gltf) => {
    capModel = gltf.scene;
    normalizeAndCenter(capModel, 10);

    capRig.add(capModel);
    capRig.position.set(CAP_HIDDEN_X, CAP_Y, -CAP_DISTANCE);
    camera.add(capRig);

    updateSceneTargets();
}, undefined, (error) => {
    console.error('Error loading cap.glb:', error);
});


let pokedexTargetOpacity = 0;
let pokedexOpacity = 0;

function clamp01(value) {
    return THREE.MathUtils.clamp(value, 0, 1);
}

function getPokedexSectionAmount() {
    if (!pokedexSection) return 0;

    const rect = pokedexSection.getBoundingClientRect();
    const viewportHeight = window.innerHeight;


    const entering = clamp01((viewportHeight * 0.95 - rect.top) / (viewportHeight * 0.55));
    const leaving = clamp01((viewportHeight * 0.30 - rect.bottom) / (viewportHeight * 0.35));

    return entering * (1 - leaving);
}

function updateSceneTargets() {
    const capRect = capSection?.getBoundingClientRect();
    const capIsVisible = Boolean(capRect) && capRect.top < window.innerHeight * 0.75 && capRect.bottom > window.innerHeight * 0.25;

    capTargetX = capIsVisible ? CAP_X : CAP_HIDDEN_X;
    pokedexTargetOpacity = getPokedexSectionAmount();


    welcomeTargetOpacity = capIsVisible ? 0 : 1 - pokedexTargetOpacity;
}

const INITIAL_CAMERA_Z = 18;
const INITIAL_CAMERA_Y = 20;

camera.position.set(0, INITIAL_CAMERA_Y, INITIAL_CAMERA_Z);


function moveCamera() {
    const scrollTop = document.body.getBoundingClientRect().top;

    camera.position.z = INITIAL_CAMERA_Z + scrollTop * -0.01;
    camera.position.y = INITIAL_CAMERA_Y + scrollTop * 0.005;
    camera.position.x = scrollTop * -0.0002;
    camera.rotation.y = scrollTop * -0.0002;

    updateSceneTargets();
}

window.addEventListener('scroll', moveCamera, {passive: true});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    moveCamera();
});

const clock = new THREE.Clock();

function fadeTowards(currentOpacity, targetOpacity, deltaSeconds) {

    const speed = targetOpacity < currentOpacity ? 30 : 12;
    return THREE.MathUtils.damp(currentOpacity, targetOpacity, speed, deltaSeconds);
}

function animate() {
    const deltaSeconds = Math.min(clock.getDelta(), 0.1);

    welcomeOpacity = fadeTowards(welcomeOpacity, welcomeTargetOpacity, deltaSeconds);
    pokedexOpacity = fadeTowards(pokedexOpacity, pokedexTargetOpacity, deltaSeconds);

    if (welcomeModel) {
        welcomeModel.visible = welcomeOpacity > 0.002;
        welcomeModel.rotation.y = Math.PI + 1 + performance.now() * 0.0003;
        applyOpacity(welcomeMaterials, welcomeOpacity);
    }

    pokedexRig.visible = pokedexOpacity > 0.002;
    applyOpacity(pokedexMaterials, pokedexOpacity);

    if (pokedexOpacity > 0.002 && selectedPokemonModel) {
        selectedPokemonModel.rotation.y += 0.01;
        pokedexRig.rotation.y = Math.sin(performance.now() * 0.0005) * 0.08;
    }

    if (capModel) {
        capRig.position.x += (capTargetX - capRig.position.x) * 0.08;
        capModel.rotation.y += 0.01;
    }

    renderer.render(scene, camera);
}

moveCamera();
renderer.setAnimationLoop(animate);

