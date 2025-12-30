import { useState, useCallback, useRef, useEffect } from 'react'
import { Interactable, useInstanceState } from '@xrift/world-components'
import { RigidBody } from '@react-three/rapier'
import { GameBoard } from './GameBoard'
import { Ball, SyncedBall } from './ball'
import { PACHINKO_CONFIG, COLORS } from '../constants'
import { Text } from '@react-three/drei'

interface LocalBallState {
  id: number
  position: [number, number, number]
  velocity: [number, number, number]
  active: boolean
}

// 共有されるボールの状態（位置履歴を含む）
interface SharedBallState {
  id: number
  /** 最新の位置履歴キュー（1秒分ずつ追加される） */
  positionQueue: [number, number, number][]
  /** シーケンス番号（重複再生防止用） */
  sequenceNumber: number
}

// 共有される状態の型
interface SharedGameState {
  score: number
  hitCount: number
  balls: SharedBallState[]
  totalDrops: number // 累計ドロップ数
  lastUpdated: number
  ownerId: string | null // ゲームを実行している人のID
}

interface PachinkoGameProps {
  position?: [number, number, number]
}

// ユニークなクライアントIDを生成
const clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

export const PachinkoGame: React.FC<PachinkoGameProps> = ({ position = [0, 0, 0] }) => {
  // ローカルのボール状態（物理シミュレーション用）
  const [localBalls, setLocalBalls] = useState<LocalBallState[]>([])
  const [ballIdCounter, setBallIdCounter] = useState(0)

  // 自分がオーナーかどうか
  const isOwnerRef = useRef(false)

  // 共有される状態
  const [sharedState, setSharedState] = useInstanceState<SharedGameState>('pachinko-game', {
    score: 0,
    hitCount: 0,
    balls: [],
    totalDrops: 0,
    lastUpdated: 0,
    ownerId: null,
  })

  // オーナー判定を更新
  useEffect(() => {
    isOwnerRef.current = sharedState.ownerId === clientId
  }, [sharedState.ownerId])

  // ボールをドロップ
  const dropBall = useCallback(() => {
    // 累計ドロップ数が最大に達していたらドロップしない
    if (sharedState.totalDrops >= PACHINKO_CONFIG.maxBalls) {
      return // 最大ボール数に達している
    }

    // オーナーを自分に設定
    if (sharedState.ownerId !== clientId) {
      setSharedState((prev) => ({
        ...prev,
        ownerId: clientId,
      }))
    }

    // ランダムな初期X位置（盤面の上部中央付近）
    const randomX = (Math.random() - 0.5) * 2
    // ランダムな初期速度（左右にバラつき、少し下向き）
    const randomVx = (Math.random() - 0.5) * 3 // -1.5 ～ 1.5
    const randomVy = -Math.random() * 2 - 1 // -1 ～ -3

    const newBall: LocalBallState = {
      id: ballIdCounter,
      position: [randomX, PACHINKO_CONFIG.dropHeight, 0],
      velocity: [randomVx, randomVy, 0],
      active: true,
    }

    setLocalBalls((prev) => [...prev, newBall])
    setBallIdCounter((prev) => prev + 1)

    // 共有状態にも追加（位置キューは空で開始）
    setSharedState((prev) => ({
      ...prev,
      balls: [...prev.balls, { id: newBall.id, positionQueue: [], sequenceNumber: 0 }],
      totalDrops: prev.totalDrops + 1,
      lastUpdated: Date.now(),
    }))
  }, [localBalls, ballIdCounter, sharedState.ownerId, sharedState.totalDrops, setSharedState])

  // ボールの位置履歴を同期（1秒分の位置配列とシーケンス番号を受け取る）
  const handleBallPositionUpdate = useCallback(
    (ballId: number, positions: [number, number, number][], sequenceNumber: number) => {
      setSharedState((prev) => ({
        ...prev,
        balls: prev.balls.map((b) =>
          b.id === ballId
            ? { ...b, positionQueue: positions, sequenceNumber }
            : b
        ),
        lastUpdated: Date.now(),
      }))
    },
    [setSharedState]
  )

  // ピンにヒットした時
  const handlePinHit = useCallback(() => {
    if (isOwnerRef.current) {
      setSharedState((prev) => ({
        ...prev,
        hitCount: prev.hitCount + 1,
      }))
    }
  }, [setSharedState])

  // ゴールに入った時（ボールIDとゴールインデックスを受け取る）
  const handleGoal = useCallback(
    (ballId: number, goalIndex: number) => {
      if (isOwnerRef.current) {
        // 中央に近いほど高得点
        const centerIndex = Math.floor(PACHINKO_CONFIG.goalCount / 2)
        const distanceFromCenter = Math.abs(goalIndex - centerIndex)
        const points = (centerIndex - distanceFromCenter + 1) * 100

        setSharedState((prev) => ({
          ...prev,
          score: prev.score + points,
        }))
      }

      // ボールの削除を遅延させる（観戦者が最後まで再生できるように）
      setTimeout(() => {
        setLocalBalls((prev) => prev.filter((b) => b.id !== ballId))
        setSharedState((prev) => ({
          ...prev,
          balls: prev.balls.filter((b) => b.id !== ballId),
          lastUpdated: Date.now(),
        }))
      }, 1500) // 1.5秒後に削除（観戦者の再生遅延 + バッファ）
    },
    [setSharedState]
  )

  // ボールが画面外に出た時
  const handleBallOutOfBounds = useCallback(
    (ballId: number) => {
      setLocalBalls((prev) => prev.filter((b) => b.id !== ballId))

      // 共有状態からも削除
      setSharedState((prev) => ({
        ...prev,
        balls: prev.balls.filter((b) => b.id !== ballId),
        lastUpdated: Date.now(),
      }))
    },
    [setSharedState]
  )

  // リセット
  const resetGame = useCallback(() => {
    setLocalBalls([])
    setBallIdCounter(0)
    setSharedState({
      score: 0,
      hitCount: 0,
      balls: [],
      totalDrops: 0,
      lastUpdated: Date.now(),
      ownerId: null,
    })
  }, [setSharedState])

  // 自分がオーナーかどうか（ボールがない場合は誰でもオーナーになれる）
  const isOwner = sharedState.ownerId === clientId || (sharedState.ownerId === null && sharedState.balls.length === 0)

  return (
    <group position={position}>
      {/* ゲームボード */}
      <GameBoard onPinHit={handlePinHit} />

      {/* ボールたち */}
      {isOwner ? (
        // オーナー: 物理シミュレーションするボール
        localBalls
          .filter((b) => b.active)
          .map((ball) => (
            <Ball
              key={ball.id}
              position={ball.position}
              initialVelocity={ball.velocity}
              parentPosition={position}
              onGoal={(goalIndex: number) => handleGoal(ball.id, goalIndex)}
              onOutOfBounds={() => handleBallOutOfBounds(ball.id)}
              onPositionUpdate={(positions: [number, number, number][], seqNum: number) => handleBallPositionUpdate(ball.id, positions, seqNum)}
            />
          ))
      ) : (
        // 観戦者: 同期された位置履歴を再生
        sharedState.balls.map((ball) => (
          <SyncedBall
            key={ball.id}
            positionQueue={ball.positionQueue}
            sequenceNumber={ball.sequenceNumber}
          />
        ))
      )}

      {/* ドロップボタン */}
      <Interactable
        id="drop-button"
        onInteract={dropBall}
        interactionText="ボールを落とす"
      >
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[0.04, -2.56, 6.56]} castShadow>
            <boxGeometry args={[1, 0.3, 0.3]} />
            <meshStandardMaterial
              color="#4a9eff"
              emissive="#4a9eff"
              emissiveIntensity={0.3}
            />
          </mesh>
        </RigidBody>
      </Interactable>

      {/* リセットボタン */}
      <Interactable
        id="reset-button"
        onInteract={resetGame}
        interactionText="リセット"
      >
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[1.54, -2.56, 6.63]} castShadow>
            <boxGeometry args={[0.8, 0.3, 0.3]} />
            <meshStandardMaterial
              color="#ff6b6b"
              emissive="#ff6b6b"
              emissiveIntensity={0.3}
            />
          </mesh>
        </RigidBody>
      </Interactable>

      {/* スコア表示 */}
      <group position={[3, 2.5, 0]}>
        <Text
          fontSize={0.25}
          color={COLORS.pachinko.pin}
          anchorX="center"
          anchorY="middle"
        >
          スコア
        </Text>
        <Text
          position={[0, -0.35, 0]}
          fontSize={0.35}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          {sharedState.score}
        </Text>
      </group>

      {/* ヒット数表示 */}
      <group position={[3, 1.5, 0]}>
        <Text
          fontSize={0.2}
          color={COLORS.pachinko.pin}
          anchorX="center"
          anchorY="middle"
        >
          ヒット数
        </Text>
        <Text
          position={[0, -0.3, 0]}
          fontSize={0.3}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          {sharedState.hitCount}
        </Text>
      </group>

      {/* ボール数表示 */}
      <group position={[-3, 2.5, 0]}>
        <Text
          fontSize={0.2}
          color={COLORS.pachinko.ball}
          anchorX="center"
          anchorY="middle"
        >
          ボール
        </Text>
        <Text
          position={[0, -0.3, 0]}
          fontSize={0.3}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          {`${sharedState.totalDrops} / ${PACHINKO_CONFIG.maxBalls}`}
        </Text>
      </group>

      {/* オーナー表示 */}
      <group position={[-3, 1.5, 0]}>
        <Text
          fontSize={0.15}
          color={isOwner ? '#00ff00' : '#888888'}
          anchorX="center"
          anchorY="middle"
        >
          {isOwner ? '🎮 操作中' : '👀 観戦中'}
        </Text>
      </group>
    </group>
  )
}
