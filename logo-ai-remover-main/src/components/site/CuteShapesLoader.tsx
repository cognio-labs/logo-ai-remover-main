"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FlowerCaption } from "@/components/site/FlowerCaption";
import { PulsingLoader } from "@/components/site/PulsingLoader";
import {
  PARTICLE_COUNT,
  buildMessageTarget,
  buildShapeTargets,
  buildSparkleTarget,
  buildSphereTarget,
  type ShapeTarget,
} from "@/components/site/cuteShapes";

/** Length of the completion animation; the result video is revealed after it. */
export const COMPLETION_MS = 3800;

const INTRO_SECONDS = 2;
const SHAPE_SECONDS = 3;
const RESET_SECONDS = 0.4;
const SHAPE_MORPH_SECONDS = 0.8;

type Motion = "spin" | "sway" | "still";

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aFromNormal;
  attribute vec3 aToNormal;
  attribute vec3 aFromColor;
  attribute vec3 aToColor;
  attribute float aSeed;

  uniform float uMix;
  uniform float uTime;
  uniform vec2 uScale;   // world scale of the from / to shape
  uniform vec2 uDot;     // particle size of the from / to shape
  uniform vec2 uSpin;    // 1 when that shape turns continuously
  uniform vec2 uSway;    // 1 when that shape rocks gently so faces stay readable
  uniform vec2 uPulse;   // 1 when that shape breathes
  uniform float uBurst;
  uniform float uFade;

  varying vec3 vColor;
  varying vec2 vUv;
  varying float vAlpha;

  vec3 turn(vec3 p, float angle) {
    return vec3(p.x * cos(angle) + p.z * sin(angle), p.y, -p.x * sin(angle) + p.z * cos(angle));
  }

  void main() {
    // Each particle leaves a little after the previous ones
    float t = clamp(uMix * 1.35 - aSeed * 0.35, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);

    float sway = sin(uTime * 0.9) * 0.262; // ±15 degrees
    float fromAngle = uTime * 0.7 * uSpin.x + sway * uSway.x;
    float toAngle = uTime * 0.7 * uSpin.y + sway * uSway.y;
    float pulse = 1.0 + 0.055 * sin(uTime * 3.4);
    vec3 from = turn(aFrom, fromAngle) * uScale.x * mix(1.0, pulse, uPulse.x);
    vec3 to = turn(aTo, toAngle) * uScale.y * mix(1.0, pulse, uPulse.y);
    vec3 p = mix(from, to, t);
    vec3 normal = normalize(mix(turn(aFromNormal, fromAngle), turn(aToNormal, toAngle), t) + vec3(0.0, 0.0, 0.001));

    float flight = sin(t * 3.14159265);
    vec2 scatter = vec2(cos(aSeed * 251.0), sin(aSeed * 251.0));
    p.xy += scatter * flight * (0.05 + uBurst * (0.35 + 0.5 * fract(aSeed * 17.0)));
    // Idle float noise
    p.xy += vec2(sin(uTime * 2.0 + aSeed * 60.0), cos(uTime * 2.3 + aSeed * 47.0)) * 0.005;
    p.y += sin(uTime * 1.6) * 0.018 - 0.045;
    // Dissolve into drifting sparkles
    p.xy += scatter * uFade * (0.1 + 0.5 * fract(aSeed * 29.0));

    float light = 0.72 + 0.34 * dot(normal, normalize(vec3(-0.35, 0.5, 0.8)));
    float twinkle = step(0.99, fract(aSeed * 113.0)) * pow(0.5 + 0.5 * sin(uTime * 5.0 + aSeed * 300.0), 6.0);
    vColor = mix(mix(aFromColor, aToColor, t) * light, vec3(1.0, 0.76, 0.1), twinkle * 0.8); // gold glints show on white

    float depth = 1.0 + clamp(p.z, -0.7, 0.7) * 0.45; // closer is bigger
    float size = (0.031 + 0.008 * fract(aSeed * 71.0)) * mix(uScale.x * uDot.x, uScale.y * uDot.y, t) * depth;
    size *= 1.0 + twinkle * 0.5;

    vAlpha = 1.0 - uFade;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(position.xy * size, 0.0), 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    float d = length(vUv - 0.5) * 2.0;
    // Crisp round dot with a thin anti-aliased rim and a touch of shading
    float alpha = (1.0 - smoothstep(0.82, 1.0, d)) * vAlpha;
    if (alpha < 0.1) discard;
    gl_FragColor = vec4(vColor * (1.06 - 0.14 * d), alpha);
  }
