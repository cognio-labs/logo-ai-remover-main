"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Sparkles } from "lucide-react";
import { ProcessingDots } from "@/components/ui/ProcessingDots";
import { PulsingLoader } from "@/components/site/PulsingLoader";

export interface ParticleGlobeLoaderProps {
  imageUrl?: string;
  sourceCanvas?: HTMLCanvasElement | null;
  width: number;
  height: number;
  progress: number;
  /** Progress is not measured: animate, but show no percentage. */
  indeterminate?: boolean;
  label?: string;
  sublabel?: string;
  /** Keep orbiting & blooming smoothly across long jobs (e.g., video processing) until `settling` becomes true. */
  continuousFlow?: boolean;
  /** When true, smoothly lay the 3D particles flat onto the assembled image to hand off cleanly. */
  settling?: boolean;
}

const BASE_COLUMNS = 200;
const MAX_HD_PARTICLES = 40000;

function computeGridDimensions(imageAspect: number): { cols: number; rows: number } {
  const safeAspect = Math.max(0.1, imageAspect);
  let cols =
    safeAspect >= 1
      ? BASE_COLUMNS
      : Math.max(148, Math.round(BASE_COLUMNS * Math.sqrt(safeAspect)));
  let rows = Math.min(260, Math.max(64, Math.round(cols / safeAspect)));
  const total = cols * rows;
  if (total > MAX_HD_PARTICLES) {
    const scale = Math.sqrt(MAX_HD_PARTICLES / total);
    cols = Math.max(120, Math.floor(cols * scale));
    rows = Math.max(64, Math.floor(rows * scale));
  }
  return { cols, rows };
}

function highResolutionMix(globeAmount: number): number {
  const amount = Math.max(globeAmount, 0);
  const start = 0.004;
  const end = 0.14;
  const t = Math.min(1, Math.max(0, (amount - start) / (end - start)));
  return 1 - t * t * (3 - 2 * t);
}

