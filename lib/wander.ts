// Rotation wander for the homepage map. This is a copy of the rotation half
// of oozy-maps `src/lib/noise.ts` (projects/oozy-maps). Keep the two in sync:
// the homepage should move exactly like oozy-maps does at its default params.
import { createNoise4D, type NoiseFunction4D } from "simplex-noise";
import alea from "alea";

let wanderNoise: NoiseFunction4D = createNoise4D(alea("wander:0"));

export function setWanderSeed(seed: number): void {
  wanderNoise = createNoise4D(alea(`wander:${seed}`));
}

// Wander time runs at this many noise units per second per unit of speed.
const TIME_SCALE = 0.05;

// Octaves that change faster than the display can show are pure aliasing:
// they read as a random kick every frame, not as texture. Each octave is
// weighted by how fast it moves through the noise (noise units per second),
// fading from full strength at FADE_START to nothing at FADE_END.
const FADE_START = 1.5;
const FADE_END = 3;

function octaveWeight(unitsPerSecond: number): number {
  if (unitsPerSecond <= FADE_START) return 1;
  if (unitsPerSecond >= FADE_END) return 0;
  const u = (FADE_END - unitsPerSecond) / (FADE_END - FADE_START);
  return u * u * (3 - 2 * u);
}

function fbm1D(
  x: number,
  y: number,
  octaves: number,
  frequency: number,
  lacunarity: number,
  persistence: number,
  rate: number
): number {
  let value = 0;
  let amp = 1;
  let freq = frequency;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    // The first octave always counts, so the wander never fades out entirely.
    const weight = i === 0 ? 1 : octaveWeight(freq * rate);
    if (weight > 0) {
      value += amp * weight * wanderNoise(x * freq, y * freq, 0, 0);
      maxAmp += amp * weight;
    }
    amp *= persistence;
    freq *= lacunarity;
  }
  return value / maxAmp;
}

export interface WanderParams {
  wanderSpeed: number;
  wanderAmount: number;
  noiseFrequency: number;
  noiseOctaves: number;
  noiseLacunarity: number;
  noisePersistence: number;
  lonLatRatio: number;
  rotationSmoothing: number;
}

// Same values as the oozy-maps defaults.
export const defaultWander: WanderParams = {
  wanderSpeed: 1.5,
  wanderAmount: 125,
  noiseFrequency: 1.0,
  noiseOctaves: 1,
  noiseLacunarity: 2.0,
  noisePersistence: 0.5,
  lonLatRatio: 1.5,
  rotationSmoothing: 0.3,
};

/** Noise-driven target rotation [lon, lat] in degrees at `time` seconds. */
export function getWanderRotation(time: number, p: WanderParams): [number, number] {
  const rate = Math.abs(p.wanderSpeed) * TIME_SCALE;
  const t = time * p.wanderSpeed * TIME_SCALE;
  const lonScale = Math.sqrt(p.lonLatRatio);
  const latScale = 1 / lonScale;
  const args = [p.noiseOctaves, p.noiseFrequency, p.noiseLacunarity, p.noisePersistence, rate] as const;
  return [
    fbm1D(t, 100, ...args) * p.wanderAmount * lonScale,
    fbm1D(200, t, ...args) * p.wanderAmount * latScale,
  ];
}

/**
 * Critically damped spring between the noise target and the rotation applied
 * to the projection, stepped with the exact solution so it is stable and
 * frame-rate independent.
 */
export class RotationSpring {
  private pos: [number, number] = [0, 0];
  private vel: [number, number] = [0, 0];
  private started = false;

  step(target: [number, number], dt: number, tau: number): [number, number] {
    if (!this.started || tau <= 0) {
      this.started = true;
      this.pos = [target[0], target[1]];
      this.vel = [0, 0];
      return [target[0], target[1]];
    }
    const w = 1 / tau;
    const decay = Math.exp(-w * dt);
    for (let i = 0; i < 2; i++) {
      const c1 = this.pos[i] - target[i];
      const c2 = this.vel[i] + w * c1;
      this.pos[i] = target[i] + (c1 + c2 * dt) * decay;
      this.vel[i] = (c2 - w * (c1 + c2 * dt)) * decay;
    }
    return [this.pos[0], this.pos[1]];
  }
}
