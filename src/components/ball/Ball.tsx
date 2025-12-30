import { RigidBody, RapierRigidBody } from '@react-three/rapier'
import { useRef, useEffect, useMemo } from 'react'
import { Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../../constants'

interface BallProps {
  position: [number, number, number]
  initialVelocity?: [number, number, number]
  /** 親グループのワールド位置（ローカル座標変換用） */
  parentPosition?: [number, number, number]
  onGoal?: (goalIndex: number) => void
  onOutOfBounds?: () => void
  onPositionUpdate?: (position: [number, number, number]) => void
}

export const Ball: React.FC<BallProps> = ({
  position,
  initialVelocity = [0, 0, 0],
  parentPosition = [0, 0, 0],
  onOutOfBounds,
  onPositionUpdate,
}) => {
  const meshRef = useRef<Mesh>(null)
  const rigidBodyRef = useRef<RapierRigidBody>(null)
  const hasCalledOutOfBoundsRef = useRef(false)
  const lastSyncTimeRef = useRef(0)
  const hasAppliedInitialVelocityRef = useRef(false)
  // インスタンスごとに位置報告用タプルを保持（GCを減らす）
  const positionTuple = useMemo<[number, number, number]>(() => [0, 0, 0], [])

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
        return // 以降の処理（位置報告）をスキップ
      }

      // ゴールに落ちた後は位置報告を停止
      if (hasCalledOutOfBoundsRef.current) return

      // 0.3秒ごとに位置を報告
      lastSyncTimeRef.current += delta
      if (lastSyncTimeRef.current >= 0.3 && onPositionUpdate) {
        lastSyncTimeRef.current = 0
        // ワールド座標からローカル座標に変換して報告
        positionTuple[0] = pos.x - parentPosition[0]
        positionTuple[1] = pos.y - parentPosition[1]
        positionTuple[2] = pos.z - parentPosition[2]
        onPositionUpdate(positionTuple)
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
