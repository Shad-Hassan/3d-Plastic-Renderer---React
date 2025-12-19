import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { useState, useMemo } from 'react';
import * as THREE from 'three';

const COLORS = [
  { name: 'Pantone 7606 C', hex: '#C4A77D' },
  { name: 'Pantone 5783 C', hex: '#A7B799' },
  { name: 'Pantone 5513 C', hex: '#8BA3A2' },
  { name: 'Pantone 9224 C', hex: '#E8E4DC' },
];

function createRoundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;

  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  return shape;
}

function ContainerModel({ lidColor }: { lidColor: string }) {
  const lidColorDark = new THREE.Color(lidColor).multiplyScalar(0.65);

  // Dimensions
  const width = 2.4;
  const depth = 1.6;
  const baseHeight = 0.55;
  const lidTotalHeight = 0.38;
  const cornerRadius = 0.18;

  const baseShape = useMemo(() => createRoundedRectShape(width, depth, cornerRadius), []);
  const lidOuterShape = useMemo(() => createRoundedRectShape(width + 0.04, depth + 0.04, cornerRadius * 1.1), []);
  const lidInnerShape = useMemo(() => createRoundedRectShape(width - 0.12, depth - 0.12, cornerRadius * 0.8), []);
  const contentShape = useMemo(() => createRoundedRectShape(width - 0.12, depth - 0.12, cornerRadius * 0.8), []);

  return (
    <group position={[0, 0, 0]} rotation={[0, -Math.PI / 5.5, 0]}>

      {/* ===== BASE CONTAINER - Frosted translucent ===== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -baseHeight / 2, 0]}>
        <extrudeGeometry args={[baseShape, {
          depth: baseHeight,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.03,
          bevelSegments: 4
        }]} />
        <meshPhysicalMaterial
          color="#d0dce8"
          transparent
          opacity={0.72}
          roughness={0.15}
          clearcoat={0.2}
          envMapIntensity={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Inner dark content band */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -baseHeight / 2 + 0.05, 0]}>
        <extrudeGeometry args={[contentShape, {
          depth: baseHeight * 0.65,
          bevelEnabled: false
        }]} />
        <meshStandardMaterial color="#0a0a28" roughness={0.4} />
      </mesh>

      {/* ===== WHITE SEAL RING ===== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, baseHeight / 2 - 0.015, 0]}>
        <extrudeGeometry args={[baseShape, {
          depth: 0.05,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.01,
          bevelSegments: 2
        }]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} />
      </mesh>

      {/* ===== LID - Smooth rounded bevel like real tiffin ===== */}
      <group position={[0, baseHeight / 2 + 0.035, 0]}>

        {/* Lid main body - heavy rounded bevel for smooth dome edge */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <extrudeGeometry args={[lidOuterShape, {
            depth: lidTotalHeight,
            bevelEnabled: true,
            bevelThickness: 0.06,
            bevelSize: 0.06,
            bevelSegments: 8
          }]} />
          <meshPhysicalMaterial
            color={lidColor}
            roughness={0.1}
            metalness={0.01}
            clearcoat={0.9}
            clearcoatRoughness={0.1}
            envMapIntensity={0.6}
          />
        </mesh>

        {/* Lid inner recessed surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
          <extrudeGeometry args={[lidInnerShape, {
            depth: lidTotalHeight - 0.1,
            bevelEnabled: true,
            bevelThickness: 0.025,
            bevelSize: 0.025,
            bevelSegments: 4
          }]} />
          <meshPhysicalMaterial
            color={lidColorDark}
            roughness={0.12}
            clearcoat={0.85}
            clearcoatRoughness={0.12}
            envMapIntensity={0.5}
          />
        </mesh>

        {/* ===== CLASPS - 4 sides with curved edges ===== */}

        {/* Front clasp (long side along X) */}
        <group position={[0, 0.05, depth / 2 + 0.05]}>
          <mesh>
            <boxGeometry args={[width * 0.75 - 0.07, 0.32, 0.07]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          {/* Bottom curved edge */}
          <mesh position={[0, -0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, width * 0.75 - 0.07, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          {/* Left end cap */}
          <mesh position={[-(width * 0.75) / 2 + 0.035, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          {/* Right end cap */}
          <mesh position={[(width * 0.75) / 2 - 0.035, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          {/* Top ridge */}
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[width * 0.55, 0.06, 0.08]} />
            <meshStandardMaterial color={lidColor} roughness={0.18} />
          </mesh>
        </group>

        {/* Back clasp (long side along X) */}
        <group position={[0, 0.05, -depth / 2 - 0.05]}>
          <mesh>
            <boxGeometry args={[width * 0.75 - 0.07, 0.32, 0.07]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, width * 0.75 - 0.07, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[-(width * 0.75) / 2 + 0.035, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[(width * 0.75) / 2 - 0.035, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[width * 0.55, 0.06, 0.08]} />
            <meshStandardMaterial color={lidColor} roughness={0.18} />
          </mesh>
        </group>

        {/* Left side clasp (short side along Z) */}
        <group position={[-width / 2 - 0.05, 0.05, 0]}>
          <mesh>
            <boxGeometry args={[0.07, 0.32, depth * 0.75 - 0.07]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, depth * 0.75 - 0.07, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -(depth * 0.75) / 2 + 0.035]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, (depth * 0.75) / 2 - 0.035]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.08, 0.06, depth * 0.55]} />
            <meshStandardMaterial color={lidColor} roughness={0.18} />
          </mesh>
        </group>

        {/* Right side clasp (short side along Z) */}
        <group position={[width / 2 + 0.05, 0.05, 0]}>
          <mesh>
            <boxGeometry args={[0.07, 0.32, depth * 0.75 - 0.07]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, depth * 0.75 - 0.07, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -(depth * 0.75) / 2 + 0.035]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, (depth * 0.75) / 2 - 0.035]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.32, 16]} />
            <meshStandardMaterial color={lidColor} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.08, 0.06, depth * 0.55]} />
            <meshStandardMaterial color={lidColor} roughness={0.18} />
          </mesh>
        </group>

      </group>
    </group>
  );
}

export default function Container3D() {
  const [selectedColor, setSelectedColor] = useState(COLORS[0].hex);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 gap-8">
      <div className="flex gap-4">
        {COLORS.map((color) => (
          <button
            key={color.hex}
            onClick={() => setSelectedColor(color.hex)}
            className={`w-12 h-12 rounded-full cursor-pointer transition-all ${
              selectedColor === color.hex
                ? 'ring-2 ring-zinc-400 ring-offset-2 ring-offset-white scale-110'
                : 'hover:scale-105'
            }`}
            style={{ backgroundColor: color.hex }}
            title={color.name}
          />
        ))}
      </div>

      <div className="w-full max-w-3xl h-[600px] rounded-lg overflow-hidden">
        <Canvas
          camera={{ position: [3.2, 1.8, 3.2], fov: 38 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
        >
          <color attach="background" args={['#ffffff']} />

          {/* Minimal soft lighting */}
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 5, 5]} intensity={0.5} />

          <ContainerModel lidColor={selectedColor} />

          <ContactShadows
            position={[0, -0.35, 0]}
            opacity={0.25}
            scale={5}
            blur={2.5}
            far={2}
          />

          <OrbitControls
            enablePan={false}
            minDistance={3}
            maxDistance={8}
            minPolarAngle={Math.PI / 5}
            maxPolarAngle={Math.PI / 2.2}
            target={[0, 0.2, 0]}
          />
          <Environment preset="studio" environmentIntensity={0.4} />
        </Canvas>
      </div>
    </div>
  );
}
