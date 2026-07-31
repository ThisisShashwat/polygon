import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

scene.add(camera);

const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#bg'), antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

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

loader.load('welcome.glb', (gltf) => {
    welcomeModel = gltf.scene;
    normalizeAndCenter(welcomeModel, 108);
    welcomeModel.rotation.y = Math.PI;

    welcomeModel.traverse((child) => {
        if (!child.isMesh) return;

        const materials = Array.isArray(child.material) ? child.material : [child.material];

        materials.forEach((material) => {
            if (!material || welcomeMaterials.has(material)) return;

            welcomeMaterials.set(material, material.opacity);
            material.transparent = true;
        });
    });

    scene.add(welcomeModel);
}, undefined, (error) => {
    console.error('Error loading welcome.glb:', error);
});

const capRig = new THREE.Group();
let capModel = null;

const CAP_DISTANCE = 9;
const CAP_X = -11.5;
const CAP_Y = -0.5;
const CAP_HIDDEN_X = -35;

let capTargetX = CAP_HIDDEN_X;

const capSection = Array.from(document.querySelectorAll('main section'))
    .find((section) => section.querySelector('h1')?.textContent.trim() === 'Cap');

function updateCapTarget() {
    if (!capSection) return;

    const rect = capSection.getBoundingClientRect();
    const viewportHeight = window.innerHeight;

    const isVisible = rect.top < viewportHeight * 0.75 && rect.bottom > viewportHeight * 0.25;

    capTargetX = isVisible ? CAP_X : CAP_HIDDEN_X;
    welcomeTargetOpacity = isVisible ? 0 : 1;
}

loader.load('cap.glb', (gltf) => {
    capModel = gltf.scene;

    normalizeAndCenter(capModel, 10);

    capRig.add(capModel);
    capRig.position.set(CAP_HIDDEN_X, CAP_Y, -CAP_DISTANCE);

    camera.add(capRig);

    updateCapTarget();
}, undefined, (error) => {
    console.error('Error loading cap.glb:', error);
});

const INITIAL_CAMERA_Z = 18;
const INITIAL_CAMERA_Y = 20;

camera.position.set(0, INITIAL_CAMERA_Y, INITIAL_CAMERA_Z);

function moveCamera() {
    const scrollTop = document.body.getBoundingClientRect().top;

    camera.position.z = INITIAL_CAMERA_Z + scrollTop * -0.01;
    camera.position.y = INITIAL_CAMERA_Y + scrollTop * 0.005;
    camera.position.x = scrollTop * -0.0002;
    camera.rotation.y = scrollTop * -0.0002;

    updateCapTarget();
}

window.addEventListener('scroll', moveCamera);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    updateCapTarget();
});

function updateWelcomeOpacity() {
    welcomeOpacity += (welcomeTargetOpacity - welcomeOpacity) * 0.06;

    welcomeMaterials.forEach((originalOpacity, material) => {
        material.opacity = originalOpacity * welcomeOpacity;
        material.depthWrite = welcomeOpacity > 0.98;
    });
}

function animate() {
    updateWelcomeOpacity();

    if (welcomeModel) {
        welcomeModel.rotation.y = Math.PI + performance.now() * 0.0003;
    }

    if (capModel) {
        capRig.position.x += (capTargetX - capRig.position.x) * 0.08;
        capModel.rotation.y += 0.01;
    }

    renderer.render(scene, camera);
}

moveCamera();
renderer.setAnimationLoop(animate);