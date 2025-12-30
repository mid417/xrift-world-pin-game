import { RigidBody, RapierRigidBody } from '@react-three/rapier'
import { useRef, useEffect } from 'react'
import { Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../../constants'

// 位置記録の間隔（秒）
const RECORD_INTERVAL = 0.1
// 同期する間隔（秒）= 何秒分の記録を溜めるか
const SYNC_INTERVAL = 1.0
// 1回の同期で送信する記録数
const RECORDS_PER_SYNC = Math.round(SYNC_INTERVAL / RECORD_INTERVAL)

interface BallProps {
  position: [number, number, number]
  initialVelocity?: [number, number, number]
  /** 親グループのワールド位置（ローカル座標変換用） */
  parentPosition?: [number, number, number]
  onGoal?: (goalIndex: number) => void
  onOutOfBounds?: () => void
  /** 位置履歴とシーケンス番号を送信するコールバック */
  onPositionUpdate?: (positions: [number, number, number][], sequenceNumber: number) => void
}

export const Ball: React.FC<BallProps> = ({
  position,
  initialVelocity = [0, 0, 0],
  parentPosition = [0, 0, 0],
  onGoal,
  onOutOfBounds,
  onPositionUpdate,
}) => {
  const meshRef = useRef<Mesh>(null)
  const rigidBodyRef = useRef<RapierRigidBody>(null)
  const hasCalledOutOfBoundsRef = useRef(false)
  const hasCalledGoalRef = useRef(false)
  const lastRecordTimeRef = useRef(0)
  const hasAppliedInitialVelocityRef = useRef(false)
  // ボールが非表示かどうか
  const isHiddenRef = useRef(false)
  // ゴール後の経過時間（秒）
  const goalTimerRef = useRef(0)
  // 位置記録バッファ（0.1秒ごとに追加、1秒分溜まったら送信）
  const positionBufferRef = useRef<[number, number, number][]>([])
  // シーケンス番号（同期ごとにインクリメント）
  const sequenceNumberRef = useRef(0)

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
        // 残りのバッファがあれば送信
        if (positionBufferRef.current.length > 0 && onPositionUpdate) {
          sequenceNumberRef.current += 1
          onPositionUpdate([...positionBufferRef.current], sequenceNumberRef.current)
          positionBufferRef.current = []
        }
        onOutOfBounds?.()
        return
      }

      // ゴールに落ちた後は位置報告を停止
      if (hasCalledOutOfBoundsRef.current) return

      // ゴール後のタイマー処理（1秒間留まってから消える）
      if (hasCalledGoalRef.current) {
        goalTimerRef.current += delta
        
        // 1秒間は位置を記録し続ける
        if (goalTimerRef.current < 1.0) {
          lastRecordTimeRef.current += delta
          if (lastRecordTimeRef.current >= RECORD_INTERVAL) {
            lastRecordTimeRef.current = 0
            const localPos: [number, number, number] = [
              pos.x - parentPosition[0],
              pos.y - parentPosition[1],
              pos.z - parentPosition[2],
            ]
            positionBufferRef.current.push(localPos)

            if (positionBufferRef.current.length >= RECORDS_PER_SYNC && onPositionUpdate) {
              sequenceNumberRef.current += 1
              onPositionUpdate([...positionBufferRef.current], sequenceNumberRef.current)
              positionBufferRef.current = []
            }
          }
        } else if (!isHiddenRef.current) {
          // 1秒経過後にボールを非表示にして残りのバッファを送信
          isHiddenRef.current = true
          if (meshRef.current) {
            meshRef.current.visible = false
          }
          if (positionBufferRef.current.length > 0 && onPositionUpdate) {
            sequenceNumberRef.current += 1
            onPositionUpdate([...positionBufferRef.current], sequenceNumberRef.current)
            positionBufferRef.current = []
          }
        }
        return
      }

      // ゴール判定（ローカル座標でy < -2.5 = 盤面下部）
      const localY = pos.y - parentPosition[1]
      if (localY < -2.5 && !hasCalledGoalRef.current) {
        hasCalledGoalRef.current = true
        // ゴールのx位置からゴールインデックスを計算
        const localX = pos.x - parentPosition[0]
        const boardWidth = 4 // PACHINKO_CONFIG.boardWidth
        const goalCount = 5 // PACHINKO_CONFIG.goalCount
        const goalIndex = Math.floor(((localX + boardWidth / 2) / boardWidth) * goalCount)
        const clampedIndex = Math.max(0, Math.min(goalCount - 1, goalIndex))
        onGoal?.(clampedIndex)
        // ゴール後も1秒間は位置記録を続けるため、ここではreturnしない
      }

      // 0.1秒ごとに位置を記録
      lastRecordTimeRef.current += delta
      if (lastRecordTimeRef.current >= RECORD_INTERVAL) {
        lastRecordTimeRef.current = 0
        // ワールド座標からローカル座標に変換して記録
        const localPos: [number, number, number] = [
          pos.x - parentPosition[0],
          pos.y - parentPosition[1],
          pos.z - parentPosition[2],
        ]
        positionBufferRef.current.push(localPos)

        // 1秒分（10つ）溜まったら同期
        if (positionBufferRef.current.length >= RECORDS_PER_SYNC && onPositionUpdate) {
          sequenceNumberRef.current += 1
          onPositionUpdate([...positionBufferRef.current], sequenceNumberRef.current)
          positionBufferRef.current = []
        }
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
      gravityScale={PACHINKO_CONFIG.ballGravityScale}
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
