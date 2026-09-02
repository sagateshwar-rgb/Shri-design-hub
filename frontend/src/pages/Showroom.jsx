import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import Scene from "@/components/showroom/Scene";
import ShowroomHUD from "@/components/showroom/ShowroomHUD";
import LeadCaptureModal from "@/components/showroom/LeadCaptureModal";

/**
 * Public home screen. Renders the Three.js canvas at exactly w-full × h-[85vh]
 * so the interior space is guaranteed visible on mount — no clicks needed.
 */
export default function Showroom() {
  const [room, setRoom] = useState("living");
  const [hotspot, setHotspot] = useState(null);

  return (
    <div className="w-full bg-[#08070a]" data-testid="virtual-showroom">
      <div
        className="relative w-full"
        style={{ height: "85vh", minHeight: "520px" }}
        data-testid="showroom-canvas-wrapper"
      >
        <Canvas
          shadows="soft"
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            alpha: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          camera={{ position: [2, 3.2, 9.5], fov: 55 }}
          style={{ width: "100%", height: "100%", display: "block" }}
          data-testid="showroom-canvas"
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
      </div>

      {/* Trust strip below the canvas */}
      <section
        className="border-t border-[#1a1a1a] bg-[#0A0A0A]"
        data-testid="showroom-trust-strip"
      >
        <div className="mx-auto max-w-[1400px] px-6 py-8 grid grid-cols-1 md:grid-cols-4 gap-6 text-center md:text-left">
          <TrustItem k="Zero" v="Middlemen · in-house factory" />
          <TrustItem k="45 Days" v="Guaranteed handover, in writing" />
          <TrustItem k="IS:710" v="Calibrated BWP Marine Plywood" />
          <TrustItem k="Hettich · Hafele" v="Genuine imported fittings" />
        </div>
      </section>

      <LeadCaptureModal />
    </div>
  );
}

function TrustItem({ k, v }) {
  return (
    <div>
      <div className="font-serif text-2xl text-[#D4AF37]">{k}</div>
      <div className="text-xs uppercase tracking-[0.18em] text-[#a0a0a0] mt-1">{v}</div>
    </div>
  );
}
