<template>
  <div class="coordinate-input-wrapper">
    <div class="coordinate-input-row">
      <el-input
        :model-value="innerValue.lng"
        :disabled="disabled"
        :size="size"
        :placeholder="lngPlaceholder"
        class="coordinate-input-number"
        @update:model-value="handleUpdateLng"
      />
      <el-input
        :model-value="innerValue.lat"
        :disabled="disabled"
        :size="size"
        :placeholder="latPlaceholder"
        class="coordinate-input-number"
        @update:model-value="handleUpdateLat"
      />
      <span
        class="coord-action-link"
        :class="{ 'is-disabled': disabled || !hasValidCoordinate }"
        @click="!disabled && hasValidCoordinate && openViewDialog()"
      >
        查看
      </span>
      <span
        v-if="props.enableSelect && !disabled"
        class="coord-action-link"
        @click="openSelectDialog()"
      >
        地图选点
      </span>
    </div>

    <!-- 地图查看 / 选点弹窗 -->
    <el-dialog
      v-model="mapDialogVisible"
      :title="dialogTitle"
      width="800px"
      destroy-on-close
      append-to-body
    >
      <div v-if="mapInitError" class="map-error">
        地图初始化失败，请检查网络或稍后重试。
      </div>
      <div
        v-else
        ref="mapContainerRef"
        class="map-container"
      />
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="mapDialogVisible = false">取 消</el-button>
          <el-button
            v-if="dialogMode === 'select'"
            type="primary"
            :disabled="!tempCoordinate"
            @click="confirmSelect"
          >
            确 定
          </el-button>
          <el-button
            v-else
            type="primary"
            @click="mapDialogVisible = false"
          >
            关 闭
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { FieldSize } from './types'
import Map from 'ol/Map.js'
import View from 'ol/View.js'
import TileLayer from 'ol/layer/Tile.js'
import XYZ from 'ol/source/XYZ.js'
import { Feature } from 'ol/index.js'
import Point from 'ol/geom/Point.js'
import VectorLayer from 'ol/layer/Vector.js'
import VectorSource from 'ol/source/Vector.js'
import { Icon, Style } from 'ol/style.js'

interface CoordinateValue {
  lng: number | null
  lat: number | null
}

const props = defineProps<{
  modelValue?: CoordinateValue | null
  disabled?: boolean
  size?: FieldSize
  placeholder?: string
  /** 是否显示“地图选点”按钮 */
  enableSelect?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: CoordinateValue | null): void
}>()

const innerValue = ref<CoordinateValue>({
  lng: null,
  lat: null
})

// 地图相关
const mapDialogVisible = ref(false)
const dialogMode = ref<'view' | 'select'>('view')
const dialogTitle = computed(() =>
  dialogMode.value === 'view' ? '坐标位置查看' : '地图选点'
)
const mapContainerRef = ref<HTMLDivElement | null>(null)
const mapInstance = ref<Map | null>(null)
const markerLayer = ref<VectorLayer<VectorSource> | null>(null)
const tempCoordinate = ref<CoordinateValue | null>(null)
const mapInitError = ref(false)

// TODO: 如需统一管理，可改为从配置文件中读取
const TDT_KEY = 'f182cd321af8c5cada0d247e2a0663f0'

const hasValidCoordinate = computed(() => {
  return (
    innerValue.value.lng !== null &&
    innerValue.value.lat !== null &&
    !Number.isNaN(innerValue.value.lng) &&
    !Number.isNaN(innerValue.value.lat)
  )
})

const lngPlaceholder = computed(() => props.placeholder ? `${props.placeholder} - 经度` : '经度')
const latPlaceholder = computed(() => props.placeholder ? `${props.placeholder} - 纬度` : '纬度')

watch(
  () => props.modelValue,
  (val) => {
    if (!val) {
      innerValue.value = { lng: null, lat: null }
      return
    }
    innerValue.value = {
      lng: val.lng ?? null,
      lat: val.lat ?? null
    }
  },
  { immediate: true, deep: true }
)

const emitChange = () => {
  const { lng, lat } = innerValue.value
  if (
    lng === null ||
    lat === null ||
    Number.isNaN(lng) ||
    Number.isNaN(lat)
  ) {
    emit('update:modelValue', null)
    return
  }
  emit('update:modelValue', { lng, lat })
}

const handleUpdateLng = (value: number | null) => {
  innerValue.value.lng = value
  emitChange()
}

const handleUpdateLat = (value: number | null) => {
  innerValue.value.lat = value
  emitChange()
}

