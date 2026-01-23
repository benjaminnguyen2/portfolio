import { useGLTF } from "@react-three/drei";
import { useEffect } from "react";
import "../../globals.css";


export function Envelope() {
  const gltf = useGLTF("/assets/envelope.glb");

  useEffect(() => {
    console.log("GLTF loaded:", gltf);
    console.log("Scene children:", gltf.scene.children.map((c) => c.name));
    console.log("Nodes keys:", Object.keys(gltf.nodes));
  }, [gltf]);
  gltf.scene.scale.set(2, 2, 2);
  // This always renders the entire file if it loaded
  return <primitive object={gltf.scene} />;


}

useGLTF.preload("/assets/envelope.glb");




