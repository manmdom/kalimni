// Procedural life on top of the GLB clips.
//
// The Rabbitman rig only ships six clips (idle, wave, talk, jump, damage, offline)
// and no eyelid bones, so the "alive" feeling is added here: breathing, a slow
// weight shift, ear secondary motion with an occasional twitch, a lean that
// follows the page scroll, and a very short head squash used as a blink stand-in.
//
// Everything is additive: after the mixer writes the clip pose we multiply a
// small offset quaternion on top, so the clip keeps playing underneath.

import * as THREE from 'three';

export type MascotBones = {
  spine?: THREE.Object3D;
  chest?: THREE.Object3D;
  head?: THREE.Object3D;
  earL: THREE.Object3D[];
  earR: THREE.Object3D[];
};

// The head squash that stands in for a blink. Set to false to turn it off and
// keep only the ear twitch.
const BLINK_SQUASH = true;
const BLINK_MS = 90;

const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();

const chainDepth = (name: string) => {
  const m = /\.(\d{3})$/.exec(name);
  return m ? Number(m[1]) : 0;
};

export function findMascotBones(root: THREE.Object3D) {
  const byName: Record<string, THREE.Object3D> = {};
  root.traverse((o: any) => { if (o.name) byName[o.name] = o; });
  const pick = (...names: string[]) => {
    for (const n of names) if (byName[n]) return byName[n];
    return undefined;
  };
  const earL: THREE.Object3D[] = [];
  const earR: THREE.Object3D[] = [];
  for (const name of Object.keys(byName)) {
    const m = /^DEF-ear\.(L|R)(?:\.(\d{3}))?$/.exec(name);
    if (!m) continue;
    (m[1] === 'L' ? earL : earR).push(byName[name]);
  }
  earL.sort((a, b) => chainDepth(a.name) - chainDepth(b.name));
  earR.sort((a, b) => chainDepth(a.name) - chainDepth(b.name));
  const bones: MascotBones = {
    spine: pick('DEF-spine'),
    chest: pick('DEF-spine.003', 'DEF-spine.002'),
    head: pick('DEF-spine.006', 'DEF-spine.005'),
    earL,
    earR,
  };
  return bones;
}

export class MascotMotion {
  private bones: MascotBones;
  private animated: Set<string>;
  private rest = new Map<THREE.Object3D, THREE.Quaternion>();
  private headScale = new THREE.Vector3(1, 1, 1);
  private lean = 0;
  private leanTarget = 0;
  private twitchL = 0;
  private twitchR = 0;
  private nextTwitch = 4.5 + Math.random() * 4;
  private blink = 0;
  private blinkPhase = 0;
  private blinkHold = 0;
  private nextBlink = 3 + Math.random() * 3.5;
  private squash = 1;
  private low = false;
  private hopT = 0;

  constructor(bones: MascotBones, animated: Set<string>) {
    this.bones = bones;
    this.animated = animated;
    for (const o of [bones.spine, bones.chest, bones.head, ...bones.earL, ...bones.earR]) {
      if (o) this.rest.set(o, o.quaternion.clone());
    }
    if (bones.head) this.headScale.copy(bones.head.scale);
  }

  setLowQuality(v: boolean) { this.low = v; }
  setLean(v: number) { this.leanTarget = Math.max(-1, Math.min(1, v)); }
  twitch() { if (Math.random() < 0.5) this.twitchL = 1; else this.twitchR = 1; }
  hop() { this.hopT = 1; }

  // offset = clip pose (written by the mixer) * delta, or rest * delta when the
  // clip does not touch that bone.
  private apply(o: THREE.Object3D | undefined, x: number, y: number, z: number) {
    if (!o) return;
    tmpE.set(x, y, z, 'XYZ');
    tmpQ.setFromEuler(tmpE);
    if (this.animated.has(o.name)) o.quaternion.multiply(tmpQ);
    else {
      const r = this.rest.get(o);
      if (r) o.quaternion.copy(r).multiply(tmpQ);
    }
  }

  update(dt: number, t: number) {
    const b = this.bones;
    if (this.hopT > 0) this.hopT = Math.max(0, this.hopT - dt * 4.5);

    // breathing: chest rises ~0.25 Hz, head answers a beat later
    const breath = Math.sin(t * Math.PI * 0.5);
    this.apply(b.chest, breath * 0.016, 0, 0);
    this.apply(b.spine, breath * 0.007, 0, 0);
    this.apply(b.head, -breath * 0.010, 0, 0);

    // slow weight shift + lean that follows the scroll
    this.lean += (this.leanTarget - this.lean) * Math.min(1, dt * 3.2);
    const sway = Math.sin(t * 0.55) * 0.020 + this.lean * 0.075;
    this.apply(b.spine, 0, 0, sway);
    this.apply(b.chest, 0, 0, sway * 0.4);
    this.apply(b.head, this.lean * 0.05, this.lean * 0.10, -sway * 0.5);

    // ears: lag behind the head, plus an occasional flick
    this.nextTwitch -= dt;
    if (this.nextTwitch <= 0) {
      this.nextTwitch = 5 + Math.random() * 5;
      this.twitch();
    }
    this.twitchL = Math.max(0, this.twitchL - dt * 2.6);
    this.twitchR = Math.max(0, this.twitchR - dt * 2.6);
    const flickL = Math.sin(this.twitchL * Math.PI * 3) * this.twitchL * 0.30;
    const flickR = Math.sin(this.twitchR * Math.PI * 3) * this.twitchR * 0.30;
    if (!this.low) {
      for (let i = 0; i < b.earL.length; i++) {
        const lag = Math.sin(t * 1.25 - i * 0.55) * 0.016 * (1 + i * 0.5);
        this.apply(b.earL[i], lag + flickL * (i === 0 ? 1 : 0.5), 0, flickL * 0.6);
      }
      for (let i = 0; i < b.earR.length; i++) {
        const lag = Math.sin(t * 1.18 - i * 0.5 + 1.1) * 0.016 * (1 + i * 0.5);
        this.apply(b.earR[i], lag + flickR * (i === 0 ? 1 : 0.5), 0, -flickR * 0.6);
      }
    }

    // blink stand-in: a short vertical squash of the head
    if (BLINK_SQUASH && b.head) {
      if (this.blinkPhase === 0) {
        this.nextBlink -= dt;
        if (this.nextBlink <= 0) {
          this.nextBlink = 2.6 + Math.random() * 4;
          this.blinkPhase = 1;
          this.blinkHold = BLINK_MS / 1000;
        }
      }
      if (this.blinkPhase === 1) {
        this.blink = Math.min(1, this.blink + dt / 0.035);
        this.blinkHold -= dt;
        if (this.blinkHold <= 0 && this.blink >= 1) this.blinkPhase = 2;
      } else if (this.blinkPhase === 2) {
        this.blink = Math.max(0, this.blink - dt / 0.055);
        if (this.blink <= 0) this.blinkPhase = 0;
      }
      const target = 1 - this.blink * 0.075;
      this.squash += (target - this.squash) * Math.min(1, dt * 22);
      b.head.scale.set(this.headScale.x, this.headScale.y * this.squash, this.headScale.z);
    }
  }

  // extra lift for a small press hop, in world units
  popHeight() {
    if (this.hopT <= 0) return 0;
    return Math.sin((1 - this.hopT) * Math.PI) * 0.010;
  }
}
