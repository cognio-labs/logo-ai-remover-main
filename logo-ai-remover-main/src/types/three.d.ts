declare module "three" {
  export const SRGBColorSpace: string;
  export const LinearSRGBColorSpace: string;
  export const LinearFilter: number;
  export const LinearMipmapLinearFilter: number;

  export class Vector2 {
    x: number;
    y: number;
    constructor(x?: number, y?: number);
    set(x: number, y: number): this;
  }

  export class Texture {
    colorSpace: string;
    generateMipmaps: boolean;
    minFilter: number;
    magFilter: number;
    anisotropy: number;
    needsUpdate: boolean;
    constructor(image?: HTMLImageElement | HTMLCanvasElement);
    dispose(): void;
  }

  export class InstancedBufferAttribute {
    count: number;
    needsUpdate: boolean;
    constructor(array: Float32Array, itemSize: number);
    setXYZ(index: number, x: number, y: number, z: number): this;
  }

  export class BufferGeometry {
    index: unknown;
    attributes: Record<string, unknown>;
    dispose(): void;
  }

  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number);
  }

  export class InstancedBufferGeometry extends BufferGeometry {
    instanceCount: number;
    setAttribute(name: string, attribute: InstancedBufferAttribute): this;
    getAttribute(name: string): InstancedBufferAttribute;
  }

  export class Material {
    dispose(): void;
  }

  export class ShaderMaterial extends Material {
    constructor(parameters?: {
      vertexShader?: string;
      fragmentShader?: string;
      uniforms?: Record<string, { value: unknown }>;
      transparent?: boolean;
      depthWrite?: boolean;
      depthTest?: boolean;
      toneMapped?: boolean;
    });
  }

  export class MeshBasicMaterial extends Material {
    opacity: number;
    constructor(parameters?: {
      map?: Texture;
      toneMapped?: boolean;
      transparent?: boolean;
      depthWrite?: boolean;
      depthTest?: boolean;
      opacity?: number;
    });
  }

  export class Mesh {
    frustumCulled: boolean;
    visible: boolean;
    renderOrder: number;
    scale: { set(x: number, y: number, z: number): void };
    constructor(geometry: BufferGeometry, material: Material);
  }

  export class Scene {
    add(object: Mesh): this;
  }

  export class OrthographicCamera {
    left: number;
    right: number;
    top: number;
    bottom: number;
    position: { z: number };
    constructor(
      left: number,
      right: number,
      top: number,
      bottom: number,
      near: number,
      far: number,
    );
    updateProjectionMatrix(): void;
  }

  export class WebGLRenderer {
    outputColorSpace: string;
    capabilities: {
      getMaxAnisotropy(): number;
    };
    constructor(parameters?: {
      canvas?: HTMLCanvasElement;
      antialias?: boolean;
      alpha?: boolean;
      powerPreference?: string;
    });
    setPixelRatio(value: number): void;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    compile(scene: Scene, camera: OrthographicCamera): void;
    render(scene: Scene, camera: OrthographicCamera): void;
    dispose(): void;
  }
}
