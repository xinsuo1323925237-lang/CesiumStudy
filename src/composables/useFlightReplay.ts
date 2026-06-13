import * as Cesium from 'cesium';
import { onMounted, onUnmounted, ref, type Ref } from 'vue';
import { type FlightDataType } from '@/types/flightDataType';

// ---- 1. 真实飞行速度表 (m/s) ----
const SPEED_MS = {
  taxi:    8,    // 地面滑行   ~30 km/h
  climb:   180,  // 爬升       ~650 km/h
  cruise:  240,  // 巡航       ~850 km/h
  descent: 160,  // 下降       ~580 km/h
  landing: 70,   // 进近落地   ~250 km/h
}

// ---- 2. 根据高度 + 高度变化趋势判断阶段 ----
function detectPhase(
  curr: FlightDataType,
  next: FlightDataType | null
): keyof typeof SPEED_MS {
  const h = Number(curr.height)
  const dh = next ? Number(next.height) - Number(curr.height) : 0

  if (h < 50)   return 'taxi'
  if (h < 3000  && dh > 0)  return 'climb'
  if (h >= 8000 && Math.abs(dh) < 200) return 'cruise'
  if (h < 3000  && dh < 0)  return 'landing'
  if (dh < -50) return 'descent'
  if (dh > 50)  return 'climb'
  return 'cruise'
}

// ---- 3. 两点球面距离（米）----
function haversineMeters(
  lon1: number, lat1: number,
  lon2: number, lat2: number
): number {
  const R = 6_371_000
  const toRad = (d: number) => d * Math.PI / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export  function useFlightReplay(viewer: Ref<Cesium.Viewer | null>) {
    const flightData = ref<FlightDataType[] | null >(null);
    //这是异步函数，用于获取飞行数据
    async function getFlightData(url: string) {
        if (!viewer.value) return
        try {
            const response=await fetch(url)
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            const data: FlightDataType[] = await response.json()
            const processedData = data.map(item=> ({
                longitude: Number(item.longitude), //覆盖 longitude
                latitude: Number(item.latitude),   //覆盖 latitude
                height: Number(item.height)        //覆盖 height 
            })
            )
            flightData.value = processedData
            return data 
        }catch (error) {
            console.error('There has been a problem with your fetch operation:', error);
            return undefined 
        };
    }

       // 1、 起飞时间 
  const startTime = Cesium.JulianDate.fromDate(new Date())//将时间转换为JulianDate
  // 用于插值采样点
    function buildPositionProperty(
        routeData: FlightDataType[]
    ) {
        if (!viewer.value) return
        const property = new Cesium.SampledPositionProperty()//用于存储采样点
        //  Linear（省性能）
        property.setInterpolationOptions({
            interpolationDegree: 3,
            //线性插值
            interpolationAlgorithm: Cesium.LinearApproximation
        })

        let elapsedSeconds = 0  // 累计时间（秒）

        routeData.forEach((point, index) => {
            const next = routeData[index + 1] ?? null

            // 当前点的绝对时间
            const sampleTime = Cesium.JulianDate.addSeconds(
            startTime,
            elapsedSeconds,
            new Cesium.JulianDate()
            )

            // 加入采样 (时间+位置)
            property.addSample(
            sampleTime,
            Cesium.Cartesian3.fromDegrees(point.longitude, point.latitude, point.height)
            )

            // 计算到下一个点需要多少秒
            if (next) {
            const phase = detectPhase(point, next)
            const speedMs = SPEED_MS[phase]

            // 水平距离 + 垂直距离 → 三维距离
            const horizDist = haversineMeters(
                point.longitude, point.latitude,
                next.longitude,  next.latitude
            )
            const vertDist  = Math.abs(next.height - point.height)
            const dist3D    = Math.sqrt(horizDist ** 2 + vertDist ** 2)

            const intervalSec = dist3D / speedMs

            // 保护：最小 1 秒，避免数据重复点导致除零
            elapsedSeconds += Math.max(intervalSec, 1)
            }
        })

        const stopTime = Cesium.JulianDate.addSeconds(
            startTime,
            elapsedSeconds,
            new Cesium.JulianDate()
        )

        // 5、 设置播放时间范围
        viewer.value.clock.shouldAnimate = true; // 确保动画开启
        viewer.value.clock.startTime   = startTime.clone();
        viewer.value.clock.stopTime    = stopTime.clone();
        viewer.value.clock.currentTime = startTime.clone();
        viewer.value.clock.clockRange  = Cesium.ClockRange.CLAMPED; // 时间范围不超出设定的范围
        viewer.value.clock.multiplier  = 1;  // 播放倍速（5× 加速）
        viewer.value.timeline.zoomTo(startTime, stopTime);
        

        return {property, stopTime}
    }
    // 2、 获取飞机模型
   
    function addAirplaneModel(url: string, id: string, property: Cesium.SampledPositionProperty,  stopTime: Cesium.JulianDate) {
      if (!viewer.value) {
        throw new Error('Cesium Viewer is not initialized!')
      }
      const planeEntity = ref<Cesium.Entity | null>(null)
      // 6、 添加飞机实体，挂载 GLB 模型
      planeEntity.value = viewer.value.entities.add({
      id: id,
      availability: new Cesium.TimeIntervalCollection([
        new Cesium.TimeInterval({ start: startTime, stop: stopTime })
      ]),// 可显示的时间范围
      position: property,
      // VelocityOrientationProperty：自动根据飞行方向旋转模型朝向
      orientation: new Cesium.VelocityOrientationProperty(property),
      model: {
        uri: url,          // ← 替换为你的 GLB 路径
        minimumPixelSize: 64,
        maximumScale: 2000,
        runAnimations: true  // 播放 GLB 内置动画（螺旋桨等）
      },
      // 轨迹线（可选）
      path: {
        resolution: 1,
        material: new Cesium.PolylineGlowMaterialProperty({
          glowPower: 0.1,
          color: Cesium.Color.YELLOW.withAlpha(0.8)
        }),
        width: 10,
        leadTime: 0,// 显示多少秒之前开始轨迹
        trailTime: 600// 显示过去多少秒的轨迹
      }

    }); 
    // ⑦ 镜头跟随飞机（第三人称视角）
    //  viewer.value.trackedEntity = planeEntity.value;     
    return planeEntity
  }

    //绘制全程轨迹线
  function buildFullRouteTrack(viewer:Ref<Cesium.Viewer|null> , routeData: FlightDataType[],id: string) {
    // 把所有坐标展平成 [lon,lat,height, lon,lat,height, ...] 格式
    const positions = routeData.flatMap(p => [p.longitude, p.latitude, p.height])

    const fullTrackEntity = viewer.value!.entities.add({
      id: id,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights(positions),
        width: 3,
        material: new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.WHITE.withAlpha(1),  // 虚线，区别于已飞轨迹
          dashLength: 35
        }),
        clampToGround: false,
        show: true,
      }
    })
  }
    return {
        startTime,
        flightData,
        getFlightData,
        buildPositionProperty,
        addAirplaneModel,
        buildFullRouteTrack
    }
}