import { RigidBody } from '@react-three/rapier'
import { COLORS, WORLD_CONFIG } from './constants'
import { Skybox } from '@xrift/world-components'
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
      <pointLight position={[0, 5, 5]} intensity={0.5} color={COLORS.pachinko.pin} />

      {/* 地面 */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>ｊ
          <planeGeometry args={[worldSize, worldSize]} />
          <meshStandardMaterial color={COLORS.ground} />
        </mesh>
      </RigidBody>

      {/* パチンコゲーム */}
      <PachinkoGame position={[0, 3.5, -5]} />
    </group>
  )
}
