import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { SurfaceLabel } from './SurfaceLabel'
import * as THREE from 'three'
import { toVec3 } from '../geo'
import type { Iss } from '../data'

export const ISS_ALT = 0.065 // exaggerated so it reads at globe scale

/** Unit normal of the ISS orbital plane, from its last two positions. */
export function orbitNormal(trail: { lat: number; lon: number }[]) {
  if (trail.length < 2) return null
  const a = toVec3(trail[trail.length - 2].lat, trail[trail.length - 2].lon)
  const b = toVec3(trail[trail.length - 1].lat, trail[trail.length - 1].lon)
  const n = new THREE.Vector3().crossVectors(a, b)
  if (n.lengthSq() < 1e-10) return null
  return n.normalize()
}

export function IssLayer({ iss, trail, label }: { iss: Iss; trail: { lat: number; lon: number }[]; label: boolean }) {
  const halo = useRef<THREE.Mesh>(null)
  const pos = toVec3(iss.lat, iss.lon, ISS_ALT)

  // Full predicted orbit as a ring, brighter in the direction of travel.
  const orbit = useMemo(() => {
    const n = orbitNormal(trail)
    if (!n) return null
    const u = toVec3(iss.lat, iss.lon).normalize()
    const v = new THREE.Vector3().crossVectors(n, u).normalize()
    const pts: number[] = []
    const cols: number[] = []
    const seg = 256
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2
      const p = u.clone().multiplyScalar(Math.cos(t)).add(v.clone().multiplyScalar(Math.sin(t))).multiplyScalar(1 + ISS_ALT)
      pts.push(p.x, p.y, p.z)
      const ahead = Math.max(0, 1 - t / (Math.PI * 0.9))
      const b = 0.18 + ahead * 1.4
      cols.push(0.5 * b, 0.97 * b, 0.91 * b)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
    const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false })
    return new THREE.Line(g, m)
  }, [trail, iss.lat, iss.lon])

  const trailGeo = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 1; i < trail.length; i++) {
      if (Math.abs(trail[i].lon - trail[i - 1].lon) > 180) continue
      pts.push(toVec3(trail[i - 1].lat, trail[i - 1].lon, ISS_ALT), toVec3(trail[i].lat, trail[i].lon, ISS_ALT))
    }
    return new THREE.BufferGeometry().setFromPoints(pts)
  }, [trail])

  // Thin line from the station down to the ground point.
  const tether = useMemo(() => new THREE.BufferGeometry().setFromPoints([toVec3(iss.lat, iss.lon, 0.004), pos]), [iss.lat, iss.lon]) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((s) => {
    if (halo.current) {
      const t = (s.clock.elapsedTime % 2) / 2
      halo.current.scale.setScalar(1 + t * 2.4)
      ;(halo.current.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t)
    }
  })

  return (
    <group>
      {orbit && <primitive object={orbit} />}
      <lineSegments geometry={trailGeo}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={tether}>
        <lineBasicMaterial color="#7df9e8" transparent opacity={0.5} />
      </lineSegments>
      <mesh position={pos}>
        <sphereGeometry args={[0.011, 20, 20]} />
        <meshBasicMaterial color={new THREE.Color(2.4, 2.6, 2.6)} toneMapped={false} />
      </mesh>
      <mesh ref={halo} position={pos} onUpdate={(m) => m.lookAt(0, 0, 0)}>
        <ringGeometry args={[0.016, 0.02, 40]} />
        <meshBasicMaterial color="#7df9e8" transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {label && (
        <SurfaceLabel position={pos}>
          <div className="tag tag-iss">ISS</div>
        </SurfaceLabel>
      )}
    </group>
  )
}
