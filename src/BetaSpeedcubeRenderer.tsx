import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const colors = [0xffffff, 0xffd500, 0xb71234, 0xff5800, 0x009b48, 0x0046ad];

export function BetaSpeedcubeRenderer({ moves }: { moves: string[] }) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<{ scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; cube: THREE.Group } | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xfafafa);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100); camera.position.set(5.2, 4.4, 6.2); camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); host.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x45505c, 2.2)); const light = new THREE.DirectionalLight(0xffffff, 2.4); light.position.set(3, 6, 5); scene.add(light);
    const cube = new THREE.Group(); scene.add(cube);
    const plastic = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.32, metalness: 0.02 });
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const piece = new THREE.Group(); piece.position.set(x * 1.02, y * 1.02, z * 1.02);
      piece.add(new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.96, 0.96, 4, 0.12), plastic));
      const faces = [[0, 0.491, 0, 0, 0], [0, -0.491, 0, Math.PI, 0], [0, 0, 0.491, 0, 0], [0, 0, -0.491, 0, Math.PI], [0.491, 0, 0, 0, Math.PI / 2], [-0.491, 0, 0, 0, -Math.PI / 2]];
      faces.forEach(([px, py, pz, rx, ry], i) => { const material = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.48 }); const sticker = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.025, 4, 0.06), material); sticker.position.set(px, py, pz); sticker.rotation.set(rx, ry, 0); piece.add(sticker); });
      cube.add(piece);
    }
    const resize = () => { const width = host.clientWidth || 420; const height = host.clientHeight || 300; camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); }; resize(); window.addEventListener("resize", resize);
    let frame = 0; const animate = () => { frame = requestAnimationFrame(animate); cube.rotation.y += 0.002; renderer.render(scene, camera); }; animate(); setReady(true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); renderer.dispose(); host.removeChild(renderer.domElement); };
  }, []);

  React.useEffect(() => { const state = sceneRef.current; if (!state || !moves.length) return; }, [moves]);
  return <div className="beta-renderer"><div ref={hostRef} className="beta-canvas" />{!ready && <span>Loading beta renderer…</span>}<small>Beta speedcube renderer · {moves.length} moves</small></div>;
}
