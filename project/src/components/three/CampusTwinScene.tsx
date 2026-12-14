import { useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { CAMPUS_BUILDINGS } from '@/lib/campusData';
import { CROWD_COLORS } from '@/lib/types';
import type { CampusStats } from '@/lib/types';

interface TwinSceneProps {
  stats: CampusStats;
  selectedBuildingId: string | null;
  selectedFloorId: string | null;
  onSelectBuilding: (id: string) => void;
  onSelectFloor: (id: string) => void;
}

interface BuildingMeshProps {
  building: (typeof CAMPUS_BUILDINGS)[number];
  occupancy: { floorId: string; level: string; activeCheckIns: number }[];
  selected: boolean;
  hoveredFloorId: string | null;
  onSelectBuilding: (id: string) => void;
  onSelectFloor: (id: string) => void;
}

interface FloorPlateProps {
  building: BuildingMeshProps['building'];
  floorIndex: number;
  width: number;
  depth: number;
  level: string;
  count: number;
  selected: boolean;
  onSelect: () => void;
}

const CONCRETE = '#b9b5ad';
const CONCRETE_LIGHT = '#d5d1c8';
const CONCRETE_DARK = '#77746d';
const STONE = '#817d73';
const GLASS = '#1d3440';
const METAL = '#4c5758';
const ASPHALT = '#252a2b';
const CURB = '#9b978e';
const WALKWAY = '#b7b1a4';
const LAWN = '#60745b';
const LAWN_DARK = '#3f5144';
const STATUS_EMISSIVE = 0.18;

function statusColor(level: string) {
  return level === 'high' ? CROWD_COLORS.high.hex : level === 'moderate' ? CROWD_COLORS.moderate.hex : CROWD_COLORS.low.hex;
}

function WindowUnit({ position, rotation = [0, 0, 0], width = 0.48, height = 0.38 }: { position: [number, number, number]; rotation?: [number, number, number]; width?: number; height?: number }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[width, height, 0.035]} />
        <meshPhysicalMaterial color={GLASS} roughness={0.18} metalness={0.42} clearcoat={0.55} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.024]}>
        <boxGeometry args={[0.035, height + 0.04, 0.018]} />
        <meshStandardMaterial color={METAL} roughness={0.38} metalness={0.72} />
      </mesh>
      <mesh position={[0, 0, 0.026]}>
        <boxGeometry args={[width + 0.04, 0.035, 0.018]} />
        <meshStandardMaterial color={METAL} roughness={0.38} metalness={0.72} />
      </mesh>
    </group>
  );
}

function WindowBand({ width, depth, y, floorIndex }: { width: number; depth: number; y: number; floorIndex: number }) {
  const frontCount = Math.max(4, Math.floor(width / 0.74));
  const sideCount = Math.max(2, Math.floor(depth / 0.82));
  const front = Array.from({ length: frontCount }, (_, index) => (index - (frontCount - 1) / 2) * 0.74);
  const side = Array.from({ length: sideCount }, (_, index) => (index - (sideCount - 1) / 2) * 0.82);

  return (
    <group>
      {front.map((x) => (
        <WindowUnit key={`front-${floorIndex}-${x}`} position={[x, y, depth / 2 + 0.035]} />
      ))}
      {front.map((x) => (
        <WindowUnit key={`back-${floorIndex}-${x}`} position={[x, y, -depth / 2 - 0.035]} />
      ))}
      {side.map((z) => (
        <WindowUnit key={`right-${floorIndex}-${z}`} position={[width / 2 + 0.035, y, z]} rotation={[0, Math.PI / 2, 0]} width={0.5} />
      ))}
      {side.map((z) => (
        <WindowUnit key={`left-${floorIndex}-${z}`} position={[-width / 2 - 0.035, y, z]} rotation={[0, Math.PI / 2, 0]} width={0.5} />
      ))}
    </group>
  );
}

function Balcony({ width, depth, y, side = 1 }: { width: number; depth: number; y: number; side?: number }) {
  const balconyWidth = Math.min(1.65, width * 0.38);
  return (
    <group position={[side * width * 0.28, y, depth / 2 + 0.22]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[balconyWidth, 0.1, 0.72]} />
        <meshStandardMaterial color={STONE} roughness={0.74} metalness={0.08} />
      </mesh>
      {[-0.31, 0.31].map((z) => (
        <mesh key={z} position={[0, 0.42, z]}>
          <boxGeometry args={[balconyWidth, 0.035, 0.035]} />
          <meshStandardMaterial color={METAL} roughness={0.28} metalness={0.78} />
        </mesh>
      ))}
      {[-balconyWidth / 2, 0, balconyWidth / 2].flatMap((x) => [-0.31, 0.31].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 0.42, z]}>
          <cylinderGeometry args={[0.018, 0.018, 0.78, 8]} />
          <meshStandardMaterial color={METAL} roughness={0.28} metalness={0.78} />
        </mesh>
      )))}
    </group>
  );
}

