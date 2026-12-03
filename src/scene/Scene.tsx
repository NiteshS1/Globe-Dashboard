import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { SurfaceLabel } from './SurfaceLabel'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Atmosphere, Borders, LandDots, Ocean, Stars, SunTracker } from './Earth'
import { Quakes } from './Quakes'
import { IssLayer, ISS_ALT } from './IssLayer'
import { toVec3 } from '../geo'
import type { Iss, Quake } from '../data'
import type { City } from '../cities'

export interface FlyTarget {
  lat: number
  lon: number
  key: number
}

export interface Layers {
  quakes: boolean
  iss: boolean
  borders: boolean
  cities: boolean
}

const START_DIST = 16
// Fit the globe to the canvas: portrait screens need the camera further back.
function homeDistance(width: number, height: number) {
  const aspect = width / Math.max(1, height)
  const halfV = Math.tan(THREE.MathUtils.degToRad(20))
  return Math.max(width < 820 ? 3.2 : 3.85, 1.22 / (halfV * Math.min(1, aspect)))
}
const ease = (t: number) => 1 - Math.pow(1 - t, 4)

function CameraRig({ fly, follow, iss, onIntroDone }: { fly: FlyTarget | null; follow: boolean; iss: Iss | null; onIntroDone: () => void }) {
  const { camera, size } = useThree()
  const home = homeDistance(size.width, size.height)
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const intro = useRef(0)
  const flyGoal = useRef<THREE.Vector3 | null>(null)
  const done = useRef(false)

  useEffect(() => {
    if (fly) flyGoal.current = toVec3(fly.lat, fly.lon).normalize()
  }, [fly])

  useFrame((_, dt) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (intro.current < 1) {
      intro.current = reduce ? 1 : Math.min(1, intro.current + dt / 3)
      const d = THREE.MathUtils.lerp(START_DIST, home, ease(intro.current))
      camera.position.setLength(d)
      if (intro.current >= 1 && !done.current) {
        done.current = true
        onIntroDone()
      }
    }

    let goal: THREE.Vector3 | null = null
    if (follow && iss) goal = toVec3(iss.lat, iss.lon, ISS_ALT).normalize()
    else if (flyGoal.current) goal = flyGoal.current

    if (goal) {
      const len = camera.position.length()
      const dir = camera.position.clone().normalize()
      dir.lerp(goal, Math.min(1, dt * (follow ? 1.5 : 2.6))).normalize()
      camera.position.copy(dir.multiplyScalar(len))
      if (!follow && camera.position.clone().normalize().angleTo(goal) < 0.004) flyGoal.current = null
      controls?.update()
    }
  })
  return null
}

function CityPins({ cities }: { cities: City[] }) {
  return (
    <>
      {cities.map((c) => (
        <group key={c.name}>
          <mesh position={toVec3(c.lat, c.lon, 0.004)}>
            <sphereGeometry args={[0.006, 12, 12]} />
            <meshBasicMaterial color={new THREE.Color(1.8, 1.8, 1.8)} toneMapped={false} />
          </mesh>
          <SurfaceLabel position={toVec3(c.lat, c.lon, 0.012)} center={false}>
            <div className="pin">{c.name}</div>
          </SurfaceLabel>
        </group>
      ))}
    </>
  )
}

interface Props {
  quakes: Quake[]
  iss: Iss | null
  trail: { lat: number; lon: number }[]
  cities: City[]
  layers: Layers
  selected: Quake | null
  hovered: Quake | null
  onHover: (q: Quake | null) => void
  onSelect: (q: Quake) => void
  fly: FlyTarget | null
  follow: boolean
  autoRotate: boolean
  onUserMove: () => void
  onIntroDone: () => void
  resetKey: number
}

export function Scene(p: Props) {
  const [interacting, setInteracting] = useState(false)
  const [introDone, setIntroDone] = useState(false)
  const idle = useRef<number>(0)

  return (
    <Canvas
      className="scene"
      camera={{ position: [START_DIST * 0.2, START_DIST * 0.35, START_DIST], fov: 40, near: 0.05, far: 300 }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => p.onHover(null)}
    >
      <color attach="background" args={['#02060d']} />
      <SunTracker />
      <Stars />
      <group>
        <Ocean />
        <LandDots />
        <Borders visible={p.layers.borders} />
        <Atmosphere />
        {p.layers.quakes && <Quakes quakes={p.quakes} selected={p.selected} hovered={p.hovered} onHover={p.onHover} onSelect={p.onSelect} />}
        {p.layers.iss && p.iss && <IssLayer iss={p.iss} trail={p.trail} label={!p.follow} />}
        {p.layers.cities && <CityPins cities={p.cities} />}
      </group>

      <CameraRig
        fly={p.fly}
        follow={p.follow}
        iss={p.iss}
        key={p.resetKey}
        onIntroDone={() => {
          setIntroDone(true)
          p.onIntroDone()
        }}
      />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.35}
        maxDistance={introDone ? 9 : 40}
        rotateSpeed={0.45}
        zoomSpeed={0.7}
        autoRotate={introDone && p.autoRotate && !interacting && !p.follow}
        autoRotateSpeed={0.25}
        onStart={() => {
          setInteracting(true)
          clearTimeout(idle.current)
          p.onUserMove()
        }}
        onEnd={() => {
          idle.current = window.setTimeout(() => setInteracting(false), 5000)
        }}
      />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.8} luminanceSmoothing={0.2} radius={0.6} />
        <Vignette eskil={false} offset={0.25} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  )
}
