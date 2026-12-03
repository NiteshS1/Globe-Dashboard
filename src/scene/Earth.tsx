import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { geoEquirectangular, geoPath, type GeoPermissibleObjects } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import land from 'world-atlas/land-110m.json'
import countries from 'world-atlas/countries-110m.json'
import { subsolar, toVec3 } from '../geo'

/** Shared sun direction, updated once per frame. */
export const sun = { dir: new THREE.Vector3(1, 0, 0) }

export function SunTracker() {
  useFrame(() => {
    const s = subsolar()
    sun.dir.copy(toVec3(s.lat, s.lon)).normalize()
  })
  return null
}

/* ---------------- Ocean sphere ---------------- */

const oceanVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vN = normalize(normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(cameraPosition - position);
    gl_Position = projectionMatrix * mv;
  }
`
const oceanFrag = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    float d = dot(vN, uSun);
    float day = smoothstep(-0.15, 0.25, d);
    vec3 night = vec3(0.006, 0.02, 0.035);
    vec3 dayCol = vec3(0.02, 0.11, 0.16);
    vec3 col = mix(night, dayCol, day);
    // specular sun glint on the ocean
    vec3 h = normalize(uSun + vView);
    col += vec3(0.5, 0.85, 0.9) * pow(max(dot(vN, h), 0.0), 60.0) * 0.35 * day;
    // warm terminator band
    col += vec3(1.0, 0.45, 0.15) * 0.09 * smoothstep(0.22, 0.0, abs(d));
    // inner rim
    float rim = pow(1.0 - max(dot(vN, vView), 0.0), 3.0);
    col += vec3(0.3, 0.9, 0.85) * rim * 0.1;
    gl_FragColor = vec4(col, 1.0);
  }
`

export function Ocean() {
  const uniforms = useMemo(() => ({ uSun: { value: sun.dir } }), [])
  return (
    <mesh>
      <sphereGeometry args={[0.998, 128, 128]} />
      <shaderMaterial vertexShader={oceanVert} fragmentShader={oceanFrag} uniforms={uniforms} />
    </mesh>
  )
}

/* ---------------- Dotted land with night-side city lights ---------------- */

function buildLandDots(count: number) {
  const W = 1440
  const H = 720
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2])
  const topo = land as unknown as Topology<{ land: GeometryCollection }>
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  geoPath(proj, ctx)(feature(topo, topo.objects.land) as GeoPermissibleObjects)
  ctx.fill()
  const px = ctx.getImageData(0, 0, W, H).data

  const pos: number[] = []
  const rand: number[] = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const th = golden * i
    const x = Math.cos(th) * r
    const z = Math.sin(th) * r
    const lat = (Math.asin(y) * 180) / Math.PI
    let lon = (Math.atan2(z, -x) * 180) / Math.PI - 180
    if (lon < -180) lon += 360
    const cx = Math.min(W - 1, Math.floor(((lon + 180) / 360) * W))
    const cy = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H))
    if (px[(cy * W + cx) * 4 + 3] > 120) {
      pos.push(x * 1.002, y * 1.002, z * 1.002)
      rand.push(Math.random())
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rand, 1))
  return g
}

const dotVert = /* glsl */ `
  uniform vec3 uSun;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aRand;
  varying float vDay;
  varying float vRand;
  varying float vFacing;
  void main() {
    vec3 n = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDay = dot(n, uSun);
    vRand = aRand;
    vFacing = dot(normalize((modelViewMatrix * vec4(n, 0.0)).xyz), vec3(0.0, 0.0, 1.0));
    gl_PointSize = uSize * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const dotFrag = /* glsl */ `
  uniform float uTime;
  varying float vDay;
  varying float vRand;
  varying float vFacing;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float day = smoothstep(-0.12, 0.2, vDay);
    vec3 dayCol = vec3(0.36, 0.86, 0.78);
    float lit = step(0.8, vRand);
    float flicker = 0.85 + 0.15 * sin(uTime * 2.0 + vRand * 60.0);
    vec3 nightCol = mix(vec3(0.04, 0.12, 0.14), vec3(1.25, 0.72, 0.3) * flicker, lit);
    vec3 col = mix(nightCol, dayCol * (0.55 + 0.45 * day), day);
    float edge = smoothstep(0.0, 0.25, vFacing);
    gl_FragColor = vec4(col, (1.0 - smoothstep(0.3, 0.5, d)) * edge);
  }
