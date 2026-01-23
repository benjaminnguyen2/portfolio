"use client";

import * as THREE from "three";
import { useMemo, useRef, useState, useLayoutEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useScroll } from "@react-three/drei";
import type { GLTF } from "three-stdlib";

type GLTFResult = GLTF & {
  scene: THREE.Group;
  nodes: Record<string, THREE.Object3D>;
};

function clamp01(x: number) {
  return Math.min(1, Math.max(0, x));
}
function range(t: number, a: number, b: number) {
  return clamp01((t - a) / (b - a));
}
function smooth(x: number) {
  return x * x * (3 - 2 * x);
}

export function EnvelopeSequence() {
  const gltf = useGLTF("/assets/envelope.glb") as GLTFResult;
  const { nodes } = gltf;

  const scroll = useScroll();
  const { camera } = useThree();

  // Root that we keep centered on screen
  const baseRootRef = useRef<THREE.Group>(null!);

  // Envelope group (what exits)
  const envRef = useRef<THREE.Group>(null!);
  const flapRef = useRef<THREE.Object3D>(null!);

  // Postcard separate so it can stay while envelope exits
  const cardRef = useRef<THREE.Object3D>(null!);

  const [cardPinned, setCardPinned] = useState(false);

  // For centering the imported hierarchy
  const centerOffset = useMemo(() => new THREE.Vector3(), []);
  const box = useMemo(() => new THREE.Box3(), []);

  // Camera down vector for “exit bottom of screen”
  const camDown = useMemo(() => new THREE.Vector3(), []);
  const envStartPos = useMemo(() => new THREE.Vector3(), []);
  const envStartCaptured = useRef(false);

  // WORLD Y rotation correct under parent rotation
  const worldY = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const localAxisY = useMemo(() => new THREE.Vector3(), []);
  const parentWorldQ = useMemo(() => new THREE.Quaternion(), []);
  const invParentWorldQ = useMemo(() => new THREE.Quaternion(), []);
  const qBase = useMemo(() => new THREE.Quaternion(), []);
  const qSpin = useMemo(() => new THREE.Quaternion(), []);
  const qTarget = useMemo(() => new THREE.Quaternion(), []);
  const baseCaptured = useRef(false);
  const axisCaptured = useRef(false);

  // Postcard target positions (in baseRoot local space, i.e. centered stage)
  const cardCenter = useMemo(() => new THREE.Vector3(0, 0, 0.2), []);
  const cardPulled = useMemo(() => new THREE.Vector3(0, 0, 0.9), []);
  const cardDock = useMemo(() => new THREE.Vector3(1.9, 0, 0.6), []); // right side
  const tmp = useMemo(() => new THREE.Vector3(), []);

  // ✅ 1) Compute the GLB center and store offset so everything is centered
  useLayoutEffect(() => {
    // Use the GLTF scene bounds to compute center
    box.setFromObject(gltf.scene);
    box.getCenter(centerOffset);

    // Move baseRoot so that the GLB center sits at (0,0,0)
    if (baseRootRef.current) {
      baseRootRef.current.position.set(-centerOffset.x, -centerOffset.y, -centerOffset.z);
    }
  }, [gltf, box, centerOffset]);

  useFrame((_, delta) => {
    const t = scroll.offset;

    const turnP = smooth(range(t, 0.00, 0.25));   // rotate 180 around Y
    const openP = smooth(range(t, 0.20, 0.45));   // open flap
    const pullP = smooth(range(t, 0.35, 0.70));   // pull postcard out
    const envOutP = smooth(range(t, 0.65, 0.90)); // envelope exits down
    const dockP = smooth(range(t, 0.75, 1.00));   // postcard docks right

    // --- Envelope rotate + exit ---
    if (envRef.current) {
      // Capture base local orientation once
      if (!baseCaptured.current) {
        qBase.copy(envRef.current.quaternion);
        baseCaptured.current = true;
      }

      // Convert world Y into parent-local axis ONCE
      if (!axisCaptured.current) {
        const parent = envRef.current.parent;
        if (parent) {
          parent.getWorldQuaternion(parentWorldQ);
          invParentWorldQ.copy(parentWorldQ).invert();
          localAxisY.copy(worldY).applyQuaternion(invParentWorldQ).normalize();
          axisCaptured.current = true;
        }
      }

      // Rotate 180 degrees around the WORLD green axis
      const angle = THREE.MathUtils.lerp(0, Math.PI, turnP); // use -Math.PI if you want opposite direction
      qSpin.setFromAxisAngle(localAxisY, angle);
      qTarget.copy(qSpin).multiply(qBase);

      const s = 1 - Math.exp(-8 * delta);
      envRef.current.quaternion.slerp(qTarget, s);

      // Capture start position (centered) once
      if (!envStartCaptured.current) {
        envStartPos.copy(envRef.current.position);
        envStartCaptured.current = true;
      }

      // Slide envelope "down the screen" using camera down vector
      camDown.set(0, -1, 0).applyQuaternion(camera.quaternion).normalize();

      const exitDistance = 1001; // increase if it doesn’t fully leave
      const targetPos = envStartPos.clone().addScaledVector(camDown, exitDistance * envOutP);

      envRef.current.position.x = THREE.MathUtils.damp(envRef.current.position.x, targetPos.x, 8, delta);
      envRef.current.position.y = THREE.MathUtils.damp(envRef.current.position.y, targetPos.y, 8, delta);
      envRef.current.position.z = THREE.MathUtils.damp(envRef.current.position.z, targetPos.z, 8, delta);
    }

    // --- Flap open ---
    if (flapRef.current) {
      const targetFlapX = THREE.MathUtils.lerp(0, -Math.PI * 0.9, openP);
      flapRef.current.rotation.x = THREE.MathUtils.damp(
        flapRef.current.rotation.x,
        targetFlapX,
        10,
        delta
      );
    }

    // --- Postcard pull + dock (stays centered while envelope exits) ---
    if (cardRef.current) {
      tmp.copy(cardCenter).lerp(cardPulled, pullP);
      if (!cardPinned) tmp.lerp(cardDock, dockP);

      cardRef.current.position.x = THREE.MathUtils.damp(cardRef.current.position.x, tmp.x, 10, delta);
      cardRef.current.position.y = THREE.MathUtils.damp(cardRef.current.position.y, tmp.y, 10, delta);
      cardRef.current.position.z = THREE.MathUtils.damp(cardRef.current.position.z, tmp.z, 10, delta);

      const targetRY = cardPinned ? 0 : THREE.MathUtils.lerp(0, -0.6, dockP);
      cardRef.current.rotation.y = THREE.MathUtils.damp(cardRef.current.rotation.y, targetRY, 10, delta);
    }
  });

  return (
    // Base orientation for Blender exports (keep if needed)
    <group rotation={[Math.PI / 2, 0, 0]}>
      {/* base root is shifted so the GLB is centered at origin */}
      <group ref={baseRootRef}>
        {/* Envelope group (exits) */}
        <group ref={envRef}>
          <primitive object={nodes.Envelope_Root} />
          <primitive object={nodes.Envelope_Top} ref={flapRef as unknown} />
        </group>

        {/* Postcard (stays while envelope exits, then docks right) */}
        <primitive
          object={nodes.Postcard}
          ref={cardRef as unknown}
          onClick={() => setCardPinned((v) => !v)}
        />
      </group>
    </group>
  );
}

useGLTF.preload("/assets/envelope.glb");
