import { useRef } from 'react'
import { Mesh, Vector3 } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../constants'

interface SyncedBallProps {
  position: [number, number, number]
}

/**
 * 観戦者用のボール - 同期された位置に滑らかに補間して表示
 */
export const SyncedBall: React.FC<SyncedBallProps> = ({ position }) => {
  const meshRef = useRef<Mesh>(null)
  const targetPosition = useRef(new Vector3(...position))

  // ターゲット位置を更新
  targetPosition.current.set(...position)

  // 滑らかに補間
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.position.lerp(targetPosition.current, 0.2)
    }
  })

  return (
    <mesh ref={meshRef} position={position} castShadow>
      <sphereGeometry args={[PACHINKO_CONFIG.ballRadius, 32, 32]} />
      <meshStandardMaterial
        color={COLORS.pachinko.ball}
        metalness={0.3}
        roughness={0.4}
        emissive={COLORS.pachinko.ballGlow}
        emissiveIntensity={0.2}
      />
    </mesh>
  )
}