`

export function LandDots() {
  const geometry = useMemo(() => buildLandDots(90000), [])
  const uniforms = useMemo(
    () => ({
      uSun: { value: sun.dir },
      uTime: { value: 0 },
      uSize: { value: 11 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    }),
    [],
  )
  useFrame((s) => (uniforms.uTime.value = s.clock.elapsedTime))
  return (
    <points geometry={geometry}>
      <shaderMaterial
        vertexShader={dotVert}
        fragmentShader={dotFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  )
}

/* ---------------- Borders + graticule ---------------- */

export function Borders({ visible }: { visible: boolean }) {
  const geo = useMemo(() => {
    const topo = countries as unknown as Topology<{ countries: GeometryCollection }>
    const m = mesh(topo, topo.objects.countries, (a, b) => a !== b)
    const pts: number[] = []
    for (const line of m.coordinates)
      for (let i = 0; i < line.length - 1; i++) {
        const a = toVec3(line[i][1], line[i][0], 0.003)
        const b = toVec3(line[i + 1][1], line[i + 1][0], 0.003)
        pts.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  const grat = useMemo(() => {
    const pts: number[] = []
    const push = (a: THREE.Vector3, b: THREE.Vector3) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z)
    for (let lat = -60; lat <= 60; lat += 30) for (let lon = -180; lon < 180; lon += 2) push(toVec3(lat, lon, 0.001), toVec3(lat, lon + 2, 0.001))
    for (let lon = -180; lon < 180; lon += 30) for (let lat = -88; lat < 88; lat += 2) push(toVec3(lat, lon, 0.001), toVec3(lat + 2, lon, 0.001))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  return (
    <>
      <lineSegments geometry={grat}>
        <lineBasicMaterial color="#7df9e8" transparent opacity={0.06} depthWrite={false} />
      </lineSegments>
      {visible && (
        <lineSegments geometry={geo}>
          <lineBasicMaterial color="#7df9e8" transparent opacity={0.28} depthWrite={false} />
        </lineSegments>
      )}
    </>
  )
}

/* ---------------- Atmosphere ---------------- */

export function Atmosphere() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uSun: { value: sun.dir } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vW = normalize(position); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 uSun; varying vec3 vN; varying vec3 vV; varying vec3 vW;
          void main(){
            float d = -dot(vN, vV);
            float f = pow(smoothstep(0.0, 0.42, d), 3.0);
            float day = 0.35 + 0.65 * smoothstep(-0.4, 0.4, dot(vW, uSun));
            vec3 col = mix(vec3(0.25, 0.85, 0.95), vec3(0.55, 1.0, 0.9), day);
            gl_FragColor = vec4(col * f * day * 0.38, 1.0);
          }`,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [],
  )
  return (
    <mesh material={mat} scale={1.16}>
      <sphereGeometry args={[1, 64, 64]} />
    </mesh>
  )
}

/* ---------------- Starfield ---------------- */

export function Stars() {
  const { geometry, uniforms } = useMemo(() => {
    const n = 5000
    const pos = new Float32Array(n * 3)
    const size = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 40)
      pos.set([v.x, v.y, v.z], i * 3)
      size[i] = Math.pow(Math.random(), 4) * 3 + 0.6
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    return { geometry: g, uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } } }
  }, [])
  useFrame((s) => (uniforms.uTime.value = s.clock.elapsedTime))
  return (
    <points geometry={geometry}>
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`uniform float uTime; uniform float uPixelRatio; attribute float aSize; varying float vA;
          void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = aSize*uPixelRatio; vA = 0.55 + 0.45*sin(uTime*0.8 + position.x*3.0); gl_Position = projectionMatrix*mv; }`}
        fragmentShader={`varying float vA; void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor = vec4(vec3(0.85,0.95,1.0), (1.0-d*2.0)*vA*0.8); }`}
      />
    </points>
  )
}