const OCEAN_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aImagePos;
  attribute vec3 aGlobePos;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aWaveDelay;

  uniform float uFlow;
  uniform float uTime;
  uniform float uSpin;
  uniform float uGlobeRadius;
  uniform float uPetalBloom;
  uniform vec2 uParticleSize;
  uniform vec2 uFlowParticleSize;

  varying vec3 vColor;
  varying float vDepth;
  varying float vCrest;
  varying float vLocalFlow;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vColor = aColor;

    // Staggered ocean-tide morph across the image so particles flow smoothly wave-by-wave
    // When uFlow == 1.0 -> all 1.0; when uFlow == 0.0 -> all 0.0 cleanly together
    float span = 0.7;
    float localFlow = clamp((uFlow * (1.0 + span) - aWaveDelay * span), 0.0, 1.0);
    localFlow = localFlow * localFlow * localFlow * (localFlow * (localFlow * 6.0 - 15.0) + 10.0);
    vLocalFlow = localFlow;

    // Smooth continuous ocean orbit
    float c = cos(uSpin);
    float s = sin(uSpin);
    vec3 spunGlobe = vec3(
      aGlobePos.x * c + aGlobePos.z * s,
      aGlobePos.y,
      -aGlobePos.x * s + aGlobePos.z * c
    );

    // Graceful harmonic ocean-petal wave modulation during continuous video flow
    float azimuth = atan(spunGlobe.z, spunGlobe.x);
    float polar = acos(clamp(spunGlobe.y / max(uGlobeRadius, 0.1), -1.0, 1.0));
    float petalHarmonic = sin(azimuth * 5.0 + uTime * 1.15) * sin(polar * 3.0 - uTime * 0.75);
    vec3 bloomedGlobe = spunGlobe * (1.0 + uPetalBloom * 0.17 * petalHarmonic);

    // Coherent multi-octave ocean currents & gentle rolling waves
    float waveA = sin(bloomedGlobe.y * 4.4 - uTime * 2.1 + bloomedGlobe.x * 2.6 + aPhase * 0.25);
    float waveB = cos(bloomedGlobe.x * 4.1 + uTime * 1.7 - bloomedGlobe.z * 2.8);
    float waveC = sin((bloomedGlobe.x + bloomedGlobe.y) * 3.0 - uTime * 1.4);

    vec3 oceanCurrent = vec3(
      waveA * 0.034 + waveC * 0.016,
      waveB * 0.034 + sin(uTime * 1.25 + bloomedGlobe.x * 3.2) * 0.012,
      (waveA - waveB) * 0.04
    );

    // Subtle mid-flight tidal arc as particles stream back to the photo plane
    float arcZ = sin(localFlow * 3.14159265) * 0.16 * sin(aWaveDelay * 6.28318 + uTime * 1.6);
    vec3 targetFlowPos = bloomedGlobe + oceanCurrent;
    vec3 center = mix(aImagePos, targetFlowPos, localFlow);
    center.z += arcZ;
    center.y += 0.13 * localFlow; // float above the status bar

    vDepth = clamp(bloomedGlobe.z / max(uGlobeRadius, 0.1), -1.0, 1.0);
    vCrest = 0.5 + 0.5 * sin(bloomedGlobe.y * 4.5 - uTime * 2.2 + bloomedGlobe.x * 2.8);

    // Surface-calibrated HD rounded-facet droplet size in ocean flow -> exact crisp tile size at rest
    vec2 flowDim = uFlowParticleSize * (0.96 + clamp(vDepth * 0.5 + 0.5, 0.0, 1.0) * 0.20);
    vec2 particleDim = mix(uParticleSize, flowDim, smoothstep(0.0, 0.45, localFlow));
    vec2 quadOffset = position.xy * particleDim;

    // Gentle 3D depth parallax that converges to exact 1.0 orthographic alignment at rest
    float perspective = 1.0 + clamp(center.z, -0.8, 0.8) * 0.14 * localFlow;
    vec3 finalPos = vec3(center.xy * perspective + quadOffset, center.z);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uPass;

  varying vec3 vColor;
  varying float vDepth;
  varying float vCrest;
  varying float vLocalFlow;
  varying vec2 vUv;

  vec3 enhanceImageVibrance(vec3 col, float amount) {
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    return clamp(mix(vec3(luma), col, amount), 0.0, 1.0);
  }

  void main() {
    // Back hemisphere draws first, front on top; their opacity blends across the rim
    if (uPass < 0.0 ? vDepth > 0.0 : vDepth <= 0.0) discard;

    // Smooth HD rounded liquid-facet profile (eliminates dotted halftone gaps while keeping crisp clarity)
    vec2 centered = vUv - 0.5;
    float circleDist = length(centered) * 2.0;
    float squareDist = max(abs(centered.x), abs(centered.y)) * 2.0;
    float dist = mix(circleDist, squareDist, 0.42 * (1.0 - smoothstep(0.0, 0.5, vLocalFlow)));
    float dropletAlpha = 1.0 - smoothstep(0.45, 0.98, dist);
    float tileFactor = 1.0 - smoothstep(0.0, 0.22, vLocalFlow);
    float shapeAlpha = mix(dropletAlpha, 1.0, tileFactor);

    if (shapeAlpha < 0.04) discard;

    // Preserve 100% of the image's own colors! Gently lift vibrance & wave crest sheen
    vec3 pureColor = enhanceImageVibrance(vColor, mix(1.0, 1.18, vLocalFlow));

    float depthNorm = clamp(vDepth * 0.5 + 0.5, 0.0, 1.0);
    float depthLift = mix(0.92, 1.12, depthNorm);
    float crestSheen = 1.0 + vCrest * 0.12 * vLocalFlow;
    float dropletGlint = (1.0 - smoothstep(0.0, 0.62, dist)) * 0.055 * vCrest * clamp(vDepth, 0.0, 1.0) * vLocalFlow;
    vec3 flowColor = clamp(pureColor * mix(1.0, depthLift * crestSheen, vLocalFlow) + dropletGlint, 0.0, 1.0);

    // Back hemisphere forms airy translucent ocean depth; front stays razor-sharp HD
    float frontness = smoothstep(-0.3, 0.2, vDepth);
    float sphereAlpha = mix(0.36 + 0.28 * depthNorm, 0.9 + 0.1 * clamp(vDepth, 0.0, 1.0), frontness);
    float passAlpha = mix(1.0, sphereAlpha, smoothstep(0.0, 0.6, vLocalFlow));
    float finalAlpha = shapeAlpha * passAlpha;

    // Exact unmodified image color once settled
    vec3 outColor = mix(vColor, flowColor, smoothstep(0.0, 0.08, vLocalFlow));

    gl_FragColor = vec4(outColor, finalAlpha);
  }
