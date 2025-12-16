<template>
  <div class="offline-device-chart">
    <div class="chart-left">
      <!-- <div class="icon-wrapper">
        <el-icon :size="40" class="device-icon">
          <Connection />
        </el-icon>
      </div> -->
      <div class="statistics-info">
        <div class="total-number">{{ totalCount }}<span class="unit">个</span></div>
        <div class="label-text">离线设备</div>
      </div>
    </div>
    <div class="chart-right">
      <Echart :height="260" :options="chartOptions" :width="'100%'" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue'
import type { EChartsOption } from 'echarts'
import Echart from '@/components/Echart/src/Echart.vue'

defineOptions({ name: 'CircularChart' })

const deviceData = ref([
  { name: '离线设备1', value: 9 },
  { name: '离线设备2', value: 12 },
  { name: '离线设备3', value: 35 },
  { name: '离线设备4', value: 42 }
])

// 计算总数
const totalCount = computed(() => {
  return deviceData.value.reduce((sum, item) => sum + item.value, 0)
})

// 蓝色系列颜色
const colors = ['#455687', '#3D5DA8','#4A70D4',  '#5081FF', ]

// 图表配置（使用 computed 确保响应式更新）
const chartOptions = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: {c} ({d}%)'
  },
  legend: {
    show: false,
    orient: 'vertical',
    left: 'right',
    top: 'center',
    formatter: (name: string) => {
      const item = deviceData.value.find(d => d.name === name)
      return `${name}\n${item?.value || 0}`
    },
    itemGap: 20,
    textStyle: {
      fontSize: 14,
      lineHeight: 20
    }
  },
  series: [
    {
      name: '离线设备',
      type: 'pie',
      radius: ['55%', '65%'], 
      center: ['40%', '50%'],
      avoidLabelOverlap: false,
      padAngle: 3, // 数据项之间的间隔（度数）
      label: {
        show: true,
        position: 'outside',
        distance: 2,
        // 在标签前使用 rich 文本插入一个小圆点，使其位于引导线末端
        formatter: (params: any) => {
          return `{dot|}   ${params.name}${params.value}`
        },
        fontSize: 12,
        lineHeight: 16,
        color: '#E4E3E3',
        rich: {
          dot: {
            width: 5,
            height: 5,
            borderRadius: 5,
            backgroundColor: '#5081FF',
            // 把圆点紧贴到引导线末端
            padding: [0, 0, 0, -10],
          },
          // hr: {
          //   backgroundColor: 'red',
          //   borderRadius: 3,
          //   width: 3,
          //   height: 3,
          //   padding: [3, 3, 0, -12]
          // }
        }
      },
     
      labelLine: {
        show: true,
        length: 15,
        length2: 4,
        lineStyle: {
          // color: 'rgba(255, 255, 255, 0.5)'
           color: '#5081FF'
          
        }
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold'
        }
      },
      data: deviceData.value.map((item, index) => ({
        value: item.value,
        name: item.name,
        itemStyle: {
          color: colors[index % colors.length],
          borderRadius: 0
        },
        symbol: 'circle', // 添加端点圆点
        symbolSize: 6,    // 圆点大小
        lineStyle: {
          width: 2
        }
      }))
    }
  ]
}))
</script>

<style lang="scss" scoped>
.offline-device-chart {
  height: 320px;
  display: flex;
  // align-items: center;
  // justify-content: space-between;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  background-color: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(7px);

  .chart-left {
    position: relative;
    width: 18%;
    height: 100%;

    .icon-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 60px;
      height: 60px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);

      .device-icon {
        color: #fff;
      }
    }

    .statistics-info {
      position: absolute;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      // text-align: center;
      width: 100%;
      
      .total-number {
        font-size: 48px;
        font-weight: bold;
        color: #fff;
        line-height: 1;
        margin-bottom: 8px;

        .unit {
          font-size: 24px;
          font-weight: normal;
          margin-left: 4px;
          color: #A8A7A6;
        }
      }

      .label-text {
        font-size: 24px;
        color: #909399;
        margin-top: 8px;
      }
    }
  }

  .chart-right {
    flex: 1;
    min-width: 0;
    width: 82%;
    // height: 260px;
  }
}

// 深色主题适配
.dark {
  .offline-device-chart {
    background: #1d1e1f;

    .chart-left {
      .statistics-info {
        .total-number {
          color: #e5eaf3;
        }

        .label-text {
          color: #a3a6ad;
        }
      }
    }
  }
}
</style>