`;

export interface CuteShapesLoaderProps {
  progress: number;
  label: string;
  /** The video is ready: play the sparkle-and-thank-you ending. */
  complete?: boolean;
}

export default function CuteShapesLoader({
  progress,
  label,
  complete = false,
}: CuteShapesLoaderProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const completeRef = useRef(complete);
  completeRef.current = complete;
  const [fallback, setFallback] = useState(false);
  const [caption, setCaption] = useState("Warming up the magic");
  const [leaving, setLeaving] = useState(false);
  const safeProgress = Math.max(0, Math.min(100, Math.round(progress)));

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (error) {
      console.warn("[CuteShapesLoader] WebGL unavailable, using fallback loader:", error);
      setFallback(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    // Every target is generated once, up front
    const sphere = buildSphereTarget();
    const reset = buildSphereTarget(0.62);
    const shapes = buildShapeTargets();
    const sparkle = buildSparkleTarget();
    const message = buildMessageTarget();

    const buffers = {
      aFrom: new Float32Array(sphere.positions),
      aTo: new Float32Array(sphere.positions),
      aFromNormal: new Float32Array(sphere.normals),
      aToNormal: new Float32Array(sphere.normals),
      aFromColor: new Float32Array(sphere.colors),
      aToColor: new Float32Array(sphere.colors),
    };
    const seeds = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) seeds[i] = (i * 0.618034) % 1;

    const plane = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = plane.index;
    geometry.attributes.position = plane.attributes.position;
    geometry.attributes.uv = plane.attributes.uv;
    geometry.instanceCount = PARTICLE_COUNT;
    plane.dispose();

    const attributes = Object.entries(buffers).map(([name, array]) => {
      const attribute = new THREE.InstancedBufferAttribute(array, 3);
      geometry.setAttribute(name, attribute);
      return attribute;
    });
    geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));

    const uniforms = {
      uMix: { value: 1 },
      uTime: { value: 0 },
      uScale: { value: new THREE.Vector2(0.6, 0.6) },
      uDot: { value: new THREE.Vector2(1, 1) },
      uSpin: { value: new THREE.Vector2(1, 1) },
      uSway: { value: new THREE.Vector2(0, 0) },
      uPulse: { value: new THREE.Vector2(1, 1) },
      uBurst: { value: 0 },
      uFade: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: true,
      depthTest: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 4;

    let shapeScale = 0.6;
    let textScale = 0.8;
    let current: { target: ShapeTarget; motion: Motion; pulse: boolean } = {
      target: sphere,
      motion: "spin",
      pulse: true,
    };
    let morphStart = 0;
    let morphSeconds = 1;
    const scaleFor = (target: ShapeTarget) => (target === message ? textScale : shapeScale);

    const resize = () => {
      const width = Math.max(stage.clientWidth, 1);
      const height = Math.max(stage.clientHeight, 1);
      const aspect = width / height;
      renderer.setSize(width, height, false);
      camera.left = -aspect;
      camera.right = aspect;
      camera.updateProjectionMatrix();
      shapeScale = Math.min(0.86, aspect * 0.98);
      textScale = Math.min(1.45, aspect * 0.94);
      uniforms.uScale.value.y = scaleFor(current.target);
      uniforms.uScale.value.x = shapeScale;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    uniforms.uScale.value.set(shapeScale, shapeScale);

    const morphTo = (
      target: ShapeTarget,
      motion: Motion,
      seconds: number,
      elapsed: number,
      pulse = false,
    ) => {
      // Start from wherever the particles are now, even mid-morph
      const t = uniforms.uMix.value;
      for (const [from, to] of [
        [buffers.aFrom, buffers.aTo],
        [buffers.aFromNormal, buffers.aToNormal],
        [buffers.aFromColor, buffers.aToColor],
      ]) {
        for (let i = 0; i < from.length; i++) from[i] += (to[i] - from[i]) * t;
      }
      buffers.aTo.set(target.positions);
      buffers.aToNormal.set(target.normals);
      buffers.aToColor.set(target.colors);
      attributes.forEach((attribute) => (attribute.needsUpdate = true));

      uniforms.uScale.value.set(uniforms.uScale.value.y, scaleFor(target));
      uniforms.uDot.value.set(uniforms.uDot.value.y, target.dot);
      uniforms.uSpin.value.set(uniforms.uSpin.value.y, motion === "spin" ? 1 : 0);
      uniforms.uSway.value.set(uniforms.uSway.value.y, motion === "sway" ? 1 : 0);
      uniforms.uPulse.value.set(uniforms.uPulse.value.y, pulse ? 1 : 0);
      uniforms.uMix.value = 0;
      current = { target, motion, pulse };
      morphStart = elapsed;
      morphSeconds = seconds;
    };

    const start = performance.now();
    let cue = "intro";
    let endingStart: number | null = null;
    let frame = 0;
    setCaption(sphere.caption);

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start) / 1000;

      if (completeRef.current) {
        // Ending: collapse (0.5s), burst into the message, float, dissolve
        if (endingStart === null) {
          endingStart = elapsed;
          cue = "sparkle";
          morphTo(sparkle, "still", 0.5, elapsed);
          setCaption(sparkle.caption);
        }
        const since = elapsed - endingStart;
        if (cue === "sparkle" && since >= 0.5) {
          cue = "message";
          uniforms.uBurst.value = 1;
          morphTo(message, "still", 0.8, elapsed);
          setCaption(message.caption);
        }
        if (since >= 3.1) {
          uniforms.uFade.value = Math.min(1, (since - 3.1) / 0.6);
          if (cue === "message") {
            cue = "leaving";
            setLeaving(true);
          }
        }
      } else {
        // Sphere for 2s, then: figurine, soft sphere reset, next figurine
        const after = elapsed - INTRO_SECONDS;
        if (after >= 0) {
          const index = Math.floor(after / SHAPE_SECONDS);
          const resetting = after - index * SHAPE_SECONDS >= SHAPE_SECONDS - RESET_SECONDS;
          const next = `${resetting ? "reset" : "shape"}-${index}`;
          if (next !== cue) {
            cue = next;
            if (resetting) {
              morphTo(reset, "spin", RESET_SECONDS, elapsed);
            } else {
              const shape = shapes[index % shapes.length];
              morphTo(shape, "sway", SHAPE_MORPH_SECONDS, elapsed);
              setCaption(shape.caption);
            }
          }
        }
      }

      if (elapsed > morphStart)
        uniforms.uMix.value = Math.min(1, (elapsed - morphStart) / morphSeconds);
      uniforms.uTime.value = elapsed;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  if (fallback) {
    return (
      <PulsingLoader
        progress={safeProgress}
        label={complete ? "Your video is ready ✨" : label}
        sublabel={complete ? "Thanks for waiting 💛" : "Cleaning your video"}
      />
    );
  }

  return (
    <div
      ref={stageRef}
      className={`relative size-full overflow-hidden bg-white select-none transition-opacity duration-700 ${leaving ? "opacity-0" : ""}`}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
      {!complete && <FlowerCaption text={caption} />}
      <p role="status" aria-live="polite" className="sr-only">
        {complete ? "Your video is ready. Thanks for waiting." : `${label} ${safeProgress}%`}
      </p>
    </div>
  );
}
