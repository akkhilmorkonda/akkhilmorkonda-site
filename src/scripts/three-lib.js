// The one place three.js is imported. Only the pieces the scenes use are listed, so the bundler can drop
// the rest: when a script needs a new THREE.Something, add it here.
import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, Box3, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HalfFloatType,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NoToneMapping, Object3D, OrthographicCamera, PCFShadowMap, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry, PointLight,
  Points, Quaternion, RepeatWrapping, Scene, ShaderMaterial, Shape, ShapeGeometry, Sprite, SpriteMaterial, TubeGeometry,
  Vector2, Vector3, WebGLRenderTarget, WebGLRenderer, sRGBEncoding,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ACESFilmicToneMappingShader } from 'three/examples/jsm/shaders/ACESFilmicToneMappingShader.js';
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const THREE = {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, Box3, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HalfFloatType,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NoToneMapping, Object3D, OrthographicCamera, PCFShadowMap, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry, PointLight,
  Points, Quaternion, RepeatWrapping, Scene, ShaderMaterial, Shape, ShapeGeometry, Sprite, SpriteMaterial, TubeGeometry,
  Vector2, Vector3, WebGLRenderTarget, WebGLRenderer, sRGBEncoding,
  EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, RoundedBoxGeometry, ACESFilmicToneMappingShader,
  HorizontalBlurShader, VerticalBlurShader, mergeBufferGeometries,
};

/** Load a model from public/models (meshopt-compressed by tools/compress-glb.mjs); resolves with its scene. */
export const loadModel = url => new Promise((res, rej) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(url, g => res(g.scene), undefined, rej));
