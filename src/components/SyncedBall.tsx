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
  const targetPosition = useRef(new Vector3(position[0], position[1], position[2]))
  const currentPosition = useRef(new Vector3(position[0], position[1], position[2]))
  const isInitialized = useRef(false)

  // propsが変わったらターゲット位置を更新
  targetPosition.current.set(position[0], position[1], position[2])

  // 滑らかに補間
  useFrame(() => {
    if (meshRef.current) {
      // 初回は即座に位置を設定
      if (!isInitialized.current) {
        currentPosition.current.set(position[0], position[1], position[2])
        meshRef.current.position.copy(currentPosition.current)
        isInitialized.current = true
      } else {
        // 2回目以降はlerp
        currentPosition.current.lerp(targetPosition.current, 0.2)
        meshRef.current.position.copy(currentPosition.current)
      }
    }
  })

  return (
    <mesh ref={meshRef} position={[position[0], position[1], position[2]]} castShadow>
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
