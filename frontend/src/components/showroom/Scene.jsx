import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import Hotspot from "@/components/showroom/Hotspot";

// ------- Reusable modeled pieces --------

function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 30]} />
      <meshPhysicalMaterial
        color="#161211"
        roughness={0.32}
        metalness={0.05}
        clearcoat={0.55}
        clearcoatRoughness={0.42}
        reflectivity={0.35}
        envMapIntensity={0.9}
      />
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

/** Wall with fluted vertical panels: deep precise grooves, premium matte lacquer. */
function FlutedWall({ position, rotation = [0, 0, 0], width = 10, panelCount = 40 }) {
  const panelWidth = width / panelCount;
  return (
    <group position={position} rotation={rotation}>
      {/* Base wall — dark walnut backdrop */}
      <mesh position={[0, 2.5, 0]} receiveShadow>
        <boxGeometry args={[width, 5, 0.1]} />
        <meshPhysicalMaterial
          color="#0f0a06"
          roughness={0.9}
          metalness={0.0}
          clearcoat={0.15}
          clearcoatRoughness={0.7}
        />
      </mesh>
      {/* Fluted panels — deeper (0.18 z-depth) with matte lacquer */}
      {Array.from({ length: panelCount }).map((_, i) => {
        const x = -width / 2 + panelWidth / 2 + i * panelWidth;
        return (
          <mesh key={i} position={[x, 2.5, 0.14]} castShadow receiveShadow>
            <boxGeometry args={[panelWidth * 0.62, 4.85, 0.18]} />
            <meshPhysicalMaterial
              color="#3a2818"
              roughness={0.55}
              metalness={0.08}
              clearcoat={0.4}
              clearcoatRoughness={0.55}
              envMapIntensity={0.75}
            />
          </mesh>
        );
      })}
      {/* Subtle inner recess shadow between panels — thin dark strips */}
      {Array.from({ length: panelCount - 1 }).map((_, i) => {
        const x = -width / 2 + panelWidth + i * panelWidth;
        return (
          <mesh key={`g${i}`} position={[x, 2.5, 0.06]}>
            <boxGeometry args={[panelWidth * 0.18, 4.8, 0.02]} />
            <meshStandardMaterial color="#050302" roughness={1} />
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

/** Silk burnt-orange rug — sheen + soft pile look via physical material */
function Rug() {
  return (
    <group>
      {/* Pile base — slightly raised for depth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.015, 1]} receiveShadow>
        <planeGeometry args={[5.6, 3.6, 40, 26]} />
        <meshPhysicalMaterial
          color="#a8451e"
          roughness={0.95}
          metalness={0}
          sheen={1.0}
          sheenRoughness={0.35}
          sheenColor={new THREE.Color("#f0a06a")}
          clearcoat={0.0}
        />
      </mesh>
      {/* Darker under-shadow strip to sell thickness */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.005, 1]}>
        <planeGeometry args={[5.8, 3.8]} />
        <meshStandardMaterial color="#3a1608" roughness={1} />
      </mesh>
      {/* Border trim (deep burnt) - subtle inner outline */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.022, 1]}>
        <ringGeometry args={[2.55, 2.63, 64]} />
        <meshPhysicalMaterial
          color="#6a2410"
          roughness={0.85}
          sheen={0.6}
          sheenColor={new THREE.Color("#c8734a")}
        />
      </mesh>
    </group>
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
    } else if (room === "kitchen") {
      targetPos.set(6.5, 2.8, 7.0);
      targetLook.set(5, 1.0, -2.0);
    } else {
      // bedroom — face the wardrobe head-on
      targetPos.set(-11, 2.4, 5.0);
      targetLook.set(-11, 1.5, -3.0);
    }

    cam.position.lerp(targetPos, 0.055);
    orbitRef.current.target.lerp(targetLook, 0.055);
    orbitRef.current.update();
  });

  return null;
}

/** Walnut bed platform + rich bedding + fluted headboard */
function Bed({ position }) {
  const walnut = "#2a1508";
  return (
    <group position={position}>
      {/* Platform — dark walnut with clearcoat lacquer */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.4, 4.2]} />
        <meshPhysicalMaterial
          color={walnut}
          roughness={0.42}
          metalness={0.08}
          clearcoat={0.65}
          clearcoatRoughness={0.35}
          envMapIntensity={0.9}
        />
      </mesh>
      {/* Warm gold trim strip on the platform edge */}
      <mesh position={[0, 0.11, 2.11]}>
        <boxGeometry args={[3.22, 0.02, 0.03]} />
        <meshStandardMaterial
          color="#D4AF37"
          emissive="#D4AF37"
          emissiveIntensity={0.15}
          metalness={1}
          roughness={0.25}
        />
      </mesh>

      {/* Fitted sheet — soft cream */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[3.0, 0.15, 4.0]} />
        <meshPhysicalMaterial
          color="#e8ded0"
          roughness={0.95}
          sheen={0.7}
          sheenColor={new THREE.Color("#fff4dd")}
        />
      </mesh>
      {/* Duvet — thicker, offset with a fold ridge */}
      <mesh position={[0, 0.72, 0.4]} castShadow>
        <boxGeometry args={[3.02, 0.22, 3.0]} />
        <meshPhysicalMaterial
          color="#efe6d3"
          roughness={0.9}
          sheen={0.85}
          sheenRoughness={0.35}
          sheenColor={new THREE.Color("#fff2d8")}
        />
      </mesh>
      {/* Fold ridge (higher lip near the pillows) */}
      <mesh position={[0, 0.84, -0.9]} rotation={[0.06, 0, 0]} castShadow>
        <boxGeometry args={[3.02, 0.06, 0.35]} />
        <meshPhysicalMaterial
          color="#f4ecd9"
          roughness={0.88}
          sheen={0.9}
          sheenColor={new THREE.Color("#fff3d8")}
        />
      </mesh>
      {/* Throw blanket at foot — burnt orange silk */}
      <mesh position={[0, 0.66, 1.55]} castShadow>
        <boxGeometry args={[3.05, 0.09, 0.9]} />
        <meshPhysicalMaterial
          color="#a8451e"
          roughness={0.55}
          sheen={1.0}
          sheenRoughness={0.28}
          sheenColor={new THREE.Color("#f0a06a")}
        />
      </mesh>

      {/* Pillows — two big + two accent */}
      {[-0.78, 0.78].map((x) => (
        <mesh key={`pb${x}`} position={[x, 0.9, -1.35]} castShadow>
          <boxGeometry args={[1.15, 0.22, 0.6]} />
          <meshPhysicalMaterial
            color="#f4ecd9"
            roughness={0.9}
            sheen={0.9}
            sheenColor={new THREE.Color("#fff4dd")}
          />
        </mesh>
      ))}
      {[-0.5, 0.5].map((x) => (
        <mesh key={`pa${x}`} position={[x, 1.02, -1.15]} castShadow>
          <boxGeometry args={[0.7, 0.14, 0.42]} />
          <meshPhysicalMaterial
            color="#7a2f14"
            roughness={0.6}
            sheen={0.95}
            sheenRoughness={0.25}
            sheenColor={new THREE.Color("#e69663")}
          />
        </mesh>
      ))}
      {/* Center bolster */}
      <mesh position={[0, 1.02, -1.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 1.4, 24]} />
        <meshPhysicalMaterial
          color="#d8bfa0"
          roughness={0.7}
          sheen={0.85}
          sheenColor={new THREE.Color("#f2d8b0")}
        />
      </mesh>

      {/* Headboard — walnut with fluted panels + brass inlay */}
      <mesh position={[0, 1.3, -2.05]} castShadow>
        <boxGeometry args={[3.4, 2.0, 0.15]} />
        <meshPhysicalMaterial
          color={walnut}
          roughness={0.45}
          clearcoat={0.55}
          clearcoatRoughness={0.35}
        />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[-1.5 + i * 0.33, 1.3, -1.97]}>
          <boxGeometry args={[0.15, 1.9, 0.06]} />
          <meshPhysicalMaterial
            color="#3a2010"
            roughness={0.42}
            clearcoat={0.6}
            clearcoatRoughness={0.3}
            metalness={0.15}
          />
        </mesh>
      ))}
      {/* Brass inlay strip along headboard top */}
      <mesh position={[0, 2.28, -1.97]}>
        <boxGeometry args={[3.42, 0.04, 0.08]} />
        <meshStandardMaterial
          color="#D4AF37"
          emissive="#D4AF37"
          emissiveIntensity={0.2}
          metalness={1}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/**
 * Curated dresser — dark walnut console with a designer glass vase and
 * two luxury parfum bottles. Sits beside the bed.
 */