function FloorPlate({ building, floorIndex, width, depth, level, count, selected, onSelect }: FloorPlateProps) {
  const floorHeight = 0.82;
  const y = floorIndex * floorHeight + floorHeight / 2;
  const glow = statusColor(level);
  const isCentral = building.style === 'central';
  const floorWidth = floorIndex >= 2 && building.style === 'wing' ? width - 0.1 : width;
  const floorDepth = floorIndex >= 2 && building.style === 'wing' ? depth - 0.08 : depth;

  return (
    <group position={[0, y, 0]}>
      <mesh
        castShadow
        receiveShadow
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
      >
        <boxGeometry args={[floorWidth, floorHeight - 0.09, floorDepth]} />
        <meshStandardMaterial color={selected ? CONCRETE_LIGHT : building.color || CONCRETE} roughness={0.72} metalness={0.06} />
      </mesh>
      <mesh position={[0, -floorHeight / 2 + 0.035, depth / 2 + 0.045]}>
        <boxGeometry args={[floorWidth + 0.08, 0.075, 0.075]} />
        <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={count > 0 ? STATUS_EMISSIVE : 0.02} roughness={0.42} />
      </mesh>
      <WindowBand width={floorWidth - 0.3} depth={floorDepth - 0.18} y={0.04} floorIndex={floorIndex} />
      <mesh position={[0, -floorHeight / 2 + 0.08, 0]}>
        <boxGeometry args={[floorWidth + 0.03, 0.06, floorDepth + 0.03]} />
        <meshStandardMaterial color={CONCRETE_DARK} roughness={0.78} metalness={0.05} />
      </mesh>
      {floorIndex > 0 && floorIndex % 2 === 1 && !isCentral && <Balcony width={floorWidth} depth={floorDepth} y={-0.04} side={floorIndex % 4 === 1 ? 1 : -1} />}
      {count > 0 && (
        <mesh position={[floorWidth / 2 + 0.16, 0.2, floorDepth / 2 + 0.14]}>
          <sphereGeometry args={[0.085, 18, 18]} />
          <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={0.75} roughness={0.35} />
        </mesh>
      )}
      <Html position={[floorWidth / 2 + 0.3, 0.12, floorDepth / 2 + 0.16]} center distanceFactor={19} zIndexRange={[8, 0]}>
        <button
          aria-label={`Select floor ${floorIndex + 1}`}
          onClick={onSelect}
          className={`rounded-full border px-1 py-0.5 text-[8px] font-semibold tabular-nums backdrop-blur transition ${
            selected ? 'scale-110 border-cyan-300 bg-cyan-500/25 text-cyan-100' : 'border-white/15 bg-slate-950/75 text-slate-300'
          }`}
        >
          F{floorIndex + 1} · {count}
        </button>
      </Html>
    </group>
  );
}

function CentralEntrance({ width, depth }: { width: number; depth: number }) {
  const entranceWidth = Math.min(2.1, width * 0.38);
  return (
    <group position={[0, 0, depth / 2 + 0.18]}>
      <mesh position={[0, 0.86, 0.39]}>
        <boxGeometry args={[0.92, 1.68, 0.04]} />
        <meshPhysicalMaterial color={GLASS} roughness={0.12} metalness={0.38} clearcoat={0.7} />
      </mesh>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 0.9, 0.4]} castShadow>
          <boxGeometry args={[0.14, 1.85, 0.35]} />
          <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.62} metalness={0.08} />
        </mesh>
      ))}
      <mesh position={[0, 1.9, 0.4]} castShadow>
        <boxGeometry args={[entranceWidth, 0.18, 0.62]} />
        <meshStandardMaterial color={METAL} roughness={0.3} metalness={0.72} />
      </mesh>
      <mesh position={[0, 1.82, 0.25]} castShadow>
        <boxGeometry args={[2.55, 0.1, 1.1]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.66} />
      </mesh>
      <mesh position={[0, 0.08, 0.46]}>
        <boxGeometry args={[0.72, 0.18, 0.04]} />
        <meshStandardMaterial color={METAL} roughness={0.28} metalness={0.82} />
      </mesh>
    </group>
  );
}

