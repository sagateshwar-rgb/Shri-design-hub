import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import Scene from "@/components/showroom/Scene";
import ShowroomHUD from "@/components/showroom/ShowroomHUD";
import LeadCaptureModal from "@/components/showroom/LeadCaptureModal";

export default function Showroom() {
  const [room, setRoom] = useState("living");
  const [hotspot, setHotspot] = useState(null);

  return (
    <div
      className="fixed inset-0 top-0 bg-[#08070a] overflow-hidden"
      data-testid="virtual-showroom"
    >
      <Canvas
        shadows
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: false }}
        camera={{ position: [2, 3.2, 9.5], fov: 55 }}
      >
        <Suspense fallback={null}>
          <Scene room={room} onHotspotClick={setHotspot} />
        </Suspense>
      </Canvas>
      <ShowroomHUD
        room={room}
        setRoom={setRoom}
        hotspot={hotspot}
        setHotspot={setHotspot}
      />
      <LeadCaptureModal />
    </div>
  );
}
