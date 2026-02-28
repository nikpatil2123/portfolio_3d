import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.module.js";

export class CarController {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.position.set(0, 1.1, 0);

    this.speed = 0;
    this.heading = 0;
    this.input = { up: false, down: false, left: false, right: false };
    this.enabled = true;

    this.maxForward = 48;
    this.maxReverse = 20;
    this.accel = 52;
    this.drag = 2.8;
    this.turnRate = 2.1;

    this.wheels = [];

    this.buildModel();
    scene.add(this.group);
  }

  buildModel() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x00d5a8, flatShading: true, roughness: 0.55, metalness: 0.22 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x132431, flatShading: true, roughness: 0.78 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.1, 9), bodyMat);
    base.castShadow = true;
    base.receiveShadow = true;
    base.position.y = 1;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.4, 4.8), darkMat);
    cabin.position.set(0, 2.1, -0.3);
    cabin.castShadow = true;

    const hood = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 2.7), bodyMat);
    hood.position.set(0, 1.45, 2.5);
    hood.castShadow = true;

    const wheelGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.85, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f1014, roughness: 0.95, metalness: 0.03, flatShading: true });

    const wheelOffsets = [
      [-2.1, 0.75, 2.7],
      [2.1, 0.75, 2.7],
      [-2.1, 0.75, -2.7],
      [2.1, 0.75, -2.7]
    ];

    wheelOffsets.forEach(([x, y, z]) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, y, z);
      wheel.castShadow = true;
      this.group.add(wheel);
      this.wheels.push(wheel);
    });

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.4, 0.6), darkMat);
    bumper.position.set(0, 0.85, 4.4);

    this.group.add(base, cabin, hood, bumper);
  }

  setInput(nextInput) {
    this.input = { ...this.input, ...nextInput };
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.speed *= 0.92;
    }
  }

  update(dt) {
    const steerInput = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const accelInput = (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);

    if (this.enabled && accelInput !== 0) {
      this.speed += accelInput * this.accel * dt;
    } else {
      this.speed = THREE.MathUtils.damp(this.speed, 0, this.drag, dt);
    }

    this.speed = THREE.MathUtils.clamp(this.speed, -this.maxReverse, this.maxForward);

    const turnStrength = THREE.MathUtils.clamp(Math.abs(this.speed) / this.maxForward, 0.15, 1);
    if (this.enabled && steerInput !== 0 && Math.abs(this.speed) > 0.3) {
      this.heading -= steerInput * this.turnRate * turnStrength * dt * Math.sign(this.speed);
    }

    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.group.position.addScaledVector(forward, this.speed * dt);
    this.group.rotation.y = this.heading;

    const spin = (this.speed * dt) / 0.85;
    this.wheels.forEach((wheel) => {
      wheel.rotation.x -= spin;
    });
  }

  getPosition() {
    return this.group.position;
  }

  getSpeed() {
    return this.speed;
  }

  getHeading() {
    return this.heading;
  }
}