const createMarkerLayer = () => {
  const source = new VectorSource()
  const layer = new VectorLayer({
    source,
    style: new Style({
      image: new Icon({
        src: 'https://webmap0.bdimg.com/image/api/marker_red.png',
        anchor: [0.5, 1],
        scale: 0.8
      })
    })
  })
  markerLayer.value = layer
  return layer
}

const setMarker = (lng: number, lat: number) => {
  if (!markerLayer.value) return
  const source = markerLayer.value.getSource()
  if (!source) return
  source.clear()
  const feature = new Feature({
    geometry: new Point([lng, lat])
  })
  source.addFeature(feature)
}

const initMap = async () => {
  if (mapInstance.value || mapInitError.value) return
  if (!mapContainerRef.value) return

  try {
    const imgLayer = new TileLayer({
      source: new XYZ({
        url: `http://t0.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`
      } as any)
    })

    const ciaLayer = new TileLayer({
      source: new XYZ({
        url: `http://t0.tianditu.gov.cn/cia_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=cia&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TDT_KEY}`
      } as any)
    })

    const view = new View({
      projection: 'EPSG:4326',
      center: [104.05, 30.65],
      zoom: 15,
      minZoom: 5,
      maxZoom: 18
    })

    const marker = createMarkerLayer()

    const map = new Map({
      target: mapContainerRef.value,
      layers: [imgLayer, ciaLayer, marker],
      view
    })

    // 选点模式下，点击地图更新临时坐标
    map.on('click', (evt) => {
      if (dialogMode.value !== 'select') return
      const [lng, lat] = (evt.coordinate && Array.isArray(evt.coordinate))
        ? (evt.coordinate as [number, number])
        : [0, 0]

      tempCoordinate.value = { lng, lat }
      setMarker(lng, lat)
    })

    mapInstance.value = map

    // 如果已有坐标，居中展示
    if (hasValidCoordinate.value) {
      const { lng, lat } = innerValue.value
      if (lng !== null && lat !== null) {
        view.setCenter([lng, lat])
        view.setZoom(14)
        setMarker(lng, lat)
      }
    }
  } catch (e) {
    console.error('初始化地图失败', e)
    mapInitError.value = true
  }
}

const openViewDialog = () => {
  dialogMode.value = 'view'
  tempCoordinate.value = innerValue.value && hasValidCoordinate.value
    ? { ...innerValue.value }
    : null
  mapDialogVisible.value = true
  nextTick(() => {
    initMap()
  })
}

const openSelectDialog = () => {
  dialogMode.value = 'select'
  tempCoordinate.value = innerValue.value && hasValidCoordinate.value
    ? { ...innerValue.value }
    : null
  mapDialogVisible.value = true
  nextTick(() => {
    initMap()
  })
}

const confirmSelect = () => {
  if (!tempCoordinate.value) {
    mapDialogVisible.value = false
    return
  }
  innerValue.value = { ...tempCoordinate.value }
  emitChange()
  mapDialogVisible.value = false
}

// 弹窗关闭时销毁地图，下次重新初始化，避免 target 丢失导致白屏
watch(
  () => mapDialogVisible.value,
  (visible) => {
    if (!visible && mapInstance.value) {
      mapInstance.value.setTarget(undefined as any)
      mapInstance.value = null
      markerLayer.value = null
    }
  }
)

onBeforeUnmount(() => {
  if (mapInstance.value) {
    mapInstance.value.setTarget(undefined as any)
    mapInstance.value = null
  }
})
</script>

<style scoped lang="scss">
.coordinate-input-wrapper {
  width: 100%;
}

.coordinate-input-row {
  display: flex;
  align-items: center;
  gap: 2px;
}

.coordinate-input-number {
  flex: 1;
}

.coord-action-link {
  margin-left: 4px;
  padding: 4px 10px;
  font-size: 13px;
  line-height: 1;
  color: #fff;
  background-color: var(--el-color-primary);
  border-radius: 4px;
  border: 1px solid var(--el-color-primary);
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.coord-action-link:hover {
  background-color: var(--el-color-primary-light-3);
  border-color: var(--el-color-primary-light-3);
}

.coord-action-link.is-disabled {
  color: var(--el-text-color-placeholder);
  background-color: #f5f7fa;
  border-color: #e4e7ed;
  cursor: not-allowed;
}

.map-container {
  width: 100%;
  height: 500px;
}

.map-error {
  color: #f56c6c;
  padding: 16px;
}
</style>

