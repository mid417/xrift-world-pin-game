import { useRef, useMemo, useEffect } from 'react'
import { Mesh, Vector3 } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../../constants'

interface SyncedBallProps {
  /** 位置履歴のキュー（1秒分ずつ追加される） */
  positionQueue: [number, number, number][]
  /** シーケンス番号（重複再生防止用） */
  sequenceNumber: number
}

// 位置再生の間隔（実行者と同じ0.1秒）
const PLAYBACK_INTERVAL = 0.1
// lerp係数（滑らかに補間）
const LERP_FACTOR = 0.3

/**
 * 観戦者用のボール - 受け取った位置履歴を順番に再生して動きを再現
 */
export const SyncedBall: React.FC<SyncedBallProps> = ({ positionQueue, sequenceNumber }) => {
  const meshRef = useRef<Mesh>(null)
  // 再生用のローカルキュー
  const localQueueRef = useRef<[number, number, number][]>([])
  // 現在のターゲット位置
  const targetPosition = useMemo(() => new Vector3(), [])
  // 現在の表示位置
  const currentPosition = useMemo(() => new Vector3(), [])
  // 初期化フラグ
  const isInitialized = useRef(false)
  // ゴールに落ちたかどうか
  const hasReachedGoal = useRef(false)
  // 再生タイマー
  const playbackTimerRef = useRef(0)
  // 最後に処理したシーケンス番号
  const lastProcessedSequenceRef = useRef(0)

  // 新しい位置データが来たらローカルキューに追加
  useEffect(() => {
    // シーケンス番号が前回以下ならスキップ（重複防止）
    if (sequenceNumber <= lastProcessedSequenceRef.current) {
      return
    }
    // シーケンス番号が飛んでいても大きければ継続
    if (positionQueue.length > 0) {
      localQueueRef.current.push(...positionQueue)
      lastProcessedSequenceRef.current = sequenceNumber
    }
  }, [positionQueue, sequenceNumber])

  // 位置履歴を順番に再生
  useFrame((_, delta) => {
    if (!meshRef.current) return

    // ゴールに落ちた後は更新停止
    if (hasReachedGoal.current) return

    // 初回は最初の位置を即座に設定
    if (!isInitialized.current && localQueueRef.current.length > 0) {
      const firstPos = localQueueRef.current.shift()!
      currentPosition.set(firstPos[0], firstPos[1], firstPos[2])
      targetPosition.copy(currentPosition)
      meshRef.current.position.copy(currentPosition)
      meshRef.current.visible = true
      isInitialized.current = true
      return
    }

    if (!isInitialized.current) return

    // ゴール判定（y座標が一定以下）- ボールを非表示にする
    if (currentPosition.y < -2.5) {
      hasReachedGoal.current = true
      meshRef.current.visible = false
      return
    }

    // 0.1秒ごとに次の位置をターゲットに設定
    playbackTimerRef.current += delta
    if (playbackTimerRef.current >= PLAYBACK_INTERVAL && localQueueRef.current.length > 0) {
      playbackTimerRef.current = 0
      const nextPos = localQueueRef.current.shift()!
      targetPosition.set(nextPos[0], nextPos[1], nextPos[2])
    }

    // 現在位置をターゲットに向かって滑らかに補間
    currentPosition.lerp(targetPosition, LERP_FACTOR)
    meshRef.current.position.copy(currentPosition)
  })

  // 初期化されるまで非表示（位置データが来たらuseFrame内で表示）
  return (
    <mesh ref={meshRef} castShadow visible={false}>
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