function DresserWithLuxuryItems({ position }) {
  const walnut = "#2a1508";
  return (
    <group position={position}>
      {/* Dresser body */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.84, 0.55]} />
        <meshPhysicalMaterial
          color={walnut}
          roughness={0.32}
          metalness={0.08}
          clearcoat={0.85}
          clearcoatRoughness={0.22}
          envMapIntensity={1.0}
        />
      </mesh>
      {/* Drawer seam lines */}
      {[0.15, 0.55, 0.72].map((y) => (
        <mesh key={y} position={[0, y, 0.28]}>
          <boxGeometry args={[1.55, 0.008, 0.005]} />
          <meshStandardMaterial color="#100804" />
        </mesh>
      ))}
      {/* Gold pulls */}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.32, 0.29]} castShadow>
          <boxGeometry args={[0.28, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#D4AF37"
            emissiveIntensity={0.25}
            metalness={1}
            roughness={0.18}
          />
        </mesh>
      ))}
      {[-0.35, 0.35].map((x) => (
        <mesh key={`p2-${x}`} position={[x, 0.62, 0.29]} castShadow>
          <boxGeometry args={[0.28, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#D4AF37"
            emissiveIntensity={0.25}
            metalness={1}
            roughness={0.18}
          />
        </mesh>
      ))}
      {/* Countertop — polished top */}
      <mesh position={[0, 0.86, 0]} castShadow>
        <boxGeometry args={[1.65, 0.04, 0.6]} />
        <meshPhysicalMaterial
          color="#1a0f08"
          roughness={0.18}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
          metalness={0.35}
          envMapIntensity={1.4}
        />
      </mesh>

      {/* Designer glass vase (tall, waisted) */}
      <group position={[-0.42, 0.88, 0]}>
        {/* Base */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.14, 0.36, 32]} />
          <meshPhysicalMaterial
            color="#c9dfe6"
            transmission={0.85}
            thickness={0.25}
            roughness={0.05}
            metalness={0}
            ior={1.5}
            envMapIntensity={1.3}
            transparent
            opacity={0.85}
          />
        </mesh>
        {/* Neck */}
        <mesh position={[0, 0.44, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.11, 0.18, 24]} />
          <meshPhysicalMaterial
            color="#c9dfe6"
            transmission={0.85}
            thickness={0.2}
            roughness={0.05}
            ior={1.5}
            transparent
            opacity={0.85}
          />
        </mesh>
        {/* Stems inside */}
        <mesh position={[0.02, 0.65, 0]} rotation={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.008, 0.008, 0.5, 8]} />
          <meshStandardMaterial color="#3d6b2f" roughness={0.8} />
        </mesh>
        <mesh position={[-0.04, 0.6, 0.03]} rotation={[0.1, 0, -0.2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.42, 8]} />
          <meshStandardMaterial color="#3d6b2f" roughness={0.8} />
        </mesh>
        {/* Blooms */}
        <mesh position={[0.08, 0.9, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshPhysicalMaterial
            color="#e8b8a0"
            roughness={0.6}
            sheen={0.6}
            sheenColor={new THREE.Color("#f4d5c2")}
          />
        </mesh>
        <mesh position={[-0.06, 0.83, 0.04]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshPhysicalMaterial
            color="#efc7b0"
            roughness={0.6}
            sheen={0.6}
            sheenColor={new THREE.Color("#f4d5c2")}
          />
        </mesh>
      </group>

      {/* Luxury parfum bottle 1 (tall crystal + gold cap) */}
      <group position={[0.32, 0.88, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[0.12, 0.32, 0.08]} />
          <meshPhysicalMaterial
            color="#f6d69a"
            transmission={0.75}
            thickness={0.15}
            roughness={0.08}
            ior={1.5}
            envMapIntensity={1.2}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <boxGeometry args={[0.09, 0.08, 0.06]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#D4AF37"
            emissiveIntensity={0.3}
            metalness={1}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* Luxury parfum bottle 2 (rounded + silver cap) */}
      <group position={[0.55, 0.88, 0]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <sphereGeometry args={[0.11, 24, 24]} />
          <meshPhysicalMaterial
            color="#e1b4c0"
            transmission={0.72}
            thickness={0.15}
            roughness={0.08}
            ior={1.5}
            envMapIntensity={1.2}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.06, 20]} />
          <meshStandardMaterial color="#c9c4c0" metalness={1} roughness={0.25} />
        </mesh>
      </group>

      {/* Small brass tray under the bottles */}
      <mesh position={[0.42, 0.885, 0]}>
        <boxGeometry args={[0.42, 0.005, 0.22]} />
        <meshStandardMaterial
          color="#c9a253"
          emissive="#8a6b28"
          emissiveIntensity={0.05}
          metalness={1}
          roughness={0.28}
        />
      </mesh>
    </group>
  );
}

/**
 * Fluted Glass Wardrobe — tall carcase with a row of translucent fluted glass shutters
 * and slim gold handles. This is the star of the bedroom preset.
 */
function FlutedGlassWardrobe({ position }) {
  const shutterCount = 4;
  const shutterWidth = 0.88;
  const totalWidth = shutterWidth * shutterCount;
  const height = 2.6;
  return (
    <group position={position}>
      {/* Carcase back */}
      <mesh position={[0, height / 2, -0.29]} castShadow receiveShadow>
        <boxGeometry args={[totalWidth + 0.08, height, 0.05]} />
        <meshStandardMaterial color="#161311" roughness={0.85} />
      </mesh>
      {/* Frame top */}
      <mesh position={[0, height + 0.02, 0]} castShadow>
        <boxGeometry args={[totalWidth + 0.1, 0.06, 0.7]} />
        <meshStandardMaterial color="#0f0d0b" roughness={0.4} metalness={0.4} />
      </mesh>
      {/* Frame bottom */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[totalWidth + 0.1, 0.06, 0.7]} />
        <meshStandardMaterial color="#0f0d0b" roughness={0.4} metalness={0.4} />
      </mesh>

      {/* Shutters — each with fluted glass ribs */}
      {Array.from({ length: shutterCount }).map((_, i) => {
        const x = -totalWidth / 2 + shutterWidth / 2 + i * shutterWidth;
        return (
          <group key={i} position={[x, height / 2, 0.24]}>
            {/* Frame */}
            <mesh castShadow>
              <boxGeometry args={[shutterWidth - 0.03, height - 0.06, 0.05]} />
              <meshStandardMaterial
                color="#241a12"
                roughness={0.5}
                metalness={0.25}
              />
            </mesh>
            {/* Glass fill (translucent warm) */}
            <mesh position={[0, 0, 0.03]}>
              <boxGeometry args={[shutterWidth - 0.12, height - 0.14, 0.02]} />
              <meshPhysicalMaterial
                color="#d8c48a"
                transmission={0.75}
                thickness={0.3}
                roughness={0.35}
                metalness={0}
                ior={1.45}
                transparent
                opacity={0.55}
              />
            </mesh>
            {/* Fluted vertical ribs on the glass */}
            {Array.from({ length: 7 }).map((__, j) => (
              <mesh
                key={j}
                position={[
                  -(shutterWidth - 0.16) / 2 + j * ((shutterWidth - 0.16) / 6),
                  0,
                  0.05,
                ]}
              >
                <boxGeometry args={[0.03, height - 0.2, 0.02]} />
                <meshStandardMaterial
                  color="#f2d8a0"
                  emissive="#e2b96a"
                  emissiveIntensity={0.15}
                  roughness={0.35}
                  metalness={0.35}
                  transparent
                  opacity={0.7}
                />
              </mesh>
            ))}
            {/* Gold slim handle */}
            <mesh position={[shutterWidth * 0.35, -height * 0.15, 0.07]}>
              <boxGeometry args={[0.04, 0.55, 0.03]} />
              <meshStandardMaterial
                color="#D4AF37"
                emissive="#D4AF37"
                emissiveIntensity={0.35}
                metalness={1}
                roughness={0.18}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// -------- End bedroom pieces --------

export default function Scene({ room, onHotspotClick }) {
  const orbitRef = useRef(null);

  return (
    <>
      {/* Sky-ish tone */}
      <color attach="background" args={["#08070a"]} />
      <fog attach="fog" args={["#08070a", 22, 46]} />

      {/* HDR environment map — real-world reflections + IBL global illumination */}
      <Environment preset="apartment" background={false} environmentIntensity={0.55} />

      {/* Base ambient + hemisphere fill (softened, HDR handles most of it) */}
      <ambientLight intensity={0.35} color="#d9b880" />
      <hemisphereLight args={["#f2d09a", "#2a1a10", 0.35]} />

      {/* Warm cove pointlights (tuned for ACES + HDR) */}
      <pointLight position={[-3, 4.4, 0]} color="#f2b955" intensity={70} distance={20} decay={2} castShadow />
      <pointLight position={[5, 4.4, 0]} color="#f6c876" intensity={78} distance={20} decay={2} castShadow />
      <pointLight position={[-3, 4.4, 3]} color="#f5c070" intensity={32} distance={16} decay={2} />
      <pointLight position={[5, 4.4, 3]} color="#f5c070" intensity={36} distance={16} decay={2} />

      {/* Cool spill from the "outside" */}
      <directionalLight position={[8, 6, 8]} intensity={0.65} color="#a9c7ff" />
      <directionalLight position={[-6, 5, 6]} intensity={0.45} color="#f7e3b6" />

      {/* Cove strips along the ceiling */}
      <CoveLight position={[-3, 4.85, -3.5]} size={[6, 0.06, 0.3]} />
      <CoveLight position={[5, 4.85, -3.5]} size={[5.2, 0.06, 0.3]} />
      <CoveLight position={[-3, 4.85, 2]} size={[6, 0.06, 0.3]} />
      <CoveLight position={[5, 4.85, 2]} size={[5.2, 0.06, 0.3]} />
      {/* Bedroom coves */}
      <CoveLight position={[-11, 4.85, -3.5]} size={[5.5, 0.06, 0.3]} />
      <CoveLight position={[-11, 4.85, 2]} size={[5.5, 0.06, 0.3]} />
      {/* Extra warm point lights for the bedroom */}
      <pointLight position={[-11, 4.3, 0]} color="#f4c274" intensity={72} distance={20} decay={2} />
      <pointLight position={[-11, 4.3, 3]} color="#f5c070" intensity={28} distance={16} decay={2} />
      {/* Bedside soft glow above the dresser */}
      <pointLight position={[-6.8, 2.6, -0.5]} color="#f0c266" intensity={22} distance={6} decay={2} />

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

      {/* Bedroom back wall (warm textured) */}
      <mesh position={[-11, 2.5, -3.8]}>
        <boxGeometry args={[7, 5, 0.08]} />
        <meshStandardMaterial color="#1a1310" roughness={0.9} />
      </mesh>

      {/* Left side wall (pushed further left to accommodate bedroom) */}
      <mesh position={[-14.5, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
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

      {/* Bedroom furniture */}
      <FlutedGlassWardrobe position={[-11, 0, -3.4]} />
      <Bed position={[-8.8, 0, -1.0]} />
      <DresserWithLuxuryItems position={[-6.7, 0, -1.3]} />

      {/* Soft contact shadows underneath the hero pieces */}
      <ContactShadows
        position={[-3, 0.01, -1.5]}
        opacity={0.55}
        scale={16}
        blur={2.4}
        far={6}
      />
      <ContactShadows
        position={[5, 0.01, -1.2]}
        opacity={0.55}
        scale={10}
        blur={2.2}
        far={5}
      />
      <ContactShadows
        position={[-9.5, 0.01, -1.5]}
        opacity={0.55}
        scale={12}
        blur={2.4}
        far={5}
      />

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
      {/* Bedroom hotspots */}
      <Hotspot
        position={[-11, 1.6, -3.1]}
        label="Fluted Glass Panels"
        testid="hotspot-fluted-glass"
        onClick={() => onHotspotClick("fluted-glass")}
      />
      <Hotspot
        position={[-9.5, 0.6, -3.0]}
        label="Soft-Close Hettich Slides"
        testid="hotspot-hettich-slides"
        onClick={() => onHotspotClick("hettich-slides")}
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
