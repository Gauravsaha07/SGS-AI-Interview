import React, { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";

/**
 * Creates a smooth rounded-rectangle Shape centered at (0, 0) for extruded industrial shells.
 */
function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * Purely decorative, precision-crafted 3D Studio Interviewer Robot Bust.
 * Palette: Warm Stone Ceramic (#f5f5f4), Anodized Graphite (#1c1917), Cobalt Blue (#2563eb).
 */
const StudioRobot = () => {
  const bustRef = useRef(null);
  const headRef = useRef(null);
  const voiceBarRef = useRef(null);

  const geometries = useMemo(() => {
    const headShape = createRoundedRectShape(1.52, 1.18, 0.36);
    const headGeo = new THREE.ExtrudeGeometry(headShape, {
      depth: 0.78,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: 0.14,
      bevelThickness: 0.14,
    });
    headGeo.center();

    const visorShape = createRoundedRectShape(1.24, 0.76, 0.22);
    const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    visorGeo.center();

    const chestShape = createRoundedRectShape(2.15, 1.05, 0.34);
    const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
      depth: 0.85,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: 0.14,
      bevelThickness: 0.14,
    });
    chestGeo.center();

    return { headGeo, visorGeo, chestGeo };
  }, []);

  useEffect(() => {
    return () => {
      geometries.headGeo.dispose();
      geometries.visorGeo.dispose();
      geometries.chestGeo.dispose();
    };
  }, [geometries]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (bustRef.current) {
      bustRef.current.position.y = -0.18 + Math.sin(t * 1.25) * 0.055;
      bustRef.current.rotation.y = -0.18 + Math.sin(t * 0.45) * 0.08;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.65) * 0.16;
      headRef.current.rotation.x = 0.04 + Math.sin(t * 0.9) * 0.045;
      headRef.current.rotation.z = Math.cos(t * 0.55) * 0.03;
    }
    if (voiceBarRef.current) {
      const pulse = 0.88 + Math.sin(t * 4.2) * 0.12;
      voiceBarRef.current.scale.x = pulse;
    }
  });

  return (
    <group ref={bustRef} scale={1.12}>
      {/* Upper Torso / Ceramic Chassis */}
      <group position={[0, -0.82, 0]}>
        <mesh geometry={geometries.chestGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#f5f5f4"
            roughness={0.38}
            metalness={0.08}
          />
        </mesh>

        {/* Inner Graphite Collar & Core */}
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.42, 0.52, 0.24, 32]} />
          <meshStandardMaterial color="#1c1917" roughness={0.45} metalness={0.55} />
        </mesh>

        {/* Brushed Titanium Shoulder Caps */}
        <mesh position={[-1.18, 0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.26, 28]} />
          <meshStandardMaterial color="#292524" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[1.18, 0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.26, 28]} />
          <meshStandardMaterial color="#292524" roughness={0.4} metalness={0.6} />
        </mesh>

        {/* Chest Precision Cobalt Acoustic Vent Strip */}
        <mesh position={[0, 0.08, 0.56]}>
          <boxGeometry args={[0.88, 0.12, 0.06]} />
          <meshStandardMaterial color="#1c1917" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.08, 0.595]}>
          <boxGeometry args={[0.54, 0.045, 0.02]} />
          <meshStandardMaterial
            color="#2563eb"
            emissive="#2563eb"
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Subtle Machined Chest Emblem Ring */}
        <mesh position={[-0.68, 0.22, 0.56]}>
          <cylinderGeometry args={[0.09, 0.09, 0.04, 24]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.25} metalness={0.75} />
        </mesh>
      </group>

      {/* Articulated Neck Gimbal */}
      <group position={[0, -0.14, 0]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.28, 0.42, 28]} />
          <meshStandardMaterial color="#292524" roughness={0.42} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.032, 12, 32]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>

      {/* Articulated Sculpted Head */}
      <group ref={headRef} position={[0, 0.68, 0.04]}>
        {/* Matte Ceramic Head Shell */}
        <mesh geometry={geometries.headGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#fafaf9"
            roughness={0.34}
            metalness={0.06}
          />
        </mesh>

        {/* Recessed Smoked Obsidian Optical Visor */}
        <mesh geometry={geometries.visorGeo} position={[0, 0.02, 0.44]}>
          <meshStandardMaterial
            color="#0c0a09"
            roughness={0.14}
            metalness={0.78}
          />
        </mesh>

        {/* Precision Dual Camera-Lens Optics (Realistic, non-cartoonish) */}
        {[-0.3, 0.3].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0.09, 0.54]}>
            {/* Outer machined lens barrel */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.145, 0.145, 0.05, 32]} />
              <meshStandardMaterial color="#292524" roughness={0.3} metalness={0.8} />
            </mesh>
            {/* Subtle Cobalt Aperture Ring */}
            <mesh position={[0, 0, 0.026]}>
              <ringGeometry args={[0.088, 0.115, 32]} />
              <meshStandardMaterial
                color="#3b82f6"
                emissive="#2563eb"
                emissiveIntensity={1.1}
                roughness={0.2}
              />
            </mesh>
            {/* Dark Optical Glass Lens */}
            <mesh position={[0, 0, 0.015]}>
              <sphereGeometry args={[0.085, 24, 24]} />
              <meshStandardMaterial
                color="#09090b"
                roughness={0.08}
                metalness={0.9}
              />
            </mesh>
          </group>
        ))}

        {/* Subtle Voice Waveform Status Strip */}
        <mesh ref={voiceBarRef} position={[0, -0.18, 0.555]}>
          <boxGeometry args={[0.42, 0.032, 0.015]} />
          <meshStandardMaterial
            color="#60a5fa"
            emissive="#2563eb"
            emissiveIntensity={1.0}
            roughness={0.2}
          />
        </mesh>

        {/* Top Crown Sensor Fin */}
        <mesh position={[0, 0.72, -0.05]}>
          <boxGeometry args={[0.38, 0.09, 0.44]} />
          <meshStandardMaterial color="#292524" roughness={0.38} metalness={0.6} />
        </mesh>

        {/* Acoustic Ear Modules (Left & Right) */}
        {[-0.92, 0.92].map((xSide, idx) => (
          <group key={idx} position={[xSide, 0.02, -0.02]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.32, 0.32, 0.18, 28]} />
              <meshStandardMaterial color="#1c1917" roughness={0.42} metalness={0.55} />
            </mesh>
            <mesh position={[0, xSide < 0 ? 0.095 : -0.095, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.02, 24]} />
              <meshStandardMaterial color="#2563eb" roughness={0.35} metalness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Studio Condenser Boom Microphone Arm (Right Side) */}
        <group position={[0.96, -0.08, 0.08]}>
          <mesh position={[0, -0.16, 0.24]} rotation={[0.95, 0, -0.35]}>
            <cylinderGeometry args={[0.022, 0.022, 0.62, 16]} />
            <meshStandardMaterial color="#44403c" roughness={0.35} metalness={0.75} />
          </mesh>
          {/* Condenser Mic Capsule near lower visor */}
          <group position={[-0.24, -0.3, 0.52]} rotation={[0, -0.4, Math.PI / 2.2]}>
            <mesh>
              <capsuleGeometry args={[0.055, 0.12, 8, 16]} />
              <meshStandardMaterial color="#1c1917" roughness={0.4} metalness={0.65} />
            </mesh>
            <mesh position={[0, 0.075, 0]}>
              <cylinderGeometry args={[0.057, 0.057, 0.022, 20]} />
              <meshStandardMaterial
                color="#3b82f6"
                emissive="#2563eb"
                emissiveIntensity={0.8}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Soft Architectural Floor Shadow Disc */}
      <mesh position={[0, -1.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.45, 48]} />
        <meshBasicMaterial color="#d6d3d1" transparent opacity={0.38} />
      </mesh>
    </group>
  );
};

const Hero3DAccent = () => {
  return (
    <div
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0.2, 0.15, 5.2], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[4, 6, 5]} intensity={1.75} color="#ffffff" />
        <directionalLight position={[-4, 2, 3]} intensity={0.85} color="#dbeafe" />
        <pointLight position={[2, -2, 3]} intensity={0.9} color="#fef3c7" />
        <pointLight position={[-3, 1, -2]} intensity={0.9} color="#60a5fa" />
        <StudioRobot />
      </Canvas>
    </div>
  );
};

export default Hero3DAccent;
