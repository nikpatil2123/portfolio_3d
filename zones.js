import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.module.js";
import { LANDMARKS } from "./data.js";

export function createLandmarks(scene, isMobile = false) {
  const zones = [];

  LANDMARKS.forEach((landmark, idx) => {
    const zoneGroup = new THREE.Group();
    const [x, y, z] = landmark.position;
    zoneGroup.position.set(x, y, z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 7, 2.6, 7),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(landmark.color), flatShading: true, roughness: 0.85 })
    );
    base.position.y = 1.3;
    base.castShadow = true;
    base.receiveShadow = true;

    const count = isMobile ? 2 : 3;
    for (let i = 0; i < count; i += 1) {
      const size = 2.5 + ((idx + i) % 3);
      const h = 6 + ((idx * 3 + i * 2) % 5) * 2;
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(size, h, size),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(landmark.color).offsetHSL(0, 0, (i - 1) * 0.05), flatShading: true })
      );
      const a = ((Math.PI * 2) / count) * i;
      block.position.set(Math.cos(a) * 2.7, h / 2 + 2.1, Math.sin(a) * 2.7);
      block.castShadow = true;
      block.receiveShadow = true;
      zoneGroup.add(block);
    }

    const beacon = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 2.4, 5),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(landmark.accent), emissive: new THREE.Color(landmark.accent), emissiveIntensity: 0.35 })
    );
    beacon.position.y = 11;
    beacon.rotation.y = Math.PI * 0.25;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(landmark.radius, 0.45, 10, 40),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(landmark.accent),
        emissive: new THREE.Color(landmark.accent),
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.85
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.35;
    ring.visible = false;

    const promptAnchor = new THREE.Object3D();
    promptAnchor.position.y = 13.8;

    zoneGroup.add(base, beacon, ring, promptAnchor);
    scene.add(zoneGroup);

    zones.push({
      ...landmark,
      center: new THREE.Vector3(x, y, z),
      group: zoneGroup,
      beacon,
      ring,
      promptAnchor,
      proximity: 0
    });
  });

  return zones;
}

export function getNearestZone(carPosition, zones) {
  let nearest = null;
  let nearestDist = Infinity;

  zones.forEach((zone) => {
    const d = carPosition.distanceTo(zone.center);
    zone.proximity = Math.max(0, 1 - d / zone.radius);
    if (d <= zone.radius && d < nearestDist) {
      nearest = zone;
      nearestDist = d;
    }
  });

  return { zone: nearest, distance: nearestDist };
}

export function updateZoneEffects(zones, activeZone, elapsed) {
  zones.forEach((zone) => {
    const pulse = 0.4 + Math.sin(elapsed * 3 + zone.center.x * 0.07) * 0.22;
    zone.beacon.position.y = 11 + Math.sin(elapsed * 2 + zone.center.z * 0.03) * 0.55;
    zone.beacon.rotation.y += 0.01;

    const beaconMat = zone.beacon.material;
    beaconMat.emissiveIntensity = zone === activeZone ? 1 + pulse : 0.25 + zone.proximity * 0.5;

    zone.ring.visible = zone === activeZone;
    if (zone.ring.visible) {
      zone.ring.scale.setScalar(0.98 + pulse * 0.1);
      zone.ring.material.opacity = 0.65 + pulse * 0.25;
      zone.ring.material.emissiveIntensity = 0.7 + pulse * 0.5;
    }
  });
}
