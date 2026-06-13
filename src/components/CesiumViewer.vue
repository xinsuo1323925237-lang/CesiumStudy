<template>
  <div ref="cesiumContainer" class="cesium-full-screen"></div>
  <TrackStylePanel/>
</template>
<script setup lang="ts">
import * as Cesium from 'cesium';
import TrackStylePanel from '@/components/TrackStylePanel.vue';
import { useInitCesiumViewer } from '@/composables/useInitCesiumViewer';
import { useFlightReplay } from '@/composables/useFlightReplay';
import { ref, onMounted, onBeforeUnmount, watch, watchEffect} from 'vue';
import type { FlightDataType } from '@/types/flightDataType';
import { useTrackStore } from '@/store/trackStore';
import { storeToRefs } from 'pinia';
const trackStore = useTrackStore();
const {trackStyle,planeIdList,selectedPlaneId} = storeToRefs(trackStore) ;
const cesiumContainer = ref<HTMLDivElement | null>(null);
const { viewer,init,destroy } = useInitCesiumViewer(
    cesiumContainer,{
    //不显示时间线控件
    timeline: true,
    //不显示动画控件
    animation: true,
});

onMounted(async() => {
    init();
    const {getFlightData,addAirplaneModel,buildPositionProperty,buildFullRouteTrack } = useFlightReplay(viewer);
    const hf_bj_Route = ref<FlightDataType[] | null>(null);
    //获取飞行轨迹数据
    //断言去除ts类型警告
    hf_bj_Route.value = await getFlightData("flightData/hefei_beijing.json") as FlightDataType[];
    //获取采样
    const hf_bj_RouteProperty = buildPositionProperty(hf_bj_Route.value);
    //加载飞机模型
    addAirplaneModel("glb/Cesium_Air.glb",planeIdList.value["FP-985-1"] ,hf_bj_RouteProperty.property,hf_bj_RouteProperty.stopTime);
    //构建轨迹
    buildFullRouteTrack(viewer, hf_bj_Route.value,"hf_bj_Route");

    const sh_cq_Route = ref<FlightDataType[] | null>(null);
    sh_cq_Route.value = await getFlightData("flightData/shanghai_chongqing.json") as FlightDataType[];
    const sh_cq_RouteProperty = buildPositionProperty(sh_cq_Route.value);
    addAirplaneModel("glb/Cesium_Air.glb",planeIdList.value["FP-985-2"],sh_cq_RouteProperty.property,sh_cq_RouteProperty.stopTime);
    //构建轨迹
    buildFullRouteTrack(viewer, sh_cq_Route.value,"sh_cq_Route");
  

  // Cesium.Color → "#rrggbb" 十六进制字符串
    function colorToHex(color: Cesium.Color): string {
      const r = Math.round(color.red * 255).toString(16).padStart(2, '0')
      const g = Math.round(color.green * 255).toString(16).padStart(2, '0')
      const b = Math.round(color.blue * 255).toString(16).padStart(2, '0')
      return `#${r}${g}${b}`
    }

    const planeSelected = ref<Cesium.Entity | null>(null);
      //监听函数不能写value
    watch(selectedPlaneId,(newId,oldId)=>{

        if (!viewer.value) return

  // 1. 无论如何，先清除上一架的高亮
  if (oldId) {
    const oldPlane = viewer.value.entities.getById(oldId)
    if (oldPlane?.model) {
      oldPlane.model.silhouetteColor = new Cesium.ConstantProperty(Cesium.Color.TRANSPARENT)
      oldPlane.model.silhouetteSize = new Cesium.ConstantProperty(0)
    }
  }
      // 2. 没有新选中（取消选中）就直接返回
      if (!newId) {
        planeSelected.value = null
        return
      }

      // 3. 高亮新选中的飞机
      planeSelected.value = viewer.value.entities.getById(newId) || null
      if (!planeSelected.value?.model) return

      planeSelected.value.model.silhouetteColor = new Cesium.ConstantProperty(
        Cesium.Color.YELLOW.withAlpha(1.0)
      )

      planeSelected.value.model.silhouetteSize = new Cesium.ConstantProperty(3)
          //获取当前选中的飞机

      planeSelected.value = viewer.value.entities.getById(newId) || null;
      if (!planeSelected.value?.path) return
      const path = planeSelected.value.path
      const mat = path.material as Cesium.PolylineGlowMaterialProperty
      const time = viewer?.value?.clock.currentTime
    // 2. 读取颜色 —— material 是 ColorMaterialProperty，颜色藏在里面
     const color = mat.color?.getValue(time) as Cesium.Color | undefined
     const width = path.width?.getValue(time) as number | undefined
      if (!color || !width) return
    // 转成 hex 字符串给颜色选择器
      trackStyle.value.color = colorToHex(color)
      trackStyle.value.opacity = color.alpha
      trackStyle.value.width = width
      trackStyle.value.show = planeSelected.value.show
    },{deep:true,immediate: true })



    watch(trackStyle,()=>{
      //获取当前选中的飞机
      planeSelected.value = viewer.value?.entities.getById(selectedPlaneId.value as string) || null;
      if (!planeSelected.value?.path) return
      const path = planeSelected?.value.path
      path.material = new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.1,
        color: Cesium.Color.fromCssColorString(trackStyle.value.color).withAlpha(trackStyle.value.opacity)
      })
      path.width = new Cesium.ConstantProperty(trackStyle.value.width)
      planeSelected.value.show = trackStyle.value.show
    },{deep:true})
});

onBeforeUnmount(() => {
  destroy()
})

</script>
<style scoped>
.cesium-full-screen {
  width: 100%;
  height: 100%;
  display: block;
}

</style>