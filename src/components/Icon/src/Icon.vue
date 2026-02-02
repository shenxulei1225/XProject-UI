<script lang="ts" setup>
import { propTypes } from '@/utils/propTypes'
import Iconify from '@purge-icons/generated'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'Icon' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('icon')

const props = defineProps({
  // icon name
  icon: propTypes.string,
  // icon color
  color: propTypes.string,
  // icon size
  size: propTypes.number.def(16),
  // icon svg class
  svgClass: propTypes.string.def('')
})

const elRef = ref<ElRef>(null)

// 业务图标 (PNG)：格式 businessIcon:xxx.png
const businessIconModules = import.meta.glob<{ default: string }>(
  '@/assets/businessIcon/*.png',
  { eager: true, import: 'default' }
)
const businessIconMap = Object.fromEntries(
  Object.entries(businessIconModules).map(([path, mod]) => {
    const name = path.replace(/^.*\/([^/]+)$/, '$1')
    const url = typeof mod === 'string' ? mod : (mod as { default: string })?.default
    return [name, url]
  })
)
const isBusinessIcon = computed(() => props.icon?.startsWith('businessIcon:'))
const businessIconUrl = computed(() => {
  if (!isBusinessIcon.value || !props.icon) return ''
  const name = props.icon.replace('businessIcon:', '')
  return businessIconMap[name] || ''
})

const isLocal = computed(() => props.icon?.startsWith('svg-icon:'))

const symbolId = computed(() => {
  return unref(isLocal) ? `#icon-${props.icon.split('svg-icon:')[1]}` : props.icon
})

const getIconifyStyle = computed(() => {
  const { color, size } = props
  return {
    fontSize: `${size}px`,
    height: '1em',
    color
  }
})

const getSvgClass = computed(() => {
  const { svgClass } = props
  return `iconify ${svgClass}`
})

const updateIcon = async (icon: string) => {
  if (unref(isLocal)) return

  const el = unref(elRef)
  if (!el) return

  await nextTick()

  if (!icon) return

  const svg = Iconify.renderSVG(icon, {})
  if (svg) {
    el.textContent = ''
    el.appendChild(svg)
  } else {
    const span = document.createElement('span')
    span.className = 'iconify'
    span.dataset.icon = icon
    el.textContent = ''
    el.appendChild(span)
  }
}

watch(
  () => props.icon,
  (icon: string) => {
    updateIcon(icon)
  }
)
</script>

<template>
  <ElIcon :class="prefixCls" :color="color" :size="size">
    <img
      v-if="isBusinessIcon && businessIconUrl"
      :src="businessIconUrl"
      :alt="icon"
      :style="{ width: size + 'px', height: size + 'px', objectFit: 'contain' }"
    />
    <svg v-else-if="isLocal" :class="getSvgClass">
      <use :xlink:href="symbolId" />
    </svg>

    <span v-else ref="elRef" :class="$attrs.class" :style="getIconifyStyle">
      <span :class="getSvgClass" :data-icon="symbolId"></span>
    </span>
  </ElIcon>
</template>
