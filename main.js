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

let pikachu;
const loader = new GLTFLoader();

loader.load(
    'pokemon/Pikachu.glb',
    (gltf) => {
        pikachu = gltf.scene;

        pikachu.scale.set(1, 1, 1);
        pikachu.position.set(0, 0, 0);

        scene.add(pikachu);
    },
    (progress) => {
        console.log(`Loading model: ${(progress.loaded / progress.total * 100).toFixed(1)}%`);
    },
    (error) => {
        console.error('Error loading 3D model:', error);
    }
);

const donut_geo = new THREE.TorusGeometry(10, 3, 16, 100);
const donut_tex = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true });
const donut = new THREE.Mesh(donut_geo, donut_tex);
scene.add(donut);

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

const INITIAL_CAMERA_Z = 18;
camera.position.z = INITIAL_CAMERA_Z;

function moveCamera() {
    const t = document.body.getBoundingClientRect().top;

    if (pikachu) {
        pikachu.rotation.y = t * -0.002;
        pikachu.rotation.x = t * -0.001;
    }

    camera.position.z = INITIAL_CAMERA_Z + t * -0.01;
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
    donut.rotation.x += 0.01;
    donut.rotation.y += 0.01;

    if (pikachu) {
        pikachu.rotation.y += 0.005;
    }

    renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);