import * as Cesium from 'cesium'
import {ref, type Ref } from 'vue'//这里Ref是一个类型
export function useInitCesiumViewer(
    containerRef: Ref<HTMLElement | null>,
    options: Cesium.Viewer.ConstructorOptions = {}
    ) {
    const viewer = ref<Cesium.Viewer | null>(null)    
    function init() {
        //容器不存在，或 Viewer 已创建过，停止。
        if(!containerRef.value|| viewer.value) {return}
        Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJiODA2MjRiNi1iNzM1LTQyODctOWQ4My0yYTlhZWNlZjgyNWMiLCJpZCI6MTA4MzMzLCJpYXQiOjE3NzU0NTg5OTd9.RFV_KUaIN785u2aVxH5QaRx7qUyYzPoVBv_PL_LmxNM";
        const container = containerRef.value
        const cesiumViewer = new Cesium.Viewer(container, {
            animation: true, // 动画控制
            baseLayerPicker: false, // 底图切换控件
            fullscreenButton: false, // 全屏按钮
            geocoder: false, // 地理位置查询定位控件
            homeButton: false, // 默认相机位置控件
            infoBox: false, // 信息框
            sceneModePicker: false, // 场景模式切换控件
            selectionIndicator: false, // 选择指示器
            ...options,
        });
        viewer.value = cesiumViewer
    }
    function destroy() {
        //这个响应式对象存在，且持有的 Cesium 实例没有被销毁
        if(viewer.value && !viewer.value.isDestroyed) {
            viewer.value.destroy()
            viewer.value = null
        }
    }
    return {
        viewer, init, destroy
    }
}