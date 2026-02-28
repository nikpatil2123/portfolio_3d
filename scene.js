import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.module.js";
import { CarController } from "./car.js";
import { createLandmarks, getNearestZone, updateZoneEffects } from "./zones.js";
import { UIController } from "./ui.js";
import { WORLD_SIZE } from "./data.js";

const isMobile = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.6 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0f1e);
scene.fog = new THREE.Fog(0x0a0f1e, 110, 360);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1200);
camera.position.set(0, 44, 54);

const clock = new THREE.Clock();
const keys = { up: false, down: false, left: false, right: false };
let enterPressed = false;

let introActive = false;
let introProgress = 0;
let nearbyZone = null;
let stationaryTimer = 0;

let selectedMode = "drive";
const tour = { active: false, zoneIndex: 0, phase: "idle", waitTimer: 0, DWELL: 7 };
const wander = { active: false, target: new THREE.Vector3() };

const clouds = [];

const car = new CarController(scene);
const zones = createLandmarks(scene, isMobile);
const ui = new UIController(zones, WORLD_SIZE);
ui.setControlsHint(isMobile);

setupLights();
createTerrain();
createRoadGrid();
createStarField();
createClouds();

hookInput();
setupMobileControls();

await fakeLoading();
showModeSelect();
tick();

function setupLights() {
  const ambient = new THREE.AmbientLight(0xb9d6ff, 0.44);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xfff0d2, 1.05);
  sun.position.set(96, 138, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 360;
  sun.shadow.camera.left = -190;
  sun.shadow.camera.right = 190;
  sun.shadow.camera.top = 190;
  sun.shadow.camera.bottom = -190;
  scene.add(sun);

  const fill = new THREE.HemisphereLight(0x82baff, 0x1b2b1f, 0.44);
  scene.add(fill);
}

function createTerrain() {
  const land = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE * 2.4, WORLD_SIZE * 2.4),
    new THREE.MeshStandardMaterial({ color: 0x2e5a34, flatShading: true, roughness: 0.98 })
  );
  land.rotation.x = -Math.PI / 2;
  land.receiveShadow = true;
  scene.add(land);
}

function createRoadGrid() {
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x1f2434, roughness: 0.82, metalness: 0.06, flatShading: true });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00ffcc, emissiveIntensity: 0.38, flatShading: true });
  const spacing = 36;

  for (let i = -5; i <= 5; i += 1) {
    const x = i * spacing;
    const roadA = new THREE.Mesh(new THREE.BoxGeometry(11, 0.5, WORLD_SIZE * 2.2), roadMat);
    roadA.position.set(x, 0.24, 0);
    roadA.receiveShadow = true;
    scene.add(roadA);

    const lineA = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, WORLD_SIZE * 2.2), lineMat);
    lineA.position.set(x, 0.52, 0);
    scene.add(lineA);

    const z = i * spacing;
    const roadB = new THREE.Mesh(new THREE.BoxGeometry(WORLD_SIZE * 2.2, 0.5, 11), roadMat);
    roadB.position.set(0, 0.24, z);
    roadB.receiveShadow = true;
    scene.add(roadB);

    const lineB = new THREE.Mesh(new THREE.BoxGeometry(WORLD_SIZE * 2.2, 0.3, 0.45), lineMat);
    lineB.position.set(0, 0.52, z);
    scene.add(lineB);
  }
}

function createStarField() {
  const starCount = isMobile ? 700 : 1300;
  const positions = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 1300;
    positions[i * 3 + 1] = 120 + Math.random() * 420;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1300;
  }

  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const starsMat = new THREE.PointsMaterial({ color: 0xd8f9ff, size: isMobile ? 1 : 1.4, sizeAttenuation: true });
  const stars = new THREE.Points(starsGeo, starsMat);
  scene.add(stars);
}

function createClouds() {
  const cloudCount = isMobile ? 6 : 12;
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.85 });

  for (let i = 0; i < cloudCount; i += 1) {
    const cloud = new THREE.Group();
    const puffs = 3 + (i % 2);

    for (let p = 0; p < puffs; p += 1) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + Math.random() * 2.4, 0), cloudMat);
      puff.position.set((p - 1.2) * 3.5, Math.random() * 1.5, (Math.random() - 0.5) * 2.4);
      cloud.add(puff);
    }

    cloud.position.set((Math.random() - 0.5) * 360, 54 + Math.random() * 26, (Math.random() - 0.5) * 360);
    cloud.userData.speed = 2 + Math.random() * 3;
    clouds.push(cloud);
    scene.add(cloud);
  }
}

