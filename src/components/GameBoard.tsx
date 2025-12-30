import { RigidBody, IntersectionEnterPayload, ConeCollider } from '@react-three/rapier'
import { useMemo } from 'react'
import { Text, Billboard } from '@react-three/drei'
import { COLORS, PACHINKO_CONFIG } from '../constants'
import { Pin } from './Pin'

interface GameBoardProps {
  onPinHit?: () => void
  onGoal?: (goalIndex: number) => void
}

export const GameBoard: React.FC<GameBoardProps> = ({ onPinHit, onGoal }) => {
  const { boardWidth, boardHeight, wallThickness, goalCount, goalWidth, goalHeight } =
    PACHINKO_CONFIG

  // ピンの配置を生成
  const pins = useMemo(() => {
    const pinPositions: [number, number, number][] = []
    const { pinRowCount, pinColCount, pinSpacingX, pinSpacingY } = PACHINKO_CONFIG

    for (let row = 0; row < pinRowCount; row++) {
      // 交互にずらす（パチンコの典型的なパターン）
      // 奇数行はピン数を1つ減らして中央揃えにすると、自然に偶数行の間に配置される
      const colsInRow = row % 2 === 0 ? pinColCount : pinColCount - 1

      for (let col = 0; col < colsInRow; col++) {
        // 中央揃え（offsetは不要、列数の違いで自然に交互になる）
        const x = (col - (colsInRow - 1) / 2) * pinSpacingX
        const y = boardHeight / 2 - 1.0 - row * pinSpacingY // 開始位置を上げた
        const z = 0
        pinPositions.push([x, y, z])
      }
    }

    return pinPositions
  }, [boardHeight])

  // 壁端のウェッジ（偶数行）- ボールを中央に誘導
  const wallWedges = useMemo(() => {
    const wedges: { position: [number, number, number]; side: 'left' | 'right' }[] = []
    const { pinRowCount, pinSpacingY } = PACHINKO_CONFIG

    for (let row = 0; row < pinRowCount; row++) {
      // 偶数行のみ
      if (row % 2 === 0) {
        // 1行下にずらす（pinSpacingY / 2）
        const y = boardHeight / 2 - 1.0 - row * pinSpacingY - pinSpacingY / 2
        // 左側
        wedges.push({
          position: [-boardWidth / 2 + wallThickness + 0.1, y, 0],
          side: 'left',
        })
        // 右側
        wedges.push({
          position: [boardWidth / 2 - wallThickness - 0.1, y, 0],
          side: 'right',
        })
      }
    }

    return wedges
  }, [boardHeight, boardWidth, wallThickness])

  // ゴールエリアの仕切り位置を計算
  const goalDividers = useMemo(() => {
    const dividers: [number, number, number][] = []
    const startX = -boardWidth / 2 + wallThickness
    const endX = boardWidth / 2 - wallThickness
    const dividerCount = goalCount + 1 // 両端を含む

    for (let i = 0; i < dividerCount; i++) {
      const x = startX + (i * (endX - startX)) / goalCount
      dividers.push([x, -boardHeight / 2 + goalHeight / 2 + 0.1, 0])
    }

    return dividers
  }, [boardWidth, goalCount, goalHeight, wallThickness])

  // ゴールセンサーの位置
  const goalSensors = useMemo(() => {
    const sensors: { position: [number, number, number]; index: number }[] = []
    const startX = -boardWidth / 2 + wallThickness + goalWidth / 2
    const endX = boardWidth / 2 - wallThickness - goalWidth / 2

    for (let i = 0; i < goalCount; i++) {
      const x = startX + (i * (endX - startX)) / (goalCount - 1)
      sensors.push({
        position: [x, -boardHeight / 2 + 0.2, 0],
        index: i,
      })
    }

    return sensors
  }, [boardWidth, goalCount, goalWidth, wallThickness])

  const handleGoalCollision = (goalIndex: number) => (_payload: IntersectionEnterPayload) => {
    onGoal?.(goalIndex)
  }

  return (
    <group>
      {/* 背面パネル */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 0, -PACHINKO_CONFIG.boardDepth / 2 - 0.1]} receiveShadow>
          <boxGeometry args={[boardWidth, boardHeight, 0.1]} />
          <meshStandardMaterial color={COLORS.pachinko.board} />
        </mesh>
      </RigidBody>

      {/* 左壁 */}
      <RigidBody type="fixed" colliders="cuboid" restitution={0.5}>
        <mesh
          position={[-boardWidth / 2 + wallThickness / 2, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[wallThickness, boardHeight, PACHINKO_CONFIG.boardDepth]} />
          <meshStandardMaterial color={COLORS.pachinko.wall} metalness={0.3} roughness={0.6} />
        </mesh>
      </RigidBody>

      {/* 右壁 */}
      <RigidBody type="fixed" colliders="cuboid" restitution={0.5}>
        <mesh
          position={[boardWidth / 2 - wallThickness / 2, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[wallThickness, boardHeight, PACHINKO_CONFIG.boardDepth]} />
          <meshStandardMaterial color={COLORS.pachinko.wall} metalness={0.3} roughness={0.6} />
        </mesh>
      </RigidBody>

      {/* 前面ガラス（透明コライダー付き） */}
      <RigidBody type="fixed" colliders="cuboid" restitution={0.5}>
        <mesh position={[0, 0, PACHINKO_CONFIG.boardDepth / 2 + 0.05]}>
          <boxGeometry args={[boardWidth, boardHeight, 0.05]} />
          <meshStandardMaterial
            color="#ffffff"
            transparent
            opacity={0.1}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
      </RigidBody>

      {/* 上部コライダー（透明） - ボールが上に飛び出さないように */}
      <RigidBody type="fixed" colliders="cuboid" restitution={0.5}>
        <mesh position={[0, boardHeight / 2 + wallThickness / 2, 0]} visible={false}>
          <boxGeometry args={[boardWidth, wallThickness, PACHINKO_CONFIG.boardDepth]} />
        </mesh>
      </RigidBody>

      {/* ピンを配置 */}
      {pins.map((position, index) => (
        <Pin key={`pin-${index}`} position={position} onHit={onPinHit} />
      ))}

      {/* 壁端のウェッジ（偶数行）- ボールを中央に誘導 */}
      {wallWedges.map(({ position: wedgePos, side }, index) => (
        <RigidBody
          key={`wedge-${index}`}
          type="fixed"
          position={wedgePos}
          rotation={[0, 0, side === 'left' ? -Math.PI / 4 : Math.PI / 4]}
          restitution={0.6}
        >
          <ConeCollider args={[0.15, 0.12]} rotation={[0, 0, side === 'left' ? Math.PI / 2 : -Math.PI / 2]} />
          <mesh rotation={[0, 0, side === 'left' ? Math.PI / 2 : -Math.PI / 2]} castShadow>
            <coneGeometry args={[0.12, 0.3, 3]} />
            <meshStandardMaterial
              color={COLORS.pachinko.wall}
              metalness={0.3}
              roughness={0.6}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* ゴールエリアの仕切り */}
      {goalDividers.map((position, index) => (
        <RigidBody
          key={`divider-${index}`}
          type="fixed"
          colliders="cuboid"
          position={position}
          restitution={0.3}
        >
          <mesh castShadow>
            <boxGeometry args={[0.1, goalHeight, PACHINKO_CONFIG.boardDepth]} />
            <meshStandardMaterial color={COLORS.pachinko.goalDivider} metalness={0.4} roughness={0.5} />
          </mesh>
        </RigidBody>
      ))}

      {/* ゴールセンサー（スコアエリア） */}
      {goalSensors.map(({ position, index }) => {
        // 中央に近いほど高得点
        const centerIndex = Math.floor(PACHINKO_CONFIG.goalCount / 2)
        const distanceFromCenter = Math.abs(index - centerIndex)
        const points = (centerIndex - distanceFromCenter + 1) * 100

        return (
          <group key={`goal-group-${index}`}>
            <RigidBody
              type="fixed"
              colliders="cuboid"
              position={position}
              sensor
              onIntersectionEnter={handleGoalCollision(index)}
            >
              {/* ゴールエリアの床（視覚的） */}
              <mesh receiveShadow>
                <boxGeometry args={[goalWidth - 0.15, 0.2, PACHINKO_CONFIG.boardDepth]} />
                <meshStandardMaterial
                  color={COLORS.pachinko.goals[index % COLORS.pachinko.goals.length]}
                  emissive={COLORS.pachinko.goals[index % COLORS.pachinko.goals.length]}
                  emissiveIntensity={0.3}
                />
              </mesh>
            </RigidBody>
            {/* スコアテキスト */}
            <Billboard
              position={[position[0], position[1] + 0.1, position[2] + 0.4]}
              follow={true}
              lockX={false}
              lockY={false}
              lockZ={false}
            >
              <Text
                fontSize={0.18}
                color="#ffffff"
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.02}
                outlineColor="#000000"
                renderOrder={999}
                material-depthTest={false}
              >
                {points}
              </Text>
            </Billboard>
          </group>
        )
      })}

      {/* ゴールの底（ボールが落ちないように） */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, -boardHeight / 2 - 0.1, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[boardWidth, 0.2, PACHINKO_CONFIG.boardDepth]} />
          <meshStandardMaterial color={COLORS.pachinko.board} />
        </mesh>
      </RigidBody>
    </group>
  )
}
