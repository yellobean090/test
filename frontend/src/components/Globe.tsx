import { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import * as THREE from 'three';

export interface GlobeHandle {
  zoomToLocation: (lat: number, lng: number, _label: string) => void;
  resetView: () => void;
}

interface Props {
  className?: string;
}

// Geocode a location string to lat/lng using a free nominatim API
export async function geocodeLocation(location: string): Promise<{ lat: number; lng: number; display: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'LeadHunt/1.0' } });
    const data = await res.json();
    if (!data.length) return null;
    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), display: data[0].display_name };
  } catch {
    return null;
  }
}

const GlobeComponent = forwardRef<GlobeHandle, Props>(({ className }, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    globe: THREE.Mesh;
    atmosphere: THREE.Mesh;
    stars: THREE.Points;
    pinGroup: THREE.Group;
    animFrame: number;
    targetQuat: THREE.Quaternion | null;
    targetCamZ: number;
    currentCamZ: number;
    isZooming: boolean;
    autoRotate: boolean;
    pulseRing: THREE.Mesh | null;
    pulseT: number;
  } | null>(null);

  const GLOBE_RADIUS = 1.5;
  const DEFAULT_CAM_Z = 4.2;
  const ZOOM_CAM_Z = 2.6;

  const latLngToVec3 = (lat: number, lng: number, r: number): THREE.Vector3 => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  };

  const buildGlobeTexture = (): THREE.Texture => {
    const size = 2048;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size / 2;
    const ctx = canvas.getContext('2d')!;

    // Deep ocean base
    ctx.fillStyle = '#030d1a';
    ctx.fillRect(0, 0, size, size / 2);

    // Ocean depth gradient overlay
    const oceanGrad = ctx.createRadialGradient(size / 2, size / 4, 0, size / 2, size / 4, size / 2);
    oceanGrad.addColorStop(0, 'rgba(0,40,90,0.4)');
    oceanGrad.addColorStop(1, 'rgba(0,10,30,0)');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, size, size / 2);

    // Land masses — simplified world geography
    ctx.fillStyle = '#0a2a14';
    ctx.strokeStyle = '#1aff8840';
    ctx.lineWidth = 0.8;

    const land: [number, number, number, number][] = [
      // North America
      [0.08, 0.12, 0.18, 0.38],
      // South America
      [0.15, 0.5, 0.12, 0.35],
      // Europe
      [0.42, 0.1, 0.1, 0.2],
      // Africa
      [0.44, 0.3, 0.13, 0.38],
      // Asia (large)
      [0.52, 0.08, 0.32, 0.45],
      // Australia
      [0.73, 0.55, 0.12, 0.18],
      // Greenland
      [0.18, 0.04, 0.08, 0.12],
      // Antarctica (bottom strip)
      [0, 0.88, 1, 0.12],
    ];

    land.forEach(([x, y, w, h]) => {
      const px = x * size, py = y * (size / 2), pw = w * size, ph = h * (size / 2);
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 12);
      ctx.fill();
      ctx.stroke();
    });

    // City glow dots
    const cities = [
      [0.21, 0.22], [0.17, 0.26], [0.14, 0.28], // NA
      [0.47, 0.17], [0.45, 0.19], [0.49, 0.15], // Europe
      [0.65, 0.25], [0.72, 0.28], [0.68, 0.32], [0.74, 0.38], // Asia
      [0.5, 0.38], [0.48, 0.42], // Middle East/Africa
      [0.76, 0.58], // Australia
    ];

    cities.forEach(([cx, cy]) => {
      const x = cx * size, y = cy * (size / 2);
      const g = ctx.createRadialGradient(x, y, 0, x, y, 6);
      g.addColorStop(0, 'rgba(180,255,200,0.9)');
      g.addColorStop(0.4, 'rgba(100,220,160,0.4)');
      g.addColorStop(1, 'rgba(0,255,100,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 6, y - 6, 12, 12);
    });

    // Grid lines (latitude/longitude)
    ctx.strokeStyle = 'rgba(26,255,136,0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 12; i++) {
      const x = (i / 12) * size;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size / 2); ctx.stroke();
    }
    for (let i = 0; i <= 6; i++) {
      const y = (i / 6) * (size / 2);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    }

    return new THREE.CanvasTexture(canvas);
  };

  const buildStars = (): THREE.Points => {
    const geo = new THREE.BufferGeometry();
    const count = 3000;
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 40 + Math.random() * 20;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      const brightness = 0.5 + Math.random() * 0.5;
      const isBlue = Math.random() > 0.7;
      colors[i * 3] = isBlue ? brightness * 0.7 : brightness;
      colors[i * 3 + 1] = isBlue ? brightness * 0.8 : brightness;
      colors[i * 3 + 2] = isBlue ? brightness : brightness * 0.8;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.85 });
    return new THREE.Points(geo, mat);
  };

  useEffect(() => {
    if (!mountRef.current) return;
    const el = mountRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, el.clientWidth / el.clientHeight, 0.1, 200);
    camera.position.z = DEFAULT_CAM_Z;

    // Globe
    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 80, 80);
    const globeMat = new THREE.MeshPhongMaterial({
      map: buildGlobeTexture(),
      specular: new THREE.Color(0x1aff88),
      specularMap: undefined,
      shininess: 18,
      emissive: new THREE.Color(0x001a08),
      emissiveIntensity: 0.3,
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globe);

    // Atmosphere glow
    const atmGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.08, 64, 64);
    const atmMat = new THREE.MeshPhongMaterial({
      color: new THREE.Color(0x0a2fff),
      transparent: true,
      opacity: 0.07,
      side: THREE.FrontSide,
    });
    const atmosphere = new THREE.Mesh(atmGeo, atmMat);
    scene.add(atmosphere);

    // Outer rim glow
    const rimGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.15, 64, 64);
    const rimMat = new THREE.MeshPhongMaterial({
      color: new THREE.Color(0x1aff88),
      transparent: true,
      opacity: 0.025,
      side: THREE.BackSide,
    });
    scene.add(new THREE.Mesh(rimGeo, rimMat));

    // Lighting
    const ambient = new THREE.AmbientLight(0x111122, 1.2);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(5, 3, 5);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0x0a3fff, 0.4);
    fill.position.set(-5, -2, -3);
    scene.add(fill);

    // Stars
    const stars = buildStars();
    scene.add(stars);

    // Pin group
    const pinGroup = new THREE.Group();
    scene.add(pinGroup);

    const state = {
      renderer, scene, camera, globe, atmosphere, stars, pinGroup,
      animFrame: 0,
      targetQuat: null as THREE.Quaternion | null,
      targetCamZ: DEFAULT_CAM_Z,
      currentCamZ: DEFAULT_CAM_Z,
      isZooming: false,
      autoRotate: true,
      pulseRing: null as THREE.Mesh | null,
      pulseT: 0,
    };
    sceneRef.current = state;

    // Animate
    const animate = () => {
      state.animFrame = requestAnimationFrame(animate);

      // Auto-rotate when not zooming
      if (state.autoRotate) {
        globe.rotation.y += 0.0015;
        atmosphere.rotation.y += 0.0015;
      }

      // Smooth quaternion slerp
      if (state.targetQuat) {
        globe.quaternion.slerp(state.targetQuat, 0.04);
        atmosphere.quaternion.copy(globe.quaternion);
        const diff = globe.quaternion.angleTo(state.targetQuat);
        if (diff < 0.001) { state.targetQuat = null; state.autoRotate = false; }
      }

      // Smooth camera zoom
      if (Math.abs(state.currentCamZ - state.targetCamZ) > 0.001) {
        state.currentCamZ += (state.targetCamZ - state.currentCamZ) * 0.05;
        camera.position.z = state.currentCamZ;
      }

      // Pulse ring
      if (state.pulseRing) {
        state.pulseT += 0.025;
        const s = 1 + Math.sin(state.pulseT) * 0.25;
        state.pulseRing.scale.set(s, s, s);
        (state.pulseRing.material as THREE.MeshBasicMaterial).opacity = 0.4 + Math.sin(state.pulseT) * 0.3;
      }

      stars.rotation.y += 0.00005;
      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(state.animFrame);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  const zoomToLocation = useCallback((lat: number, lng: number, _label: string) => {
    const state = sceneRef.current;
    if (!state) return;

    // Clear existing pins
    state.pinGroup.clear();
    state.pulseRing = null;

    const pos = latLngToVec3(lat, lng, GLOBE_RADIUS);

    // Pin spike
    const spikeGeo = new THREE.ConeGeometry(0.02, 0.18, 8);
    const spikeMat = new THREE.MeshBasicMaterial({ color: 0xff3333 });
    const spike = new THREE.Mesh(spikeGeo, spikeMat);
    spike.position.copy(pos.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.09));
    spike.lookAt(new THREE.Vector3(0, 0, 0));
    spike.rotateX(Math.PI);
    state.pinGroup.add(spike);

    // Pin head
    const headGeo = new THREE.SphereGeometry(0.045, 16, 16);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xff3333 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.copy(pos.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.22));
    state.pinGroup.add(head);

    // Pulse ring
    const ringGeo = new THREE.RingGeometry(0.06, 0.1, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff6666, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(pos.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.22));
    ring.lookAt(new THREE.Vector3(0, 0, 0));
    state.pinGroup.add(ring);
    state.pulseRing = ring;
    state.pulseT = 0;

    // Glow halo on surface
    const haloGeo = new THREE.CircleGeometry(0.12, 32);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xff2200, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.copy(pos.clone().normalize().multiplyScalar(GLOBE_RADIUS + 0.01));
    halo.lookAt(new THREE.Vector3(0, 0, 0));
    state.pinGroup.add(halo);

    // Compute target rotation to bring pin to front-center
    const targetDir = pos.clone().normalize();
    const globeForward = new THREE.Vector3(0, 0, 1);
    const rotAxis = new THREE.Vector3().crossVectors(targetDir, globeForward).normalize();
    const rotAngle = targetDir.angleTo(globeForward);

    const currentGlobeQuat = state.globe.quaternion.clone();
    const deltaQuat = new THREE.Quaternion().setFromAxisAngle(rotAxis, rotAngle);
    state.targetQuat = deltaQuat.multiply(currentGlobeQuat);
    state.targetCamZ = ZOOM_CAM_Z;
    state.autoRotate = false;
    state.isZooming = true;

    // After zoom, stop zooming flag
    setTimeout(() => { if (state) state.isZooming = false; }, 2500);
  }, []);

  const resetView = useCallback(() => {
    const state = sceneRef.current;
    if (!state) return;
    state.pinGroup.clear();
    state.pulseRing = null;
    state.targetQuat = null;
    state.targetCamZ = DEFAULT_CAM_Z;
    state.autoRotate = true;
  }, []);

  useImperativeHandle(ref, () => ({ zoomToLocation, resetView }), [zoomToLocation, resetView]);

  return <div ref={mountRef} className={className} style={{ width: '100%', height: '100%' }} />;
});

GlobeComponent.displayName = 'Globe';
export default GlobeComponent;
