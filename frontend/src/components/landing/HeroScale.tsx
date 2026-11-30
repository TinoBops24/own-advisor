"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { gsap } from "gsap";
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShadowMaterial,
  WebGLRenderer,
  type BufferGeometry,
  type Object3D,
} from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { RecommendationStrength, Verdict } from "@/lib/api-client";

const MODEL = "/images/glasshouse/results-balance.glb";
const RADIANS = Math.PI / 180;

// The tilt follows the verdict and how clear it is, not the raw score: the money checks
// can turn a borderline score into a clear Rent, and the needle must say the same thing
const STRENGTH_TILT: Record<RecommendationStrength, number> = { low: 9, moderate: 14, "moderate-high": 20, high: 26 };

export function tiltFor(score: number, verdict: Verdict, strength: RecommendationStrength): number {
  if (verdict === "buy") return -STRENGTH_TILT[strength];
  if (verdict === "rent") return STRENGTH_TILT[strength];
  return Math.max(-3, Math.min(3, -((score - 50) / 50) * 30));
}

function prepareModel(model: Object3D) {
  const finishes = new Map<MeshStandardMaterial, MeshPhysicalMaterial>();
  model.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
    const source = node.material;
    let physical = finishes.get(source);
    if (!physical) {
      if (source instanceof MeshPhysicalMaterial) {
        physical = source;
      } else {
        physical = new MeshPhysicalMaterial();
        MeshStandardMaterial.prototype.copy.call(physical, source);
        physical.clearcoat = source.metalness > .2 ? .24 : .08;
        physical.clearcoatRoughness = Math.max(.15, source.roughness);
        physical.anisotropy = source.name === "Satin champagne" ? .29 : 0;
        if (source.name === "Forest stone") physical.color.multiplyScalar(.72);
        source.dispose();
      }
      finishes.set(source, physical);
    }
    node.material = physical;
    node.castShadow = !physical.transparent && physical.transmission === 0;
    node.receiveShadow = true;
  });
}

function disposeModel(model: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<MeshPhysicalMaterial>();
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    geometries.add(node.geometry);
    materials.add(node.material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    material.map?.dispose();
    material.dispose();
  });
}

export default function HeroScale({
  score,
  verdict,
  strength,
}: {
  score: number;
  verdict: Verdict;
  strength: RecommendationStrength;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const restart = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const tilt = tiltFor(score, verdict, strength);
  const leaning = verdict === "buy" ? "towards Buy" : verdict === "rent" ? "towards Rent" : "within the close-call band";

  useEffect(() => {
    const host = surface.current;
    if (!host) return;
    setStatus("loading");
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setStatus("unavailable");
      return;
    }

    let active = true;
    let instrument: Object3D | undefined;
    let motion: gsap.core.Timeline | undefined;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scene = new Scene();
    renderer.setClearColor(0, 0);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = .96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    host.append(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const studio = new RoomEnvironment();
    const pmrem = new PMREMGenerator(renderer);
    const environment = pmrem.fromScene(studio, 0, .1, 100, { size: 64 });
    scene.environment = environment.texture;
    scene.environmentIntensity = .63;
    studio.dispose();
    pmrem.dispose();

    const key = new DirectionalLight(0xfff1d9, 2.15);
    key.position.set(-3.6, 5.4, 3.2);
    key.target.position.set(0, .8, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(768, 768);
    key.shadow.camera.left = key.shadow.camera.bottom = -3.2;
    key.shadow.camera.right = key.shadow.camera.top = 3.2;
    key.shadow.camera.near = .1;
    key.shadow.camera.far = 14;
    key.shadow.normalBias = .016;
    key.shadow.bias = -.0003;
    key.shadow.radius = 11;
    scene.add(key, key.target);

    const floor = new Mesh(new PlaneGeometry(14, 9), new ShadowMaterial({ color: 0x061a15, opacity: .43 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -.006;
    floor.receiveShadow = true;
    scene.add(floor);

    const camera = new OrthographicCamera(-3, 3, 2.04, -2.04, .1, 30);
    camera.position.set(.51, 4.2, 11.2);
    camera.lookAt(0, 1.92, 0);
    const render = () => {
      if (active) renderer.render(scene, camera);
    };
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = host;
      if (!width || !height) return;
      camera.left = -2.04 * width / height;
      camera.right = -camera.left;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      renderer.setSize(width, height, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const fail = () => {
      if (!active) return;
      motion?.kill();
      restart.current = null;
      setStatus("unavailable");
    };
    renderer.domElement.addEventListener("webglcontextlost", fail);

    let removePreference = () => {};
    const decoder = new DRACOLoader().setDecoderPath("/vendor/draco/").setWorkerLimit(1);
    new GLTFLoader().setDRACOLoader(decoder).load(MODEL, ({ scene: model }) => {
      decoder.dispose();
      if (!active) {
        disposeModel(model);
        return;
      }
      instrument = model;
      const beam = model.getObjectByName("Beam");
      const left = model.getObjectByName("BuyPan");
      const right = model.getObjectByName("RentPan");
      if (!beam || !left || !right) {
        fail();
        return;
      }
      prepareModel(model);
      model.getObjectByName("Interior_light")?.add(new PointLight(0xffc47e, .19, .48, 2));
      scene.add(model);

      const applyAngle = (degrees: number) => {
        beam.rotation.z = -degrees * RADIANS;
        left.rotation.z = right.rotation.z = -beam.rotation.z;
        host.dataset.tilt = degrees.toFixed(3);
        render();
      };
      const settle = () => {
        motion?.kill();
        applyAngle(tilt);
      };
      restart.current = () => {
        motion?.kill();
        if (preference.matches) {
          settle();
          return;
        }
        const balance = { angle: 0 };
        applyAngle(0);
        motion = gsap.timeline({ onUpdate: () => applyAngle(balance.angle) })
          .to(balance, { angle: tilt * 1.105, duration: .63, ease: "power2.inOut" })
          .to(balance, { angle: tilt * .972, duration: .31, ease: "sine.inOut" })
          .to(balance, { angle: tilt * 1.009, duration: .23, ease: "sine.inOut" })
          .to(balance, { angle: tilt, duration: .18, ease: "sine.out" });
      };
      preference.addEventListener("change", settle);
      removePreference = () => preference.removeEventListener("change", settle);
      setStatus("ready");
      restart.current();
    }, undefined, () => {
      decoder.dispose();
      fail();
    });

    return () => {
      active = false;
      motion?.kill();
      restart.current = null;
      removePreference();
      observer.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", fail);
      if (instrument) disposeModel(instrument);
      floor.geometry.dispose();
      floor.material.dispose();
      key.shadow.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [tilt]);

  return (
    <figure className="scale-stage">
      {status === "ready" && (
        <button type="button" onClick={() => restart.current?.()} title="Play the scale animation again; your result stays" className="bal-replay scale-replay">
          <Play width={14} height={14} aria-hidden="true" />
          Replay
        </button>
      )}
      <div className="scale-visual" role="img" aria-label={`Balance scale tipped ${leaning}`}>
        <div ref={surface} className="scale-render" data-render-state={status} />
        {status === "ready" && (
          <span className="scale-dial" aria-hidden="true">
            <span>Too close to call</span><span>Buy</span><span>Rent</span>
          </span>
        )}
        {status === "unavailable" && <span className="scale-unavailable">3D view unavailable</span>}
      </div>
    </figure>
  );
}
