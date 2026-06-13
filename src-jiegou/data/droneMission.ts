import type { DroneWaypoint } from '@/types/drone'

export const droneMission: DroneWaypoint[] = [
  {
    id: 'wp-01',
    name: '起飞点',
    longitude: 116.3912,
    latitude: 39.9074,
    height: 120,
    seconds: 0,
    speed: 0,
  },
  {
    id: 'wp-02',
    name: '东侧巡检',
    longitude: 116.4018,
    latitude: 39.9129,
    height: 260,
    seconds: 55,
    speed: 16,
  },
  {
    id: 'wp-03',
    name: '河道转弯',
    longitude: 116.4144,
    latitude: 39.9078,
    height: 340,
    seconds: 115,
    speed: 18,
  },
  {
    id: 'wp-04',
    name: '塔架盘旋',
    longitude: 116.4116,
    latitude: 39.8978,
    height: 420,
    seconds: 180,
    speed: 13,
  },
  {
    id: 'wp-05',
    name: '低空复核',
    longitude: 116.3972,
    latitude: 39.8948,
    height: 230,
    seconds: 245,
    speed: 15,
  },
  {
    id: 'wp-06',
    name: '返航降落',
    longitude: 116.3912,
    latitude: 39.9074,
    height: 80,
    seconds: 315,
    speed: 10,
  },
]

export const missionSummary = {
  name: '城市低空无人机巡检',
  aircraft: 'DJI M350 RTK',
  pilot: 'Remote Pilot A',
}
