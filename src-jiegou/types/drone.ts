export interface DroneWaypoint {
  id: string
  name: string
  longitude: number
  latitude: number
  height: number
  seconds: number
  speed: number
}

export type FlightMode = 'overview' | 'follow' | 'cockpit'

export interface DroneTelemetry {
  elapsedSeconds: number
  progress: number
  longitude: number
  latitude: number
  height: number
  currentLeg: string
}