function RoofDetail({ width, depth, height, central }: { width: number; depth: number; height: number; central: boolean }) {
  return (
    <group position={[0, height + 0.1, 0]}>
      <mesh castShadow>
        <boxGeometry args={[width + 0.16, 0.16, depth + 0.16]} />
        <meshStandardMaterial color={CONCRETE_LIGHT} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[width * 0.72, 0.22, depth * 0.68]} />
        <meshStandardMaterial color={CONCRETE_DARK} roughness={0.7} />
      </mesh>
      {central && (
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[width * 0.32, 0.34, depth * 0.3]} />
          <meshStandardMaterial color={METAL} roughness={0.36} metalness={0.68} />
        </mesh>
      )}
    </group>
  );
}

function BuildingMesh({ building, occupancy, selected, hoveredFloorId, onSelectBuilding, onSelectFloor }: BuildingMeshProps) {
  const [width, depth] = building.size;
  const floors = building.floors.length;
  const floorHeight = 0.82;
  const height = floors * floorHeight;
  const central = building.style === 'central';

  return (
    <group position={[building.position[0], 0, building.position[1]]}>
      <mesh position={[0, -0.17, 0]} receiveShadow>
        <boxGeometry args={[width + 0.7, 0.22, depth + 0.7]} />
        <meshStandardMaterial color={STONE} roughness={0.9} metalness={0.04} />
      </mesh>
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <boxGeometry args={[width + 0.34, 0.12, depth + 0.34]} />
        <meshStandardMaterial color={WALKWAY} roughness={0.86} metalness={0.04} />
      </mesh>
      {building.floors.map((floor, index) => {
        const occupancyEntry = occupancy.find((entry) => entry.floorId === floor.id);
        return (
          <FloorPlate
            key={floor.id}
            building={building}
            floorIndex={index}
            width={width}
            depth={depth}
            level={occupancyEntry?.level ?? 'low'}
            count={occupancyEntry?.activeCheckIns ?? 0}
            selected={hoveredFloorId === floor.id}
            onSelect={() => {
              onSelectBuilding(building.id);
              onSelectFloor(floor.id);
            }}
          />
        );
      })}
      {central && <CentralEntrance width={width} depth={depth} />}
      <RoofDetail width={width} depth={depth} height={height} central={central} />
      <mesh position={[0, -0.025, depth / 2 + 1.22]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[Math.min(width * 0.64, 3.8), 2.45]} />
        <meshStandardMaterial color={LAWN} roughness={1} />
      </mesh>
      <Html position={[0, height + 0.58, 0]} center distanceFactor={18} zIndexRange={[10, 0]}>
        <button
          aria-label={`Select ${building.shortName}`}
          onClick={() => onSelectBuilding(building.id)}
          className={`whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[9px] font-semibold tracking-wide backdrop-blur transition ${
            selected ? 'border-cyan-300/70 bg-cyan-500/25 text-cyan-100' : 'border-white/15 bg-slate-950/80 text-slate-300 hover:border-cyan-300/50 hover:text-cyan-100'
          }`}
        >
          {building.shortName}
        </button>
      </Html>
    </group>
  );
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.14, 1.1, 10]} />
        <meshStandardMaterial color="#5b493b" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <sphereGeometry args={[0.68, 16, 12]} />
        <meshStandardMaterial color="#416149" roughness={0.96} />
      </mesh>
      <mesh position={[0.28, 1.48, 0.04]} castShadow>
        <sphereGeometry args={[0.42, 14, 10]} />
        <meshStandardMaterial color="#58745a" roughness={0.96} />
      </mesh>
      <mesh position={[-0.3, 1.42, -0.04]} castShadow>
        <sphereGeometry args={[0.38, 14, 10]} />
        <meshStandardMaterial color="#4b6b51" roughness={0.96} />
      </mesh>
    </group>
  );
}

function Shrub({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[0.28, 12, 8]} />
      <meshStandardMaterial color="#59715a" roughness={1} />
    </mesh>
  );
}

function Road({ position, rotation = 0, length = 25, width = 1.65 }: { position: [number, number, number]; rotation?: number; length?: number; width?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color={ASPHALT} roughness={0.98} metalness={0.02} />
      </mesh>
      <mesh position={[-width / 2 - 0.06, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.1, 0.05, length]} />
        <meshStandardMaterial color={CURB} roughness={0.88} />
      </mesh>
      <mesh position={[width / 2 + 0.06, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.1, 0.05, length]} />
        <meshStandardMaterial color={CURB} roughness={0.88} />
      </mesh>
    </group>
  );
}

