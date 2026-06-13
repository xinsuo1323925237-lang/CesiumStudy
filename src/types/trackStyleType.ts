// types/settings.ts
export interface TrackStyle {
  color: string        // CSS hex，如 '#ff4400'
  width: number        // 像素宽度，1–10
  opacity: number      // 0–1
  show: boolean        // 是否显示轨迹线
}

export const defaultTrackStyle: TrackStyle = {
  color: '#eeff00',
  width: 3,
  opacity: 1,
  show: true,
}