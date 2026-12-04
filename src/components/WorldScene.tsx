import { Canvas } from '@react-three/fiber'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import type { CameraMode, CarModelId, TimeOfDay } from '../data/worldData'
import { GrassField } from '../world/GrassField'
import { InteractiveProps } from '../world/InteractiveProps'
import { IslandTerrain } from '../world/IslandTerrain'
import { PlayerRover, type RoverTelemetry, type TouchVector } from '../world/PlayerRover'
import { TireTracks } from '../world/TireTracks'
import { WorkBillboards } from '../world/WorkBillboards'
import { WorldEnvironment } from '../world/WorldEnvironment'
import { ZonePavilions } from '../world/ZonePavilions'

interface WorldSceneProps {
  teleportTarget: [number, number, number] | null
  onTeleportComplete: () => void
  lowPower: boolean
  paused: boolean
  timeOfDay: TimeOfDay
  cameraMode: CameraMode
  carModel: CarModelId
  resetPropsKey: number
  activeZoneId: string | null
  foundSecrets: string[]
  touchInputRef: MutableRefObject<TouchVector>
  boostRef: MutableRefObject<boolean>
  hopTriggerRef: MutableRefObject<boolean>
  telemetryRef: MutableRefObject<RoverTelemetry>
  onZoneChange: (zoneId: string | null) => void
  onSelectZone: (zoneId: string) => void
  onCycleCameraMode: () => void
  onCycleCarModel: () => void
  onSecretFound: (id: string, title: string) => void
  onSceneReady?: () => void
}

export function WorldScene({
  teleportTarget,
  onTeleportComplete,
  lowPower,
  paused,
  timeOfDay,
  cameraMode,
  carModel,
  resetPropsKey,
  activeZoneId,
  foundSecrets,
  touchInputRef,
  boostRef,
  hopTriggerRef,
  telemetryRef,
  onZoneChange,
  onSelectZone,
  onCycleCameraMode,
  onCycleCarModel,
  onSecretFound,
  onSceneReady,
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
      onCreated={() => {
        if (onSceneReady) {
          requestAnimationFrame(() => onSceneReady())
        }
      }}
      camera={{ position: [0, 68, 16], fov: 48, near: 0.3, far: 900 }}
      className="w-full h-full"
    >
      <WorldEnvironment timeOfDay={timeOfDay} lowPower={lowPower} />
      <IslandTerrain timeOfDay={timeOfDay} telemetryRef={telemetryRef} />
      <InteractiveProps
        resetKey={resetPropsKey}
        telemetryRef={telemetryRef}
        foundSecrets={foundSecrets}
        onSecretFound={onSecretFound}
      />
      <PlayerRover
        paused={paused}
        timeOfDay={timeOfDay}
        cameraMode={cameraMode}
        carModel={carModel}
        teleportTarget={teleportTarget}
        onTeleportComplete={onTeleportComplete}
        touchInputRef={touchInputRef}
        boostRef={boostRef}
        hopTriggerRef={hopTriggerRef}
        telemetryRef={telemetryRef}
        onZoneChange={onZoneChange}
        onCycleCameraMode={onCycleCameraMode}
        onCycleCarModel={onCycleCarModel}
        onSecretFound={onSecretFound}
      />

      <GrassField timeOfDay={timeOfDay} lowPower={lowPower} telemetryRef={telemetryRef} />
      <TireTracks lowPower={lowPower} telemetryRef={telemetryRef} />
      <ZonePavilions activeZoneId={activeZoneId} onSelectZone={onSelectZone} />
      <WorkBillboards telemetryRef={telemetryRef} lowPower={lowPower} timeOfDay={timeOfDay} />
    </Canvas>
  )
}
