import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { SurfaceLabel } from './SurfaceLabel'
import * as THREE from 'three'
import { magColor, toVec3 } from '../geo'
import type { Quake } from '../data'

const ringVert = /* glsl */ `
  uniform float uTime;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSize;
  varying vec3 vColor;
  varying float vA;
  void main() {
    float t = fract(uTime * 0.32 + aPhase);
    vec3 p = position * aSize * (0.12 + t * 0.88);
    vA = pow(1.0 - t, 1.6);
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }
`
const ringFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vA;
  void main() { gl_FragColor = vec4(vColor * 1.8 * vA, vA); }
`

interface Props {
  quakes: Quake[]
  selected: Quake | null
  hovered: Quake | null
  onHover: (q: Quake | null) => void
  onSelect: (q: Quake) => void
}

export function Quakes({ quakes, selected, hovered, onHover, onSelect }: Props) {
  const spikes = useRef<THREE.InstancedMesh>(null)
  const rings = useRef<THREE.InstancedMesh>(null)
  const hits = useRef<THREE.InstancedMesh>(null)
  const max = Math.max(1, quakes.length)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const ringUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])

  // Instance attributes for the ripple shader.
  const ringGeo = useMemo(() => {
    const g = new THREE.RingGeometry(0.86, 1, 48)
    const color = new Float32Array(max * 3)
    const phase = new Float32Array(max)
    const size = new Float32Array(max)
    const c = new THREE.Color()
    quakes.forEach((q, i) => {
      c.set(magColor(q.mag))
      color.set([c.r, c.g, c.b], i * 3)
      phase[i] = Math.random()
      size[i] = 0.015 + Math.pow(Math.max(q.mag, 1), 2.2) * 0.0016
    })
    g.setAttribute('aColor', new THREE.InstancedBufferAttribute(color, 3))
    g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1))
    g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 1))
    return g
  }, [quakes, max])

  useEffect(() => {
    const color = new THREE.Color()
    quakes.forEach((q, i) => {
      const p = toVec3(q.lat, q.lon, 0.004)
      // ripple + hit target: flat on the surface
      dummy.position.copy(p)
      dummy.scale.setScalar(1)
      dummy.lookAt(0, 0, 0)
      dummy.updateMatrix()
      rings.current?.setMatrixAt(i, dummy.matrix)
      hits.current?.setMatrixAt(i, dummy.matrix)
      // spike: grows outward, height by magnitude
      const h = 0.015 + Math.pow(Math.max(q.mag, 0.5), 2.3) * 0.0028
      dummy.scale.set(1, 1, h)
      dummy.translateZ(-h / 2)
      dummy.updateMatrix()
      spikes.current?.setMatrixAt(i, dummy.matrix)
      spikes.current?.setColorAt(i, color.set(magColor(q.mag)).multiplyScalar(1.6))
    })
    for (const m of [spikes.current, rings.current, hits.current]) {
      if (!m) continue
      m.count = quakes.length
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [quakes, dummy])

  useFrame((s) => (ringUniforms.uTime.value = s.clock.elapsedTime))

  const focus = selected ?? hovered
  const focusIsSelected = !!selected && focus?.id === selected.id

  return (
    <group>
      <instancedMesh ref={spikes} args={[undefined, undefined, max]} key={`s${max}`}>
        <boxGeometry args={[0.0055, 0.0055, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh ref={rings} args={[ringGeo, undefined, max]} key={`r${max}-${quakes.length}`}>
        <shaderMaterial
          vertexShader={ringVert}
          fragmentShader={ringFrag}
          uniforms={ringUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      <instancedMesh
        ref={hits}
        args={[undefined, undefined, max]}
        key={`h${max}`}
        onPointerMove={(e) => {
          e.stopPropagation()
          if (e.instanceId != null && quakes[e.instanceId]?.id !== hovered?.id) onHover(quakes[e.instanceId] ?? null)
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation()
          if (e.instanceId != null) onSelect(quakes[e.instanceId])
        }}
      >
        <circleGeometry args={[0.028, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </instancedMesh>

      {focus && (
        <>
          <mesh position={toVec3(focus.lat, focus.lon, 0.006)} onUpdate={(m) => m.lookAt(0, 0, 0)}>
            <ringGeometry args={[0.03, 0.036, 48]} />
            <meshBasicMaterial color={new THREE.Color('#ffffff').multiplyScalar(2)} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <SurfaceLabel position={toVec3(focus.lat, focus.lon, 0.04)}>
            <div className={`tag${focusIsSelected ? ' tag-selected' : ''}`}>
              <span className="tag-mag" style={{ color: magColor(focus.mag) }}>M{focus.mag.toFixed(1)}</span>
              <span className="tag-place">{focus.place}</span>
            </div>
          </SurfaceLabel>
        </>
      )}
    </group>
  )
}