`;

export const ParticleGlobeLoader: React.FC<ParticleGlobeLoaderProps> = ({
  imageUrl,
  sourceCanvas,
  width,
  height,
  progress = 0,
  indeterminate = false,
  label = "Processing watermark...",
  sublabel = "Ocean flow restoration",
  continuousFlow = false,
  settling = false,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [isHoldingGlobe, setIsHoldingGlobe] = useState(false);
  const isHoldingRef = useRef(false);
  const flowCurrentRef = useRef(0);
  const flowVelocityRef = useRef(0);
  const bloomCurrentRef = useRef(0);
  const progressRef = useRef(progress);
  const continuousFlowRef = useRef(continuousFlow);
  const settlingRef = useRef(settling);
  progressRef.current = progress;
  continuousFlowRef.current = continuousFlow;
  settlingRef.current = settling;

  const safeProgress = Math.max(0, Math.min(100, Math.round(progress)));

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    if (prefersReduced) {
      setFallbackMode(true);
      return;
    }

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.InstancedBufferGeometry | null = null;
    let backMaterial: THREE.ShaderMaterial | null = null;
    let frontMaterial: THREE.ShaderMaterial | null = null;
    let photoGeometry: THREE.PlaneGeometry | null = null;
    let photoMaterial: THREE.MeshBasicMaterial | null = null;
    let texture: THREE.Texture | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const init = async () => {
      try {
        let fullTextureSource: HTMLCanvasElement | HTMLImageElement;
        let imgW = width;
        let imgH = height;

        if (sourceCanvas && sourceCanvas.width > 0 && sourceCanvas.height > 0) {
          fullTextureSource = sourceCanvas;
          imgW = sourceCanvas.width;
          imgH = sourceCanvas.height;
        } else if (imageUrl) {
          const img = new Image();
          img.src = imageUrl;
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error("Could not load image for 3D ocean flow."));
          });
          fullTextureSource = img;
          imgW = img.naturalWidth || width;
          imgH = img.naturalHeight || height;
        } else {
          // Codec-agnostic procedural ocean canvas fallback when browser cannot preview the raw stream
          const synth = document.createElement("canvas");
          const aspect = Math.max(0.4, Math.min(2.5, (width || 16) / Math.max(1, height || 9)));
          synth.width = Math.round(aspect >= 1 ? 360 : 360 * aspect);
          synth.height = Math.round(aspect >= 1 ? 360 / aspect : 360);
          const sctx = synth.getContext("2d");
          if (!sctx) throw new Error("Fallback 2D context unavailable.");
          const grad = sctx.createLinearGradient(0, 0, synth.width, synth.height);
          grad.addColorStop(0, "#0ea5e9");
          grad.addColorStop(0.5, "#14b8a6");
          grad.addColorStop(1, "#a3e635");
          sctx.fillStyle = grad;
          sctx.fillRect(0, 0, synth.width, synth.height);
          fullTextureSource = synth;
          imgW = width || synth.width;
          imgH = height || synth.height;
        }

        if (disposed) return;

        const imageAspect = Math.max(0.1, imgW / Math.max(1, imgH));
        const { cols, rows } = computeGridDimensions(imageAspect);
        const count = cols * rows;

        // High-quality bicubic sampling canvas for accurate particle hues
        const pixelSourceCanvas = document.createElement("canvas");
        pixelSourceCanvas.width = cols;
        pixelSourceCanvas.height = rows;
        const sampleCtx = pixelSourceCanvas.getContext("2d", { willReadFrequently: true });
        if (!sampleCtx) throw new Error("Sampling 2D context unavailable.");
        sampleCtx.imageSmoothingEnabled = true;
        sampleCtx.imageSmoothingQuality = "high";
        sampleCtx.drawImage(fullTextureSource, 0, 0, cols, rows);
        const sampledPixels = sampleCtx.getImageData(0, 0, cols, rows).data;

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
        const maxDpr = window.innerWidth <= 768 ? 3 : 2.5;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
        renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

        texture = new THREE.Texture(fullTextureSource);
        texture.colorSpace = THREE.LinearSRGBColorSpace;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 1);
        texture.needsUpdate = true;

        const imagePositions = new Float32Array(count * 3);
        const globePositions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const phases = new Float32Array(count);
        const waveDelays = new Float32Array(count);

        for (let i = 0; i < count; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const u = (col + 0.5) / cols;
          const v = (row + 0.5) / rows;
          const offset = i * 3;
          const p = i * 4;
          colors[offset] = sampledPixels[p] / 255;
          colors[offset + 1] = sampledPixels[p + 1] / 255;
          colors[offset + 2] = sampledPixels[p + 2] / 255;
          phases[i] = u * 6.28318 + v * 3.14159;
          // Smooth diagonal ocean tide sweep
          waveDelays[i] = Math.min(1, Math.max(0, u * 0.62 + v * 0.38));
        }

        const basePlane = new THREE.PlaneGeometry(1, 1);
        geometry = new THREE.InstancedBufferGeometry();
        geometry.index = basePlane.index;
        geometry.attributes.position = basePlane.attributes.position;
        geometry.attributes.uv = basePlane.attributes.uv;
        geometry.instanceCount = count;
        basePlane.dispose();

        geometry.setAttribute("aImagePos", new THREE.InstancedBufferAttribute(imagePositions, 3));
        geometry.setAttribute("aGlobePos", new THREE.InstancedBufferAttribute(globePositions, 3));
        geometry.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
        geometry.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
        geometry.setAttribute("aWaveDelay", new THREE.InstancedBufferAttribute(waveDelays, 1));

        const uFlow = { value: 1 };
        const uTime = { value: 0 };
        const uSpin = { value: 0 };
        const uGlobeRadius = { value: 0.68 };
        const uPetalBloom = { value: 0 };
        const uParticleSize = { value: new THREE.Vector2(0.01, 0.01) };
        const uFlowParticleSize = { value: new THREE.Vector2(0.014, 0.014) };

        backMaterial = new THREE.ShaderMaterial({
          vertexShader: OCEAN_VERTEX_SHADER,
          fragmentShader: OCEAN_FRAGMENT_SHADER,
          uniforms: {
            uFlow,
            uTime,
            uSpin,
            uGlobeRadius,
            uPetalBloom,
            uParticleSize,
            uFlowParticleSize,
            uPass: { value: -1.0 },
          },
          transparent: true,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
        });

        frontMaterial = new THREE.ShaderMaterial({
          vertexShader: OCEAN_VERTEX_SHADER,
          fragmentShader: OCEAN_FRAGMENT_SHADER,
          uniforms: {
            uFlow,
            uTime,
            uSpin,
            uGlobeRadius,
            uPetalBloom,
            uParticleSize,
            uFlowParticleSize,
            uPass: { value: 1.0 },
          },
          transparent: true,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
        });

        const backParticleMesh = new THREE.Mesh(geometry, backMaterial);
        backParticleMesh.frustumCulled = false;
        backParticleMesh.renderOrder = 0;

        const frontParticleMesh = new THREE.Mesh(geometry, frontMaterial);
        frontParticleMesh.frustumCulled = false;
        frontParticleMesh.renderOrder = 1;

        photoGeometry = new THREE.PlaneGeometry(1, 1);
        photoMaterial = new THREE.MeshBasicMaterial({
          map: texture,
          toneMapped: false,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          opacity: 0,
        });
        const photoMesh = new THREE.Mesh(photoGeometry, photoMaterial);
        photoMesh.renderOrder = 2;

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
        camera.position.z = 4;
        scene.add(backParticleMesh);
        scene.add(frontParticleMesh);
        scene.add(photoMesh);

        const activeGeometry = geometry;
        const activePhotoMaterial = photoMaterial;
        const activeRenderer = renderer;
        const initialYaw = 0;

        const layout = (stageAspect: number) => {
          // Match exact contain bounds of State 4 so final image appears full-size with zero jump
          const imageHalfHeight = Math.min(1.0, stageAspect / imageAspect);
          const imageHalfWidth = imageHalfHeight * imageAspect;
          const globeRadius = Math.min(0.62, stageAspect * 0.72);
          const posAttr = activeGeometry.getAttribute("aImagePos");
          const sphereAttr = activeGeometry.getAttribute("aGlobePos");
          const yawCos = Math.cos(initialYaw);
          const yawSin = Math.sin(initialYaw);
          const tilt = -0.24;

          for (let i = 0; i < posAttr.count; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = (col + 0.5) / cols;
            const y = (row + 0.5) / rows;
            // Wrap the picture around the globe, so it reads as the same image while it turns
            const sphereY = 1 - y * 2;
            const ringRadius = Math.sqrt(Math.max(0, 1 - sphereY * sphereY));
            const angle = (x - 0.5) * Math.PI * 2;
            const sx = Math.sin(angle) * ringRadius;
            const sz = Math.cos(angle) * ringRadius;
            const spunX = sx * yawCos + sz * yawSin;
            const spunZ = -sx * yawSin + sz * yawCos;

            posAttr.setXYZ(i, (x - 0.5) * imageHalfWidth * 2, (0.5 - y) * imageHalfHeight * 2, 0);
            sphereAttr.setXYZ(
              i,
              spunX * globeRadius,
              (sphereY * Math.cos(tilt) - spunZ * Math.sin(tilt)) * globeRadius,
              (sphereY * Math.sin(tilt) + spunZ * Math.cos(tilt)) * globeRadius,
            );
          }

          posAttr.needsUpdate = true;
          sphereAttr.needsUpdate = true;
          uGlobeRadius.value = globeRadius;
          uParticleSize.value.set(
            ((imageHalfWidth * 2) / cols) * 1.04,
            ((imageHalfHeight * 2) / rows) * 1.04,
          );
          const sphereTile = ((2 * Math.PI * globeRadius) / cols) * 1.45;
          uFlowParticleSize.value.set(sphereTile, sphereTile);
          photoMesh.scale.set(imageHalfWidth * 2, imageHalfHeight * 2, 1);
        };

        const resize = () => {
          if (disposed || !stage || !activeRenderer) return;
          const w = Math.max(stage.clientWidth, 1);
          const h = Math.max(stage.clientHeight, 1);
          const aspect = w / h;
          activeRenderer.setSize(w, h, false);
          camera.left = -aspect;
          camera.right = aspect;
          camera.top = 1;
          camera.bottom = -1;
          camera.updateProjectionMatrix();
          layout(aspect);
        };

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(stage);
        resize();

        // Pre-compile shaders & upload texture before frame 1 to prevent mid-animation frame drops
        photoMesh.frustumCulled = false;
        photoMesh.visible = true;
        activeRenderer.compile(scene, camera);
        photoMesh.visible = false;

        const startTime = performance.now();
        let lastTick = startTime;
        // Start from the flat photo and lift off into the globe
        flowCurrentRef.current = 0;
        flowVelocityRef.current = 0;
        let spin = 0;

        const tick = (now: number) => {
          if (disposed) return;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) * 0.001));
          lastTick = now;
          const elapsed = (now - startTime) * 0.001;

          // Determine smooth target flow purely in RAF (zero React re-render overhead):
          // - In continuousFlow (video processing): keep breathing between ocean sphere & petal wave bloom
          //   until `settling` becomes true when the job finishes.
          // - In standard image mode: 0..38% ocean swirl -> 38..80% lay flat -> 80..100% crisp reveal.
          let targetFlow = 0;
          let targetBloom = 0;
          if (isHoldingRef.current) {
            targetFlow = 1;
            targetBloom = continuousFlowRef.current ? 0.5 : 0;
          } else if (continuousFlowRef.current && !settlingRef.current) {
            targetFlow = 0.88 + 0.12 * Math.sin(elapsed * 0.9);
            targetBloom = 0.5 - 0.5 * Math.cos(elapsed * 0.85);
          } else if (settlingRef.current) {
            targetFlow = 0;
            targetBloom = 0;
          } else {
            // Lift into the globe, float, then settle back: one continuous curve over progress
            const p = progressRef.current;
            const ease = (from: number, to: number) => {
              const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
              return t * t * t * (t * (t * 6 - 15) + 10);
            };
            targetFlow = ease(6, 30) * (1 - ease(46, 86));
          }

          // Critically damped spring: speed changes gradually even when progress jumps in steps
          const stiffness = settlingRef.current ? 90 : isHoldingRef.current ? 70 : 60;
          flowVelocityRef.current +=
            (stiffness * (targetFlow - flowCurrentRef.current) -
              2 * Math.sqrt(stiffness) * flowVelocityRef.current) *
            dt;
          flowCurrentRef.current = Math.max(
            0,
            Math.min(1, flowCurrentRef.current + flowVelocityRef.current * dt),
          );
          if (
            Math.abs(flowCurrentRef.current - targetFlow) < 0.0015 &&
            Math.abs(flowVelocityRef.current) < 0.01
          ) {
            flowCurrentRef.current = targetFlow;
            flowVelocityRef.current = 0;
          }
          bloomCurrentRef.current +=
            (targetBloom - bloomCurrentRef.current) * (1 - Math.exp(-4 * dt));

          const fVal = flowCurrentRef.current;
          uFlow.value = fVal;
          uPetalBloom.value = bloomCurrentRef.current * fVal;
          uTime.value = elapsed;
          spin += dt * 0.6 * fVal;
          uSpin.value = spin;
          const photoOpacity = highResolutionMix(fVal);
          activePhotoMaterial.opacity = photoOpacity;
          photoMesh.visible = photoOpacity > 0.001;

          if (hudRef.current) {
            // Hide the processing bar/HUD smoothly as soon as the assembled image appears
            const hudOpacity =
              isHoldingRef.current || progressRef.current < 46
                ? 1
                : Math.max(0, 1 - Math.min(1, photoOpacity * 2.5));
            hudRef.current.style.opacity = hudOpacity.toFixed(3);
            hudRef.current.style.transform = `translateY(${((1 - hudOpacity) * 10).toFixed(1)}px)`;
          }

          activeRenderer.render(scene, camera);
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        canvas.dataset.ready = "true";
      } catch (err) {
        console.warn("[ParticleGlobeLoader] WebGL unavailable, using fallback loader:", err);
        if (!disposed) setFallbackMode(true);
      }
    };

    void init();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      geometry?.dispose();
      backMaterial?.dispose();
      frontMaterial?.dispose();
      photoGeometry?.dispose();
      photoMaterial?.dispose();
      texture?.dispose();
      renderer?.dispose();
    };
  }, [imageUrl, sourceCanvas, width, height]);

  const handlePressStart = () => {
    isHoldingRef.current = true;
    setIsHoldingGlobe(true);
  };

  const handlePressEnd = () => {
    if (!isHoldingRef.current) return;
    isHoldingRef.current = false;
    setIsHoldingGlobe(false);
  };

  if (fallbackMode) {
    return (
      <>
        {imageUrl && (
          <img
            src={imageUrl}
            alt="Original image being processed"
            className="absolute inset-0 size-full object-contain opacity-30"
          />
        )}
        <PulsingLoader
          progress={safeProgress}
          indeterminate={indeterminate}
          label={label}
          sublabel={sublabel}
        />
      </>
    );
  }

  return (
    <div
      ref={stageRef}
      className="relative size-full overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(circle at 50% 45%, rgba(215, 244, 255, 0.42) 0%, rgba(244, 249, 252, 0.35) 55%, rgba(255, 255, 255, 0.72) 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        role="button"
        tabIndex={0}
        aria-label="Hold to swirl transparent ocean flow"
        onPointerDown={handlePressStart}
        onPointerUp={handlePressEnd}
        onPointerLeave={handlePressEnd}
        onPointerCancel={handlePressEnd}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            handlePressStart();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            handlePressEnd();
          }
        }}
        className="relative z-10 block size-full cursor-crosshair touch-none outline-none"
      />

      {/* Lightweight translucent bottom status HUD (hides cleanly once image becomes visible) */}
      <div
        ref={hudRef}
        role="status"
        aria-live="polite"
        className="pointer-events-none absolute inset-x-3 bottom-3 z-20 mx-auto max-w-md rounded-xl border border-[#0b0f0d]/20 px-3.5 py-2 shadow-[0_6px_20px_rgba(11,15,13,0.12)]"
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.86)",
          color: "#0b0f0d",
          willChange: "opacity, transform",
        }}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-md border border-[#0b0f0d]"
              style={{ backgroundColor: "#d0f471" }}
            >
              <Sparkles className="size-3.5" style={{ color: "#0b0f0d" }} />
            </span>
            <div className="min-w-0">
              <div
                className="flex items-center gap-1.5 font-bold truncate"
                style={{ color: "#0b0f0d" }}
              >
                <span className="truncate">{isHoldingGlobe ? "Swirling ocean flow" : label}</span>
                <ProcessingDots color="#0b0f0d" gap="2.5px" size="3.5px" />
              </div>
              <div className="text-[10px] font-mono truncate" style={{ color: "#26302b" }}>
                {sublabel} · Hold to swirl
              </div>
            </div>
          </div>

          {!indeterminate && (
          <span
            className="shrink-0 rounded-full border border-[#0b0f0d]/30 px-2 py-0.5 text-[11px] font-mono font-extrabold"
            style={{ backgroundColor: "#d0f471", color: "#0b0f0d" }}
          >
            {safeProgress}%
          </span>
          )}
        </div>

        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0b0f0d]/10">
          <div
            className={`h-full rounded-full ${indeterminate ? "px-indeterminate" : "transition-[width] duration-150 ease-linear"}`}
            style={{
              width: indeterminate ? "40%" : `${safeProgress}%`,
              background: "linear-gradient(90deg, #38bdf8 0%, #2dd4bf 50%, #d0f471 100%)",
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ParticleGlobeLoader;
