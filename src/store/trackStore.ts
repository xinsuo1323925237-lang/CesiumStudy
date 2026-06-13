import {defineStore} from 'pinia'
import {ref} from 'vue'
import {defaultTrackStyle, type TrackStyle} from '@/types/trackStyleType'
export const useTrackStore = defineStore('trackStore', ()=>{
  //飞机id对象
  const planeIdList =ref<Record<string, string>>({
    "FP-985-1":"FP-985-1",
    "FP-985-2":"FP-985-2",
  })
  const selectedPlaneId = ref<string | null>(null)
  selectedPlaneId.value = planeIdList.value["FP-985-1"] || null;
    // 新增：轨迹线样式
  const trackStyle = ref<TrackStyle>({ ...defaultTrackStyle });
  // 新增：轨迹线样式 可以只修改部分属性
  function updateTrackStyle(patch: Partial<TrackStyle>) {
    Object.assign(trackStyle.value, patch);
  }

  return {
    trackStyle, updateTrackStyle,planeIdList,selectedPlaneId
  }



})