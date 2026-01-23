

"use client";

import { Canvas } from "@react-three/fiber";
import { ScrollControls } from "@react-three/drei";
import { Suspense } from "react";
import { EnvelopeSequence } from "./EnvelopeSequence";
import { OrbitControls } from "@react-three/drei";

export function Scene() {
  return (
    <div className="fixed inset-0" style={{ margin:0 , display:"flex", justifyContent: "center", alignItems: "center",  height: "100vh" }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 45, near: 0.1, far: 100 }}
                        onCreated={({ camera }) => {
                        camera.lookAt(0, 0, 0);
                        camera.updateProjectionMatrix();
        }}>
             {/* Soft fill so things never go black */}
        <ambientLight intensity={0.8} />

        {/* Key light */}
        <directionalLight position={[3, 3, 5]} intensity={2.0} />

        {/* Rim/back light (helps separate silhouette) */}
        <directionalLight position={[-3, 2, -2]} intensity={1.2} />

        {/* Optional: if materials are dark */}
        {/* <hemisphereLight intensity={0.6} /> */}

        <Suspense fallback={null}>
          <ScrollControls pages={3} damping={0.15}>
            <EnvelopeSequence />
            <axesHelper args={[2]} />
            {/* <OrbitControls /> */}
          </ScrollControls>
        </Suspense>
      </Canvas>
    </div>
  );
}
