import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#bg'),
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

const starGeometry = new THREE.SphereGeometry(0.25, 24, 24);
const starMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

function addStar() {
    const star = new THREE.Mesh(starGeometry, starMaterial);
    const [x, y, z] = Array(3)
        .fill()
        .map(() => THREE.MathUtils.randFloatSpread(200));

    star.position.set(x, y, z);
    scene.add(star);
}

Array(200).fill().forEach(addStar);

const POKEMON_LIST = [
    { name: 'Pikachu', file: 'pokemon/Pikachu.glb' },
    { name: 'Bulbasaur', file: 'pokemon/Bulbasaur.glb' },
    { name: 'Squirtle', file: 'pokemon/Squirtle.glb' }
];

const loader = new GLTFLoader();
const loadedModels = new Map();
let currentActivePokemon = null;
let welcomeModel = null;

function normalizeAndCenter(model, targetScale = 4) {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    const scale = targetScale / maxDim;
    model.scale.set(scale, scale, scale);

    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center.multiplyScalar(scale));
}

loader.load('welcome.glb', (gltf) => {
    welcomeModel = gltf.scene;
    normalizeAndCenter(welcomeModel, 48);

    welcomeModel.rotation.y = Math.PI;
    welcomeModel.position.set(0, 0, 0);
    scene.add(welcomeModel);
}, undefined, (err) => console.error('Error loading welcome.glb:', err));

function setActivePokemon(pokemonName) {
    const pokemonData = POKEMON_LIST.find(p => p.name.toLowerCase() === pokemonName.toLowerCase());
    if (!pokemonData) return;

    if (currentActivePokemon) {
        currentActivePokemon.visible = false;
    }

    if (loadedModels.has(pokemonData.name)) {
        currentActivePokemon = loadedModels.get(pokemonData.name);
        currentActivePokemon.visible = true;
        return;
    }

    loader.load(
        pokemonData.file,
        (gltf) => {
            const model = gltf.scene;
            normalizeAndCenter(model, 4);
            scene.add(model);

            loadedModels.set(pokemonData.name, model);
            currentActivePokemon = model;
        },
        (progress) => {
            if (progress.total > 0) {
                console.log(`Loading ${pokemonData.name}: ${(progress.loaded / progress.total * 100).toFixed(1)}%`);
            }
        },
        (error) => {
            console.error(`Error loading ${pokemonData.name}:`, error);
        }
    );
}

const INITIAL_CAMERA_Z = 18;
const INITIAL_CAMERA_Y = 20;

camera.position.z = INITIAL_CAMERA_Z;
camera.position.y = INITIAL_CAMERA_Y;

let targetRotationY = 0;
let targetRotationX = 0;

function moveCamera() {
    const t = document.body.getBoundingClientRect().top;

    targetRotationY = t * -0.002;
    targetRotationX = t * -0.001;

    camera.position.z = INITIAL_CAMERA_Z + t * -0.01;
    camera.position.y = INITIAL_CAMERA_Y + t * 0.005;
    camera.position.x = t * -0.0002;
    camera.rotation.y = t * -0.0002;
}

window.addEventListener('scroll', moveCamera);
moveCamera();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

function animate() {
    if (currentActivePokemon) {
        currentActivePokemon.rotation.y = targetRotationY + performance.now() * 0.0005;
        currentActivePokemon.rotation.x = targetRotationX;
    }

    if (welcomeModel) {
        welcomeModel.rotation.y = Math.PI + performance.now() * 0.0003;
    }

    renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);