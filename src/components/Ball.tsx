import { RigidBody, RapierRigidBody } from '@react-three/rapier'
import { useRef, useEffect } from 'react'
import { Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../constants'

interface BallProps {
  position: [number, number, number]
  initialVelocity?: [number, number, number]
  onGoal?: (goalIndex: number) => void
  onOutOfBounds?: () => void
  onPositionUpdate?: (position: [number, number, number]) => void
}

export const Ball: React.FC<BallProps> = ({
  position,
  initialVelocity = [0, 0, 0],
  onOutOfBounds,
  onPositionUpdate,
}) => {
  const meshRef = useRef<Mesh>(null)
  const rigidBodyRef = useRef<RapierRigidBody>(null)
  const hasCalledOutOfBoundsRef = useRef(false)
  const lastSyncTimeRef = useRef(0)
  const hasAppliedInitialVelocityRef = useRef(false)

  // 初期速度を適用
  useEffect(() => {
    if (rigidBodyRef.current && !hasAppliedInitialVelocityRef.current) {
      rigidBodyRef.current.setLinvel(
        { x: initialVelocity[0], y: initialVelocity[1], z: initialVelocity[2] },
        true
      )
      hasAppliedInitialVelocityRef.current = true
    }
  }, [initialVelocity])

  // ボールが画面外に出たかチェック & 位置同期
  useFrame((_, delta) => {
    if (rigidBodyRef.current) {
      const pos = rigidBodyRef.current.translation()

      // 下に落ちすぎた場合
      if (pos.y < -10 && !hasCalledOutOfBoundsRef.current) {
        hasCalledOutOfBoundsRef.current = true
        onOutOfBounds?.()
      }

      // 0.5秒ごとに位置を報告
      lastSyncTimeRef.current += delta
      if (lastSyncTimeRef.current >= 0.5 && onPositionUpdate) {
        lastSyncTimeRef.current = 0
        onPositionUpdate([pos.x, pos.y, pos.z])
      }
    }
  })

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="dynamic"
      colliders="ball"
      restitution={PACHINKO_CONFIG.ballRestitution}
      friction={PACHINKO_CONFIG.ballFriction}
      linearDamping={PACHINKO_CONFIG.ballLinearDamping}
      position={position}
      mass={1}
    >
      <mesh ref={meshRef} castShadow>
        <sphereGeometry args={[PACHINKO_CONFIG.ballRadius, 32, 32]} />
        <meshStandardMaterial
          color={COLORS.pachinko.ball}
          metalness={0.3}
          roughness={0.4}
          emissive={COLORS.pachinko.ballGlow}
          emissiveIntensity={0.2}
        />
      </mesh>
    </RigidBody>
  )
}
