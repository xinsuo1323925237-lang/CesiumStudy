<template>
  <CesiumViewer/>
</template>

<script setup lang="ts">
import CesiumViewer from '@/components/CesiumViewer.vue'
</script>

<style>
*{
  margin: 0;
  padding: 0;
}
html,body,#app{
  width: 100%;
  height: 100%;
}
/*  cesium的版权信息隐藏 */
.cesium-widget-credits {
    display: none !important;
    visibility: hidden !important;
}
</style>
