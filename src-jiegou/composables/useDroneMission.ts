import { computed, ref, shallowRef, type Ref } from 'vue'
import * as Cesium from 'cesium'
import type { DroneTelemetry, DroneWaypoint, FlightMode } from '@/types/drone'

const droneIconSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <defs>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#06121f" flood-opacity=".45"/>
    </filter>
  </defs>
  <g filter="url(#shadow)">
    <path d="M48 16 60 51 48 45 36 51Z" fill="#f7fbff" stroke="#0f172a" stroke-width="3"/>
    <path d="M48 45 76 60 68 68 48 57 28 68 20 60Z" fill="#24d3ee" stroke="#0f172a" stroke-width="3"/>
    <circle cx="20" cy="60" r="9" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <circle cx="76" cy="60" r="9" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <circle cx="48" cy="45" r="6" fill="#ffcf33" stroke="#0f172a" stroke-width="3"/>
  </g>
</svg>`

const droneIcon = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(droneIconSvg)}`

interface UseDroneMissionOptions {
  waypoints: DroneWaypoint[]
}

/**
 * 使用无人机任务控制的组合式函数
 * @param containerRef - 容器元素的引用
 * @param options - 无人机任务选项，包含航点信息
 */
export function useDroneMission(containerRef: Ref<HTMLElement | null>, options: UseDroneMissionOptions) {
  // 创建 Cesium 查看器的响应式引用
  const viewer = shallowRef<Cesium.Viewer | null>(null)
  // 创建无人机实体的响应式引用
  const droneEntity = shallowRef<Cesium.Entity | null>(null)
  // 创建位置属性的响应式引用
  const positionProperty = shallowRef<Cesium.SampledPositionProperty | null>(null)
  // 创建飞行模式的响应式状态
  const mode = ref<FlightMode>('overview')
  // 创建是否正在播放的响应式状态
  const isPlaying = ref(false)
  // 创建遥测数据的响应式状态
  const telemetry = ref<DroneTelemetry>({
    elapsedSeconds: 0, // 已经过去的秒数
    progress: 0, // 任务进度百分比
    longitude: options.waypoints[0]?.longitude ?? 0, // 经度
    latitude: options.waypoints[0]?.latitude ?? 0, // 纬度
    height: options.waypoints[0]?.height ?? 0, // 高度
    currentLeg: options.waypoints[0]?.name ?? '未开始', // 当前航段
  })

  // 计算任务总时长
  const totalSeconds = computed(() => options.waypoints.at(-1)?.seconds ?? 0)

  // 任务开始时间
  let startTime: Cesium.JulianDate | null = null
  // 任务结束时间
  let stopTime: Cesium.JulianDate | null = null
  // 时钟事件处理函数
  let tickHandler: ((clock: Cesium.Clock) => void) | null = null

  /**
   * 初始化 Cesium 查看器
   */
  function init() {
    Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJiODA2MjRiNi1iNzM1LTQyODctOWQ4My0yYTlhZWNlZjgyNWMiLCJpZCI6MTA4MzMzLCJpYXQiOjE3NzU0NTg5OTd9.RFV_KUaIN785u2aVxH5QaRx7qUyYzPoVBv_PL_LmxNM";
    const container = containerRef.value
    //如果容器不存在，或者 Viewer 已经被创建过了，就直接停止执行函数，不再往下走。
    if (!container || viewer.value) return

    // 创建 Cesium 查看器实例
    const cesiumViewer = new Cesium.Viewer(container, {
      // 禁用默认控件
      animation: false,
      timeline: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      baseLayerPicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
      // 设置地形提供者
      terrainProvider: new Cesium.EllipsoidTerrainProvider(),
    })

    // 配置场景
    if (cesiumViewer.scene.skyAtmosphere) {
      cesiumViewer.scene.skyAtmosphere.show = true
    }
    cesiumViewer.scene.globe.enableLighting = true
    cesiumViewer.scene.screenSpaceCameraController.minimumZoomDistance = 250
    cesiumViewer.scene.screenSpaceCameraController.maximumZoomDistance = 80000

    viewer.value = cesiumViewer
    buildMission(cesiumViewer)
  }

  /**
   * 构建任务航线
   * @param cesiumViewer - Cesium 查看器实例
   */
  function buildMission(cesiumViewer: Cesium.Viewer) {
    const firstWaypoint = options.waypoints[0]
    const lastWaypoint = options.waypoints.at(-1)
    if (!firstWaypoint || !lastWaypoint) return

    // 设置任务时间范围
    startTime = Cesium.JulianDate.now()
    stopTime = Cesium.JulianDate.addSeconds(startTime, lastWaypoint.seconds, new Cesium.JulianDate())

    // 创建采样位置属性
    const sampledPosition = new Cesium.SampledPositionProperty()
    const routePositions = options.waypoints.map((waypoint) => {
      const sampleTime = Cesium.JulianDate.addSeconds(
        startTime as Cesium.JulianDate,
        waypoint.seconds,
        new Cesium.JulianDate(),
      )
      const position = Cesium.Cartesian3.fromDegrees(waypoint.longitude, waypoint.latitude, waypoint.height)
      sampledPosition.addSample(sampleTime, position)
      return position
    })

    // 设置插值选项
    sampledPosition.setInterpolationOptions({
      interpolationDegree: 2,
      interpolationAlgorithm: Cesium.HermitePolynomialApproximation,
    })

    positionProperty.value = sampledPosition

    // 配置时钟
    cesiumViewer.clock.startTime = startTime.clone()
    cesiumViewer.clock.stopTime = stopTime.clone()
    cesiumViewer.clock.currentTime = startTime.clone()
    cesiumViewer.clock.clockRange = Cesium.ClockRange.LOOP_STOP
    cesiumViewer.clock.multiplier = 1
    cesiumViewer.clock.shouldAnimate = false

    // 添加航线
    cesiumViewer.entities.add({
      name: '计划航线',
      polyline: {
        positions: routePositions,
        width: 4,
        material: new Cesium.PolylineGlowMaterialProperty({
          color: Cesium.Color.fromCssColorString('#27e0ff'),
          glowPower: 0.18,
        }),
      },
    })

    // 添加航点标记
    options.waypoints.forEach((waypoint, index) => {
      cesiumViewer.entities.add({
        name: waypoint.name,
        position: Cesium.Cartesian3.fromDegrees(waypoint.longitude, waypoint.latitude, waypoint.height),
        point: {
          pixelSize: index === 0 || index === options.waypoints.length - 1 ? 14 : 10,
          color: Cesium.Color.fromCssColorString(index === 0 ? '#3ee97a' : '#ffcf33'),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: waypoint.name,
          font: '13px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -28),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      })
    })

    // 添加无人机实体
    droneEntity.value = cesiumViewer.entities.add({
      name: '巡检无人机',
      availability: new Cesium.TimeIntervalCollection([
        new Cesium.TimeInterval({
          start: startTime,
          stop: stopTime,
        }),
      ]),
      position: sampledPosition,
      orientation: new Cesium.VelocityOrientationProperty(sampledPosition),
      billboard: {
        image: droneIcon,
        scale: 0.62,
        alignedAxis: Cesium.Cartesian3.UNIT_Z,
        verticalOrigin: Cesium.VerticalOrigin.CENTER,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      path: {
        resolution: 1,
        width: 5,
        leadTime: 0,
        trailTime: lastWaypoint.seconds,
        material: new Cesium.PolylineGlowMaterialProperty({
          color: Cesium.Color.fromCssColorString('#ff5c7a'),
          glowPower: 0.2,
        }),
      },
    })

    // 设置时钟事件处理
   // 1. onTick 只同步遥测，相机更新分离
tickHandler = (clock) => {
  syncTelemetry(clock.currentTime)
  // 只在播放时更新相机，overview 模式完全不干预
  if (cesiumViewer.clock.shouldAnimate && mode.value !== 'overview') {
    updateCamera(clock.currentTime)
  }
}
    cesiumViewer.clock.onTick.addEventListener(tickHandler)

    // 初始化遥测数据
    syncTelemetry(startTime)
    flyOverview()
  }

  /**
   * 同步遥测数据
   * @param currentTime - 当前时间
   */
  function syncTelemetry(currentTime: Cesium.JulianDate) {
    if (!startTime || !stopTime || !positionProperty.value) return

    const elapsedSeconds = Math.max(0, Cesium.JulianDate.secondsDifference(currentTime, startTime))
    const duration = Math.max(1, Cesium.JulianDate.secondsDifference(stopTime, startTime))
    const currentPosition = positionProperty.value.getValue(currentTime)
    const cartographic = currentPosition ? Cesium.Cartographic.fromCartesian(currentPosition) : null
    const currentWaypoint = findCurrentLeg(elapsedSeconds)

    telemetry.value = {
      elapsedSeconds,
      progress: Math.min(100, (elapsedSeconds / duration) * 100),
      longitude: cartographic ? Cesium.Math.toDegrees(cartographic.longitude) : telemetry.value.longitude,
      latitude: cartographic ? Cesium.Math.toDegrees(cartographic.latitude) : telemetry.value.latitude,
      height: cartographic ? cartographic.height : telemetry.value.height,
      currentLeg: currentWaypoint,
    }

    isPlaying.value = viewer.value?.clock.shouldAnimate ?? false
  }

  /**
   * 查找当前航段
   * @param elapsedSeconds - 已经过去的秒数
   * @returns 当前航段名称
   */
// 4. findCurrentLeg 边界修复
function findCurrentLeg(elapsedSeconds: number) {
  const waypoints = options.waypoints
  if (!waypoints.length) return '未开始'
  
  const nextIndex = waypoints.findIndex((wp) => wp.seconds > elapsedSeconds)
  
  if (nextIndex === -1) return waypoints.at(-1)?.name ?? '已完成'  // 飞完了
  if (nextIndex === 0) return waypoints[0]?.name ?? '起飞'          // 还没起飞
  return `${waypoints[nextIndex - 1]?.name} -> ${waypoints[nextIndex]?.name}`
}

  /**
   * 更新相机位置
   * @param currentTime - 当前时间
   */
// 2. updateCamera 中 chase 模式改用 setView 而非每帧 lookAtTransform
// 或者直接用 Cesium 内置的 trackedEntity + offset，避免手动控制相机

function updateCamera(currentTime: Cesium.JulianDate) {
  const cesiumViewer = viewer.value
  const entity = droneEntity.value
  if (!cesiumViewer || !entity || mode.value === 'overview') return

  if (mode.value === 'follow') {
    // 只在首次切换时设置，不要每帧重设
    if (cesiumViewer.trackedEntity !== entity) {
      cesiumViewer.trackedEntity = entity
    }
    return
  }

  // chase 模式：只在 trackedEntity 未清除时清除一次
  if (cesiumViewer.trackedEntity) {
    cesiumViewer.trackedEntity = undefined
  }

  const sampledPosition = positionProperty.value
  if (!sampledPosition) return
  const position = sampledPosition.getValue(currentTime)
  if (!position) return

  const transform = Cesium.Transforms.eastNorthUpToFixedFrame(position)
  cesiumViewer.camera.lookAtTransform(
    transform,
    new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-14), 750),
  )
}

  /**
   * 切换播放状态
   */
  function togglePlay() {
    const cesiumViewer = viewer.value
    if (!cesiumViewer) return

    cesiumViewer.clock.shouldAnimate = !cesiumViewer.clock.shouldAnimate
    isPlaying.value = cesiumViewer.clock.shouldAnimate
  }

  /**
   * 重置飞行状态
   */
  function resetFlight() {
    const cesiumViewer = viewer.value
    if (!cesiumViewer || !startTime) return

    cesiumViewer.clock.currentTime = startTime.clone()
    cesiumViewer.clock.shouldAnimate = false
    isPlaying.value = false
    syncTelemetry(cesiumViewer.clock.currentTime)
    if (mode.value === 'overview') flyOverview()
  }

  /**
   * 设置播放速度
   * @param multiplier - 速度倍数
   */
  function setSpeed(multiplier: number) {
    const cesiumViewer = viewer.value
    if (!cesiumViewer) return

    cesiumViewer.clock.multiplier = multiplier
  }

  /**
   * 设置飞行模式
   * @param nextMode - 飞行模式
   */
  // 3. setMode 切换到 overview 时，要解除 lookAtTransform 锁定
function setMode(nextMode: FlightMode) {
  mode.value = nextMode
  const cesiumViewer = viewer.value
  if (!cesiumViewer) return

  if (nextMode === 'overview') {
    cesiumViewer.trackedEntity = undefined
    // ← 必须先解除 lookAtTransform，否则相机被锁死
    cesiumViewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY)
    flyOverview()
    return
  }

  if (!cesiumViewer.clock.shouldAnimate) {
    updateCamera(cesiumViewer.clock.currentTime)
  }
}

  /**
   * 飞到概览视角
   */
  function flyOverview() {
    const cesiumViewer = viewer.value
    if (!cesiumViewer || options.waypoints.length === 0) return

    const rectangle = Cesium.Rectangle.fromDegrees(
      Math.min(...options.waypoints.map((waypoint) => waypoint.longitude)) - 0.008,
      Math.min(...options.waypoints.map((waypoint) => waypoint.latitude)) - 0.008,
      Math.max(...options.waypoints.map((waypoint) => waypoint.longitude)) + 0.008,
      Math.max(...options.waypoints.map((waypoint) => waypoint.latitude)) + 0.008,
    )

    cesiumViewer.camera.flyTo({
      destination: rectangle,
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-55),
        roll: 0,
      },
      duration: 1.2,
    })
  }

  /**
   * 销毁资源
   */
  function destroy() {
    const cesiumViewer = viewer.value
    if (!cesiumViewer) return

    if (tickHandler) {
      cesiumViewer.clock.onTick.removeEventListener(tickHandler)
    }
    cesiumViewer.destroy()
    viewer.value = null
    droneEntity.value = null
    positionProperty.value = null
  }

  // 返回方法和状态
  return {
    isPlaying,
    mode,
    telemetry,
    totalSeconds,
    init,
    destroy,
    togglePlay,
    resetFlight,
    setMode,
    setSpeed,
  }
}