function hookInput() {
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
    }

    if (event.repeat) {
      return;
    }

    if (event.key === "ArrowUp") keys.up = true;
    if (event.key === "ArrowDown") keys.down = true;
    if (event.key === "ArrowLeft") keys.left = true;
    if (event.key === "ArrowRight") keys.right = true;

    if (event.key.toLowerCase() === "e") {
      enterPressed = true;
    }

    if (event.key === "Escape") {
      ui.closeOverlay();
    }
  });

  window.addEventListener("keyup", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
    }

    if (event.key === "ArrowUp") keys.up = false;
    if (event.key === "ArrowDown") keys.down = false;
    if (event.key === "ArrowLeft") keys.left = false;
    if (event.key === "ArrowRight") keys.right = false;
  });

  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
}

function setupMobileControls() {
  const pad = document.getElementById("mobile-controls");
  if (!pad) {
    return;
  }

  const pressMap = {
    up: "up",
    down: "down",
    left: "left",
    right: "right"
  };

  const setKey = (target, value) => {
    if (target.dataset.key === "enter") {
      if (value) {
        enterPressed = true;
      }
      return;
    }

    const key = pressMap[target.dataset.key];
    if (key) {
      keys[key] = value;
      target.classList.toggle("active", value);
    }
  };

  pad.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("pointerdown", () => setKey(btn, true));
    btn.addEventListener("pointerup", () => setKey(btn, false));
    btn.addEventListener("pointerleave", () => setKey(btn, false));
    btn.addEventListener("pointercancel", () => setKey(btn, false));
  });
}

async function fakeLoading() {
  ui.setLoadingProgress(8);
  await delay(100);
  ui.setLoadingProgress(24);
  await delay(120);
  ui.setLoadingProgress(47);
  await delay(120);
  ui.setLoadingProgress(71);
  await delay(120);
  ui.setLoadingProgress(92);
  await delay(120);
  ui.setLoadingProgress(100);
  await delay(130);
  ui.finishLoading();
}

function startIntro() {
  introActive = true;
  introProgress = 0;
  ui.showIntroText(true);
}

function showModeSelect() {
  const el = document.getElementById("mode-select");
  el.classList.add("active");

  el.querySelectorAll(".ms-card").forEach((card) => {
    card.addEventListener("click", () => {
      selectedMode = card.dataset.mode;
      el.classList.remove("active");
      setTimeout(() => {
        el.classList.add("gone");
        if (selectedMode === "classic") {
          wander.active = true;
          newWanderTarget();
          ui.showClassicView(() => {
            wander.active = false;
            restoreModeSelect();
          });
        } else {
          if (selectedMode === "tour") {
            tour.active = true;
            tour.zoneIndex = 0;
            tour.phase = "driving";
            setTourHUD(true, 1, zones.length);
          }
          startIntro();
        }
      }, 560);
    });
  });

  document.getElementById("tour-skip-btn").addEventListener("click", exitTour);
}

function restoreModeSelect() {
  const el = document.getElementById("mode-select");
  el.classList.remove("gone");
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("active")));
}

function setTourHUD(visible, current, total) {
  const hud = document.getElementById("tour-hud");
  const label = document.getElementById("tour-label");
  if (visible) {
    hud.classList.add("active");
    label.textContent = `AUTO TOUR — ${current} / ${total}`;
  } else {
    hud.classList.remove("active");
  }
}

function exitTour() {
  tour.active = false;
  tour.phase = "idle";
  setTourHUD(false);
  if (ui.isOverlayOpen()) {
    ui.closeOverlay();
  }
}

function newWanderTarget() {
  const range = WORLD_SIZE * 0.78;
  wander.target.set(
    (Math.random() - 0.5) * range * 2,
    0,
    (Math.random() - 0.5) * range * 2
  );
}

function computeWanderInput() {
  const carPos = car.getPosition();
  const dx = wander.target.x - carPos.x;
  const dz = wander.target.z - carPos.z;
  const dist = Math.sqrt(dx * dx + dz * dz);

  if (dist < 22) {
    newWanderTarget();
  }

  const targetAngle = Math.atan2(dx, dz);
  let diff = targetAngle - car.getHeading();
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  return { up: true, down: false, left: diff > 0.12, right: diff < -0.12 };
}

function computeTourInput() {
  if (tour.phase !== "driving") {
    return { up: false, down: false, left: false, right: false };
  }
  const targetZone = zones[tour.zoneIndex];
  const carPos = car.getPosition();
  const dx = targetZone.center.x - carPos.x;
  const dz = targetZone.center.z - carPos.z;
  const dist = Math.sqrt(dx * dx + dz * dz);

  const targetAngle = Math.atan2(dx, dz);
  let diff = targetAngle - car.getHeading();
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  return {
    up: dist > targetZone.radius * 0.55,
    down: false,
    left: diff > 0.1,
    right: diff < -0.1
  };
}

