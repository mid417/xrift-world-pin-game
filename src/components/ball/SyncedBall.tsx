import { useRef, useMemo } from 'react'
import { Mesh, Vector3 } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../../constants'

interface SyncedBallProps {
  position: [number, number, number]
}

// lerp係数（値が大きいほど追従が速い）
const LERP_FACTOR = 0.15
// 収束判定の閾値（この距離以下なら更新をスキップ）
const EPSILON = 0.0001

/**
 * 観戦者用のボール - 同期された位置に滑らかに補間して表示
 */
export const SyncedBall: React.FC<SyncedBallProps> = ({ position }) => {
  const meshRef = useRef<Mesh>(null)
  // useMemoで初回のみVector3を生成
  const targetPosition = useMemo(() => new Vector3(), [])
  const currentPosition = useMemo(() => new Vector3(), [])
  const isInitialized = useRef(false)
  // ゴールに落ちたかどうか
  const hasReachedGoal = useRef(false)

  // propsが変わったらターゲット位置を更新
  targetPosition.set(position[0], position[1], position[2])

  // 滑らかに補間
  useFrame(() => {
    if (!meshRef.current) return

    // ゴールに落ちた後は更新停止
    if (hasReachedGoal.current) return

    // 初回は即座に位置を設定
    if (!isInitialized.current) {
      currentPosition.copy(targetPosition)
      meshRef.current.position.copy(currentPosition)
      isInitialized.current = true
      return
    }

    // ゴール判定（y座標が一定以下）
    if (currentPosition.y < -10) {
      hasReachedGoal.current = true
      return
    }

    // ターゲットとの距離が十分小さければスキップ
    const distSq = currentPosition.distanceToSquared(targetPosition)
    if (distSq < EPSILON) return

    // lerpで滑らかに補間
    currentPosition.lerp(targetPosition, LERP_FACTOR)
    meshRef.current.position.copy(currentPosition)
  })

  return (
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
  )
}
