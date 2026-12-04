import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import * as THREE from 'three'
import type { TimeOfDay } from '../data/worldData'
import { GrassField } from '../world/GrassField'
import { InteractiveProps } from '../world/InteractiveProps'
import { IslandTerrain } from '../world/IslandTerrain'
import { PlayerRover, type RoverTelemetry, type TouchVector } from '../world/PlayerRover'
import { TireTracks } from '../world/TireTracks'
import { WorldEnvironment } from '../world/WorldEnvironment'
import { ZonePavilions } from '../world/ZonePavilions'

interface WorldSceneProps {
  teleportTarget: [number, number, number] | null
  onTeleportComplete: () => void
  lowPower: boolean
  paused: boolean
  timeOfDay: TimeOfDay
  resetPropsKey: number
  activeZoneId: string | null
  foundSecrets: string[]
  touchInputRef: React.MutableRefObject<TouchVector>
  boostRef: React.MutableRefObject<boolean>
  hopTriggerRef: React.MutableRefObject<boolean>
  telemetryRef: React.MutableRefObject<RoverTelemetry>
  onZoneChange: (zoneId: string | null) => void
  onSelectZone: (zoneId: string) => void
  onSecretFound: (id: string, title: string) => void
}

export function WorldScene({
  teleportTarget,
  onTeleportComplete,
  lowPower,
  paused,
  timeOfDay,
  resetPropsKey,
  activeZoneId,
  foundSecrets,
  touchInputRef,
  boostRef,
  hopTriggerRef,
  telemetryRef,
  onZoneChange,
  onSelectZone,
  onSecretFound,
}: WorldSceneProps) {
  return (
    <Canvas
      shadows={!lowPower}
      dpr={lowPower ? 1 : [1, 1.75]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      camera={{ position: [0, 9, 17], fov: 46, near: 0.3, far: 900 }}
      className="w-full h-full"
    >
      <WorldEnvironment timeOfDay={timeOfDay} lowPower={lowPower} />

      <Physics gravity={[0, -22, 0]}>
        <IslandTerrain timeOfDay={timeOfDay} />
        <InteractiveProps
          resetKey={resetPropsKey}
          foundSecrets={foundSecrets}
          onSecretFound={onSecretFound}
        />
        <PlayerRover
          teleportTarget={teleportTarget}
          onTeleportComplete={onTeleportComplete}
          paused={paused}
          lowPower={lowPower}
          timeOfDay={timeOfDay}
          touchInputRef={touchInputRef}
          boostRef={boostRef}
          hopTriggerRef={hopTriggerRef}
          telemetryRef={telemetryRef}
          onZoneChange={onZoneChange}
          onSecretFound={onSecretFound}
        />
      </Physics>

      <GrassField timeOfDay={timeOfDay} lowPower={lowPower} telemetryRef={telemetryRef} />
      <TireTracks lowPower={lowPower} telemetryRef={telemetryRef} />
      <ZonePavilions activeZoneId={activeZoneId} onSelectZone={onSelectZone} />
    </Canvas>
  )
}
