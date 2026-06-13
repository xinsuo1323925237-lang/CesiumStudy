<template>
  <main class="mission-shell">
    <aside class="mission-panel">
      <div>
        <p class="eyebrow">Cesium + Vue3 + Vite</p>
        <h1>{{ missionSummary.name }}</h1>
        <p class="mission-copy">
          {{ missionSummary.aircraft }} 正在执行城市低空航线巡检，航点、轨迹、遥测和相机模式都由 Vue 状态驱动。
        </p>
      </div>

      <section class="metric-grid" aria-label="无人机遥测">
        <article>
          <span>经度</span>
          <strong>{{ telemetry.longitude.toFixed(5) }}</strong>
        </article>
        <article>
          <span>纬度</span>
          <strong>{{ telemetry.latitude.toFixed(5) }}</strong>
        </article>
        <article>
          <span>高度</span>
          <strong>{{ telemetry.height.toFixed(0) }} m</strong>
        </article>
        <article>
          <span>飞行时间</span>
          <strong>{{ formatTime(telemetry.elapsedSeconds) }}</strong>
        </article>
      </section>

      <section class="control-block">
        <div class="progress-head">
          <span>{{ telemetry.currentLeg }}</span>
          <strong>{{ telemetry.progress.toFixed(0) }}%</strong>
        </div>
        <div class="progress-track">
          <span :style="{ width: `${telemetry.progress}%` }"></span>
        </div>
      </section>

      <section class="control-block">
        <div class="button-row">
          <button type="button" class="primary" @click="togglePlay">
            {{ isPlaying ? '暂停' : '开始飞行' }}
          </button>
          <button type="button" @click="resetFlight">重置</button>
        </div>
      </section>

      <section class="control-block">
        <label for="speed">飞行倍率</label>
        <select id="speed" v-model.number="selectedSpeed" @change="setSpeed(selectedSpeed)">
          <option v-for="speed in speedOptions" :key="speed" :value="speed">{{ speed }}x</option>
        </select>
      </section>

      <section class="control-block">
        <span class="label">相机模式</span>
        <div class="segmented">
          <button
            v-for="item in modeOptions"
            :key="item.value"
            type="button"
            :class="{ active: mode === item.value }"
            @click="setMode(item.value)"
          >
            {{ item.label }}
          </button>
        </div>
      </section>

      <section class="waypoint-list" aria-label="航点列表">
        <div v-for="waypoint in waypoints" :key="waypoint.id" class="waypoint-item">
          <span>{{ waypoint.name }}</span>
          <strong>{{ waypoint.height }} m</strong>
        </div>
      </section>
    </aside>

    <section class="viewer-wrap">
      <div ref="cesiumContainer" class="cesium-container"></div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { droneMission, missionSummary } from '@/data/droneMission'
import { useDroneMission } from '@/composables/useDroneMission'
import type { FlightMode } from '@/types/drone'

const cesiumContainer = ref<HTMLElement | null>(null)
const selectedSpeed = ref(1)
const speedOptions = [1, 3, 8, 15]
const waypoints = droneMission
const modeOptions: Array<{ label: string; value: FlightMode }> = [
  { label: '总览', value: 'overview' },
  { label: '跟随', value: 'follow' },
  { label: '座舱', value: 'cockpit' },
]

const { isPlaying, mode, telemetry, init, destroy, togglePlay, resetFlight, setMode, setSpeed } = useDroneMission(
  cesiumContainer,
  {
    waypoints,
  },
)

function formatTime(seconds: number) {
  const minute = Math.floor(seconds / 60)
  const second = Math.floor(seconds % 60)
  return `${minute.toString().padStart(2, '0')}:${second.toString().padStart(2, '0')}`
}

onMounted(init)
onBeforeUnmount(destroy)
</script>
