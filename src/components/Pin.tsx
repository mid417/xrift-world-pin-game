import { RigidBody, CollisionEnterPayload } from '@react-three/rapier'
import { useRef, useState } from 'react'
import { Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import { COLORS, PACHINKO_CONFIG } from '../constants'

interface PinProps {
  position: [number, number, number]
  onHit?: () => void
}

export const Pin: React.FC<PinProps> = ({ position, onHit }) => {
  const meshRef = useRef<Mesh>(null)
  const [isHit, setIsHit] = useState(false)
  const hitTimeRef = useRef(0)

  // ヒット時のアニメーション（光る効果）
  useFrame((_, delta) => {
    if (isHit && meshRef.current) {
      hitTimeRef.current += delta
      // 0.3秒後に元の色に戻す
      if (hitTimeRef.current > 0.3) {
        setIsHit(false)
        hitTimeRef.current = 0
      }
    }
  })

  const handleCollision = (_payload: CollisionEnterPayload) => {
    setIsHit(true)
    hitTimeRef.current = 0
    onHit?.()
  }

  return (
    <RigidBody
      type="fixed"
      colliders="hull"
      restitution={0.8}
      friction={0.1}
      position={position}
      rotation={[Math.PI / 2, 0, 0]}
      onCollisionEnter={handleCollision}
    >
      <mesh ref={meshRef} castShadow>
        <cylinderGeometry
          args={[
            PACHINKO_CONFIG.pinRadius,
            PACHINKO_CONFIG.pinRadius,
            PACHINKO_CONFIG.pinHeight,
            16,
          ]}
        />
        <meshStandardMaterial
          color={isHit ? COLORS.pachinko.pinHit : COLORS.pachinko.pin}
          metalness={0.8}
          roughness={0.2}
          emissive={isHit ? COLORS.pachinko.pinHit : '#000000'}
          emissiveIntensity={isHit ? 0.5 : 0}
        />
      </mesh>
    </RigidBody>
  )
}