function updateTourState(dt) {
  if (tour.phase === "driving") {
    const targetZone = zones[tour.zoneIndex];
    const dist = car.getPosition().distanceTo(targetZone.center);
    if (dist < targetZone.radius * 0.55 && !ui.isOverlayOpen()) {
      ui.openOverlay(targetZone);
      tour.phase = "dwelling";
      tour.waitTimer = 0;
    }
  } else if (tour.phase === "dwelling") {
    tour.waitTimer += dt;
    if (tour.waitTimer >= tour.DWELL) {
      ui.closeOverlay();
      tour.zoneIndex += 1;
      if (tour.zoneIndex >= zones.length) {
        exitTour();
      } else {
        tour.phase = "driving";
        setTourHUD(true, tour.zoneIndex + 1, zones.length);
      }
    }
  }
}

function tick() {
  const dt = Math.min(clock.getDelta(), 0.033);
  const elapsed = clock.elapsedTime;

  updateClouds(dt);
  updateZoneEffects(zones, nearbyZone, elapsed);

  if (introActive) {
    introProgress += dt / 3;
    const t = Math.min(introProgress, 1);
    const ease = t * t * (3 - 2 * t);
    const start = new THREE.Vector3(146, 118, 138);
    const end = new THREE.Vector3(-24, 40, 58);
    camera.position.lerpVectors(start, end, ease);
    camera.lookAt(new THREE.Vector3(0, 0, 0));

    if (t >= 1) {
      introActive = false;
      ui.showIntroText(false);
    }
  }

  const overlayOpen = ui.isOverlayOpen();
  car.setEnabled(!overlayOpen && !introActive);

  if (wander.active) {
    car.setInput(computeWanderInput());
  } else if (tour.active && !introActive) {
    car.setInput(computeTourInput());
  } else {
    car.setInput(keys);
  }

  if (!overlayOpen && !introActive) {
    car.update(dt);
  }

  if (tour.active && !introActive) {
    updateTourState(dt);
  }

  keepCarInBounds();

  if (!introActive) {
    updateFollowCamera();
  }

  const check = getNearestZone(car.getPosition(), zones);
  nearbyZone = check.zone;

  if (!tour.active && !wander.active && nearbyZone && !overlayOpen && !introActive) {
    ui.showZoneName(nearbyZone.name);
    updatePromptPosition(nearbyZone);

    const speed = Math.abs(car.getSpeed());
    if (speed < 1.2) {
      stationaryTimer += dt;
    } else {
      stationaryTimer = 0;
    }

    if (enterPressed || stationaryTimer > 1.5) {
      ui.openOverlay(nearbyZone);
      stationaryTimer = 0;
    }
  } else if (!overlayOpen && !tour.active && !wander.active) {
    ui.showZoneName("");
    ui.hidePrompt();
    stationaryTimer = 0;
  }

  if (!overlayOpen && !nearbyZone && !tour.active && !wander.active) {
    ui.showZoneName("");
  }

  ui.drawMiniMap(car.getPosition(), car.getHeading());

  enterPressed = false;
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

function updateClouds(dt) {
  clouds.forEach((cloud) => {
    cloud.position.x += cloud.userData.speed * dt;
    if (cloud.position.x > WORLD_SIZE * 1.3) {
      cloud.position.x = -WORLD_SIZE * 1.3;
    }
  });
}

function updateFollowCamera() {
  const heading = car.getHeading();
  const target = car.getPosition();
  const localOffset = new THREE.Vector3(0, 31, -38);
  const rotation = new THREE.Matrix4().makeRotationY(heading * 0.32);
  localOffset.applyMatrix4(rotation);

  const desired = target.clone().add(localOffset);
  camera.position.lerp(desired, 0.08);
  camera.lookAt(target.x, target.y + 2, target.z);
}

function updatePromptPosition(zone) {
  const pos = zone.promptAnchor.getWorldPosition(new THREE.Vector3());
  pos.project(camera);

  const x = ((pos.x + 1) * 0.5) * window.innerWidth;
  const y = ((1 - pos.y) * 0.5) * window.innerHeight;

  if (pos.z > -1 && pos.z < 1) {
    ui.showPrompt(x, y);
  } else {
    ui.hidePrompt();
  }
}

function keepCarInBounds() {
  const p = car.getPosition();
  p.x = THREE.MathUtils.clamp(p.x, -WORLD_SIZE * 0.95, WORLD_SIZE * 0.95);
  p.z = THREE.MathUtils.clamp(p.z, -WORLD_SIZE * 0.95, WORLD_SIZE * 0.95);
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
