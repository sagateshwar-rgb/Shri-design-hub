import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import Hotspot from "@/components/showroom/Hotspot";

// ------- Reusable modeled pieces --------

function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 30]} />
      <meshStandardMaterial color="#141110" roughness={0.75} metalness={0.05} />
    </mesh>
  );
}

function Ceiling() {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 5, 0]}>
      <planeGeometry args={[40, 30]} />
      <meshStandardMaterial color="#0a0a0a" side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Ambient cove strips glowing warm gold */
function CoveLight({ position, size = [6, 0.06, 0.35] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color="#f6c876"
        emissive="#f2b955"
        emissiveIntensity={2.4}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Wall with fluted vertical panels: many thin vertical boxes side by side. */
function FlutedWall({ position, rotation = [0, 0, 0], width = 10, panelCount = 40 }) {
  const panelWidth = width / panelCount;
  return (
    <group position={position} rotation={rotation}>
      {/* Base wall */}
      <mesh position={[0, 2.5, 0]} receiveShadow>
        <boxGeometry args={[width, 5, 0.08]} />
        <meshStandardMaterial color="#1a1613" roughness={0.85} />
      </mesh>
      {/* Fluted panels */}
      {Array.from({ length: panelCount }).map((_, i) => {
        const x = -width / 2 + panelWidth / 2 + i * panelWidth;
        return (
          <mesh key={i} position={[x, 2.5, 0.09]} castShadow>
            <boxGeometry args={[panelWidth * 0.7, 4.8, 0.08]} />
            <meshStandardMaterial color="#2a1f18" roughness={0.55} metalness={0.15} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Acoustic slatted TV console: low unit with horizontal slats on the front face. */
function AcousticSlattedConsole({ position }) {
  const slatCount = 26;
  const consoleWidth = 4.2;
  const consoleHeight = 0.7;
  const slatH = consoleHeight / slatCount;
  return (
    <group position={position}>
      {/* Body */}
      <mesh position={[0, consoleHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[consoleWidth, consoleHeight, 0.55]} />
        <meshStandardMaterial color="#161311" roughness={0.7} />
      </mesh>
      {/* Slats (front face) */}
      {Array.from({ length: slatCount }).map((_, i) => (
        <mesh
          key={i}
          position={[0, slatH / 2 + i * slatH * 1.05 + 0.02, 0.28]}
          castShadow
        >
          <boxGeometry args={[consoleWidth * 0.98, slatH * 0.65, 0.03]} />
          <meshStandardMaterial color="#3a2a1e" roughness={0.6} metalness={0.1} />
        </mesh>
      ))}
      {/* Countertop lip */}
      <mesh position={[0, consoleHeight + 0.02, 0]}>
        <boxGeometry args={[consoleWidth + 0.05, 0.04, 0.6]} />
        <meshStandardMaterial color="#0f0d0b" roughness={0.4} metalness={0.35} />
      </mesh>
      {/* TV on the wall behind */}
      <mesh position={[0, consoleHeight + 1.35, -0.05]}>
        <boxGeometry args={[3.2, 1.7, 0.07]} />
        <meshStandardMaterial color="#050505" emissive="#0a0a0a" roughness={0.2} metalness={0.7} />
      </mesh>
      {/* TV subtle glow */}
      <mesh position={[0, consoleHeight + 1.35, -0.02]}>
        <planeGeometry args={[3.0, 1.55]} />
        <meshStandardMaterial
          color="#1a2434"
          emissive="#1c2a44"
          emissiveIntensity={0.7}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Acrylic modular kitchen island: glossy waterfall-edge slab. */
function KitchenIsland({ position }) {
  return (
    <group position={position}>
      {/* Body */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 1.0, 1.3]} />
        <meshStandardMaterial color="#e8e2d5" roughness={0.15} metalness={0.35} />
      </mesh>
      {/* Waterfall left */}
      <mesh position={[-1.95, 0.5, 0]} castShadow>
        <boxGeometry args={[0.06, 1.02, 1.35]} />
        <meshStandardMaterial color="#f2ecdf" roughness={0.1} metalness={0.45} />
      </mesh>
      {/* Waterfall right */}
      <mesh position={[1.95, 0.5, 0]} castShadow>
        <boxGeometry args={[0.06, 1.02, 1.35]} />
        <meshStandardMaterial color="#f2ecdf" roughness={0.1} metalness={0.45} />
      </mesh>
      {/* Countertop */}
      <mesh position={[0, 1.02, 0]} castShadow>
        <boxGeometry args={[3.95, 0.05, 1.4]} />
        <meshStandardMaterial color="#1c1a17" roughness={0.25} metalness={0.55} />
      </mesh>
      {/* Gold accent handle strips */}
      {[-1.1, 0, 1.1].map((x) => (
        <mesh key={x} position={[x, 0.6, 0.66]}>
          <boxGeometry args={[0.6, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#D4AF37"
            emissiveIntensity={0.3}
            metalness={1}
            roughness={0.2}
          />
        </mesh>
      ))}
      {/* Pendant ceiling lights above island */}
      {[-1, 1].map((x) => (
        <group key={x} position={[x, 3.6, 0]}>
          <mesh>
            <cylinderGeometry args={[0.14, 0.14, 0.35, 24]} />
            <meshStandardMaterial color="#3a2a1e" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <sphereGeometry args={[0.14, 24, 24]} />
            <meshStandardMaterial
              color="#f6c876"
              emissive="#f2b955"
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Rug tying the living room together */
function Rug() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.01, 1]} receiveShadow>
      <planeGeometry args={[5.5, 3.5]} />
      <meshStandardMaterial color="#2a1a12" roughness={0.9} />
    </mesh>
  );
}

/** Camera rig — smoothly moves camera & OrbitControls target when `room` changes. */
function CameraRig({ room, orbitRef }) {
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  useFrame((state) => {
    if (!orbitRef.current) return;
    const cam = state.camera;

    if (room === "living") {
      targetPos.set(-0.5, 2.8, 7.5);
      targetLook.set(-3.2, 1.2, -2.5);
    } else {
      targetPos.set(6.5, 2.8, 7.0);
      targetLook.set(5, 1.0, -2.0);
    }

    cam.position.lerp(targetPos, 0.055);
    orbitRef.current.target.lerp(targetLook, 0.055);
    orbitRef.current.update();
  });

  return null;
}

// ------- Main scene --------

export default function Scene({ room, onHotspotClick }) {
  const orbitRef = useRef(null);

  return (
    <>
      {/* Sky-ish tone */}
      <color attach="background" args={["#08070a"]} />
      <fog attach="fog" args={["#08070a", 18, 42]} />

      {/* Base ambient + hemisphere fill */}
      <ambientLight intensity={1.4} color="#d9b880" />
      <hemisphereLight args={["#f2d09a", "#2a1a10", 0.65]} />

      {/* Warm cove pointlights (R3F 9 uses physically-correct lights → boost intensity) */}
      <pointLight position={[-3, 4.4, 0]} color="#f2b955" intensity={90} distance={20} decay={2} castShadow />
      <pointLight position={[5, 4.4, 0]} color="#f6c876" intensity={100} distance={20} decay={2} castShadow />
      <pointLight position={[-3, 4.4, 3]} color="#f5c070" intensity={40} distance={16} decay={2} />
      <pointLight position={[5, 4.4, 3]} color="#f5c070" intensity={45} distance={16} decay={2} />

      {/* Cool spill from the "outside" to give the mood some contrast */}
      <directionalLight position={[8, 6, 8]} intensity={0.9} color="#a9c7ff" />
      <directionalLight position={[-6, 5, 6]} intensity={0.55} color="#f7e3b6" />

      {/* Cove strips along the ceiling */}
      <CoveLight position={[-3, 4.85, -3.5]} size={[6, 0.06, 0.3]} />
      <CoveLight position={[5, 4.85, -3.5]} size={[5.2, 0.06, 0.3]} />
      <CoveLight position={[-3, 4.85, 2]} size={[6, 0.06, 0.3]} />
      <CoveLight position={[5, 4.85, 2]} size={[5.2, 0.06, 0.3]} />

      <Floor />
      <Ceiling />
      <Rug />

      {/* Living Room back wall (fluted) */}
      <FlutedWall position={[-3, 0, -3.8]} width={9} panelCount={44} />

      {/* Kitchen back wall (plain warm) */}
      <mesh position={[5, 2.5, -3.8]}>
        <boxGeometry args={[8, 5, 0.08]} />
        <meshStandardMaterial color="#1c1815" roughness={0.85} />
      </mesh>

      {/* Left side wall */}
      <mesh position={[-7.5, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[8, 5, 0.08]} />
        <meshStandardMaterial color="#141210" roughness={0.9} />
      </mesh>

      {/* Right side wall */}
      <mesh position={[9.5, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[8, 5, 0.08]} />
        <meshStandardMaterial color="#141210" roughness={0.9} />
      </mesh>

      {/* Living Room furniture */}
      <AcousticSlattedConsole position={[-3, 0, -3.15]} />

      {/* Kitchen furniture */}
      <KitchenIsland position={[5, 0, -1.2]} />

      {/* Hotspots */}
      <Hotspot
        position={[-3, 0.9, -2.75]}
        label="Marine Ply Substrate"
        testid="hotspot-marine-ply"
        onClick={() => onHotspotClick("marine-ply")}
      />
      <Hotspot
        position={[5, 1.15, -0.55]}
        label="Edge-Banding"
        testid="hotspot-edge-banding"
        onClick={() => onHotspotClick("edge-banding")}
      />
      <Hotspot
        position={[1, 4.65, -3.55]}
        label="45-Day Handover"
        testid="hotspot-handover"
        onClick={() => onHotspotClick("handover")}
      />

      <CameraRig room={room} orbitRef={orbitRef} />

      <OrbitControls
        ref={orbitRef}
        enablePan={false}
        enableZoom
        minDistance={3.5}
        maxDistance={11}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.05}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}
