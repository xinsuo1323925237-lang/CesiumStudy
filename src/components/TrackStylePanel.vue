<template>
  <div class="style-panel">
    <div class="panel-header">
      <h3>轨迹线样式</h3>
    </div>
    <div class="control-group">
      <!-- 飞机选择 -->
      <div class="control-item">
        <label class="label-text">选择飞机</label>
        <div class="plane-select-wrapper">
          <div
            v-for="(value, key) in planeIdList"
            :key="key"
            class="plane-option"
            :class="{ active: selectedPlaneId === value }"
            @click="selectedPlaneId = value"
          >
            <span class="plane-icon">✈</span>
            <span class="plane-id">{{ value }}</span>
            <span class="check-mark" v-if="selectedPlaneId === value">✓</span>
          </div>
        </div>
      </div>

      <!-- 颜色 -->
      <div class="control-item">
        <label class="label-text">线条颜色</label>
        <div class="color-wrapper">
          <input
            type="color"
            v-model="trackStyle.color"
          />
          <span class="color-value">{{ trackStyle.color }}</span>
        </div>
      </div>

      <!-- 宽度 -->
      <div class="control-item">
        <label class="label-text">线条宽度</label>
        <div class="slider-wrapper">
          <input
            type="range" min="5" max="20" step="1"
            v-model.number="trackStyle.width"
          />
          <span class="value-tag">{{ trackStyle.width }}px</span>
        </div>
      </div>

      <!-- 透明度 -->
      <div class="control-item">
        <label class="label-text">透明度</label>
        <div class="slider-wrapper">
          <input
            type="range" min="0" max="1" step="0.1"
            v-model.number="trackStyle.opacity"
          />
          <span class="value-tag">{{ Math.round(trackStyle.opacity * 100) }}%</span>
        </div>
      </div>

      <!-- 显隐 -->
      <div class="control-item toggle-item">
        <label class="switch">
          <input type="checkbox" v-model="trackStyle.show" />
          <span class="slider round"></span>
        </label>
        <span class="label-text switch-label">显示模型</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useTrackStore } from '@/store/trackStore'

const store = useTrackStore()
//只对store中的trackStyle进行响应式处理
const { trackStyle,planeIdList,selectedPlaneId } = storeToRefs(store)
</script>

<style scoped>
.style-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 280px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px); /* 毛玻璃效果 */
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.5);
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: #333;
  transition: all 0.3s ease;
}

.style-panel:hover {
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
}

.panel-header {
  padding: 16px 20px;
  border-bottom: 1px solid #eee;
  background-color: #f8f9fa;
}

.panel-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
}

.control-group {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.control-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label-text {
  font-size: 13px;
  font-weight: 500;
  color: #666;
  display: flex;
  align-items: center;
}

/* 颜色选择器样式 */
.color-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}

input[type="color"] {
  -webkit-appearance: none;
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  cursor: pointer;
  padding: 0;
  background: none;
  overflow: hidden;
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

input[type="color"]::-webkit-color-swatch-wrapper {
  padding: 0;
}

input[type="color"]::-webkit-color-swatch {
  border: none;
  border-radius: 8px;
}

.color-value {
  font-size: 12px;
  color: #888;
  font-family: monospace;
}

/* 滑块样式 */
.slider-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

input[type="range"] {
  -webkit-appearance: none;
  width: 100%;
  height: 6px;
  background: #e9ecef;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #4facfe;
  background-image: linear-gradient(to right, #4facfe 0%, #00f2fe 100%);
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(79, 172, 254, 0.4);
  transition: transform 0.1s;
}

input[type="range"]::-webkit-slider-thumb:hover {
  transform: scale(1.1);
}

.value-tag {
  min-width: 45px;
  text-align: right;
  font-size: 12px;
  color: #4facfe;
  font-weight: 600;
}

/* 开关 样式 */
.toggle-item {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  padding-top: 16px;
  border-top: 1px dashed #eee;
}

.switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: .4s;
  border-radius: 24px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

input:checked + .slider {
  background-image: linear-gradient(to right, #4facfe 0%, #00f2fe 100%);
}

input:checked + .slider:before {
  transform: translateX(20px);
}

.switch-label {
  margin-left: 10px;
  cursor: pointer;
}

.plane-select-wrapper {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plane-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #e9ecef;
  background: #f8f9fa;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 13px;
  color: #555;
}

.plane-option:hover {
  border-color: #4facfe;
  background: #f0f8ff;
  color: #333;
}

.plane-option.active {
  border-color: #4facfe;
  background: linear-gradient(to right, rgba(79,172,254,0.1), rgba(0,242,254,0.1));
  color: #185FA5;
  font-weight: 600;
}

.plane-icon {
  font-size: 14px;
  line-height: 1;
}

.plane-id {
  flex: 1;
  font-family: monospace;
  letter-spacing: 0.5px;
}

.check-mark {
  font-size: 12px;
  color: #4facfe;
  font-weight: 700;
}
</style>
