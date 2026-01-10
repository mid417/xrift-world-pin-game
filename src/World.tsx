import { RigidBody } from '@react-three/rapier'
import { Text } from '@react-three/drei'
import { COLORS, WORLD_CONFIG } from './constants'
import { Skybox, SpawnPoint } from '@xrift/world-components'
import { PachinkoGame } from './components'

export interface WorldProps {
  position?: [number, number, number]
  scale?: number
}

export const World: React.FC<WorldProps> = ({ position = [0, 0, 0], scale = 1 }) => {
  const worldSize = WORLD_CONFIG.size * scale

  return (
    <group position={position} scale={scale}>
      <Skybox topColor={0x1e90ff} bottomColor={0x87ceeb} />
      {/* プレイヤーのスポーン地点 */}
      <SpawnPoint position={[0, 0, 7]} yaw={0} />      

      {/* 照明設定 */}
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[5, 15, 10]}
        intensity={1}
        castShadow
        shadow-mapSize-width={256}
        shadow-mapSize-height={256}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0005}
      />
      {/* <pointLight position={[0, 5, 5]} intensity={0.5} color={COLORS.pachinko.pin} /> */}

      {/* 地面 */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[worldSize, worldSize]} />
          <meshStandardMaterial color={COLORS.ground} />
        </mesh>
      </RigidBody>

      {/* パチンコゲーム */}
      <PachinkoGame position={[0, 3.5, -5]} />

      {/* 注意書き看板 */}
      <group position={[-4, 2.02, -3]} rotation={[0, 0.6283185307179588, 0]}>
        {/* 看板の板 */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.5, 1.8, 0.1]} />
          <meshStandardMaterial color="#2a2a3a" />
        </mesh>
        {/* 看板の枠 */}
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[3.6, 1.9, 0.02]} />
          <meshStandardMaterial color="#8b7355" />
        </mesh>
        {/* タイトル */}
        <Text
          position={[0, 0.6, 0.1]}
          fontSize={0.2}
          color="#ffcc00"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          ⚠注意
        </Text>
        {/* 注意書き内容 */}
        <Text
          position={[0, 0.1, 0.1]}
          fontSize={0.12}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          maxWidth={2.2}
          textAlign="left"
        >
          •ボールの発射はランダムです
        </Text>
        <Text
          position={[0, -0.2, 0.1]}
          fontSize={0.12}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          maxWidth={2.2}
          textAlign="left"
        >
          •操作者を切り替える場合はリセットしてください
        </Text>
        <Text
          position={[0, -0.5, 0.1]}
          fontSize={0.12}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          maxWidth={2.2}
          textAlign="left"
        >
          •観戦者ボールは、操作者の約1秒後に再生されます
        </Text>
      </group>
    </group>
  )
}