function CampusLandscape() {
  const trees: [number, number, number][] = [
    [-11, 0, -7], [-11.5, 0, 5], [11, 0, -6.5], [11.5, 0, 5.6],
    [-4.5, 0, 8.7], [4.5, 0, 8.7], [-12, 0, 10], [12, 0, 10],
  ];
  const shrubs: [number, number, number][] = [
    [-3.4, 0.28, 2.9], [-2.8, 0.28, 3.25], [3.4, 0.28, 2.9], [2.8, 0.28, 3.25],
    [-9.3, 0.28, 2.6], [9.3, 0.28, 2.6], [-8.9, 0.28, -6], [8.9, 0.28, -6],
  ];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28, 0]} receiveShadow>
        <planeGeometry args={[44, 44]} />
        <meshStandardMaterial color={LAWN_DARK} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.255, 2.1]} receiveShadow>
        <planeGeometry args={[18, 11]} />
        <meshStandardMaterial color={LAWN} roughness={1} />
      </mesh>
      <Road position={[0, -0.2, 0]} length={28} width={1.9} />
      <Road position={[0, -0.195, 2.15]} rotation={Math.PI / 2} length={28} width={1.7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.19, 2.1]} receiveShadow>
        <planeGeometry args={[4.8, 4.8]} />
        <meshStandardMaterial color={WALKWAY} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.175, 2.1]} receiveShadow>
        <ringGeometry args={[1.2, 1.52, 48]} />
        <meshStandardMaterial color="#948a78" roughness={0.82} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.165, 2.1]} receiveShadow>
        <circleGeometry args={[1.16, 48]} />
        <meshStandardMaterial color="#6b815e" roughness={1} />
      </mesh>
      {trees.map((position, index) => <Tree key={index} position={position} scale={index % 3 === 0 ? 1.1 : 0.88} />)}
      {shrubs.map((position, index) => <Shrub key={index} position={position} scale={index % 2 === 0 ? 1 : 0.84} />)}
    </group>
  );
}

function CameraFocus({ focus }: { focus: [number, number] | null }) {
  const { camera } = useThree();
  const currentPosition = useMemo(() => new THREE.Vector3(19, 16, 23), []);
  const targetPosition = useMemo(() => new THREE.Vector3(), []);
  const currentTarget = useMemo(() => new THREE.Vector3(0, 0.8, 1.2), []);
  const targetTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const [x, z] = focus ?? [0, 0];
    targetPosition.set(x + 11, 10.5, z + 13);
    targetTarget.set(x * 0.2, 1.45, z * 0.2);
    const ease = Math.min(1, delta * 2.6);
    currentPosition.lerp(targetPosition, ease);
    currentTarget.lerp(targetTarget, ease);
    camera.position.copy(currentPosition);
    camera.lookAt(currentTarget);
  });

  return null;
}

export default function CampusTwinScene({ stats, selectedBuildingId, selectedFloorId, onSelectBuilding, onSelectFloor }: TwinSceneProps) {
  const selected = CAMPUS_BUILDINGS.find((building) => building.id === selectedBuildingId);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [19, 16, 23], fov: 42 }}
      gl={{ antialias: true, alpha: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
    >
      <color attach="background" args={['#c5d0cf']} />
      <fog attach="fog" args={['#c5d0cf', 30, 58]} />
      <Sky distance={450000} sunPosition={[-40, 55, 20]} turbidity={7} rayleigh={1.8} mieCoefficient={0.006} mieDirectionalG={0.8} />
      <hemisphereLight intensity={1.25} color="#eef3f0" groundColor="#56635a" />
      <directionalLight
        position={[-14, 24, 10]}
        intensity={3.1}
        color="#fff6df"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.00025}
      />
      <directionalLight position={[16, 10, -18]} intensity={0.35} color="#b8cfce" />
      <CampusLandscape />
      {CAMPUS_BUILDINGS.map((building) => (
        <BuildingMesh
          key={building.id}
          building={building}
          occupancy={stats.floors.filter((floor) => floor.buildingId === building.id)}
          selected={selectedBuildingId === building.id}
          hoveredFloorId={selectedFloorId}
          onSelectBuilding={onSelectBuilding}
          onSelectFloor={onSelectFloor}
        />
      ))}
      <ContactShadows position={[0, -0.2, 0]} opacity={0.24} scale={38} blur={2.8} far={14} />
      <CameraFocus focus={selected?.position ?? null} />
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={12} maxDistance={48} maxPolarAngle={Math.PI / 2.15} target={[0, 0.8, 1.2]} />
    </Canvas>
  );
}

