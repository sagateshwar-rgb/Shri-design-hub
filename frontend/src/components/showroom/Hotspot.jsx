import { useMemo } from "react";
import { Html } from "@react-three/drei";

/**
 * A pulsing gold marker anchored to a 3D point. Clicking opens the craft popup.
 * Uses drei's <Html distanceFactor> so the marker keeps a consistent size on screen.
 */
export default function Hotspot({ position, label, onClick, testid }) {
  const style = useMemo(
    () => ({
      transform: "translate(-50%, -50%)",
      pointerEvents: "auto",
      cursor: "pointer",
    }),
    []
  );

  return (
    <Html position={position} center distanceFactor={7} zIndexRange={[20, 0]} style={style}>
      <button
        type="button"
        onClick={onClick}
        data-testid={testid}
        className="hotspot-btn group"
        aria-label={label}
      >
        <span className="hotspot-ring" />
        <span className="hotspot-dot" />
        <span className="hotspot-label">{label}</span>
      </button>
    </Html>
  );
}
