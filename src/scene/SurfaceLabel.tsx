import { useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'

const tmp = new THREE.Vector3()

/** HTML label pinned to a point on the globe that fades out on the far side. */
export function SurfaceLabel({ position, children, center = true }: { position: THREE.Vector3; children: ReactNode; center?: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  useFrame(({ camera }) => {
    if (!el.current) return
    const facing = tmp.copy(position).normalize().dot(camera.position.clone().normalize())
    const o = THREE.MathUtils.smoothstep(facing, 0.05, 0.3)
    el.current.style.opacity = String(o)
    el.current.style.visibility = o < 0.01 ? 'hidden' : 'visible'
  })
  return (
    <Html position={position} center={center} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={el} style={{ transition: 'opacity 0.15s' }}>
        {children}
      </div>
    </Html>
  )
}
