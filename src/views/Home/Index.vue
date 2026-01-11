<template>
  <div>
    <!-- 统计卡片区域 -->
    <el-row :gutter="20" class="mb-20px">
      <el-col :lg="6" :md="12" :sm="12" :xl="6" :xs="24">
        <el-card shadow="hover" class="stat-card">
          <div class="flex justify-between items-center">
            <div>
              <div class="stat-icon alarm-icon">
                <Icon :size="40" icon="ep:warning" />
              </div>
            </div>
            <div class="flex flex-col justify-between text-right">
              <div class="text-16px text-gray-500 mb-10px">告警待处理</div>
              <CountTo
                :duration="2600"
                :end-val="statistics.alarm"
                :start-val="0"
                class="text-24px font-700"
              />
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :lg="6" :md="12" :sm="12" :xl="6" :xs="24">
        <el-card shadow="hover" class="stat-card">
          <div class="flex justify-between items-center">
            <div>
              <div class="stat-icon device-icon">
                <Icon :size="40" icon="ep:cpu" />
              </div>
            </div>
            <div class="flex flex-col justify-between text-right">
              <div class="text-16px text-gray-500 mb-10px">设备总数</div>
              <CountTo
                :duration="2600"
                :end-val="statistics.device"
                :start-val="0"
                class="text-24px font-700"
              />
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :lg="6" :md="12" :sm="12" :xl="6" :xs="24">
        <el-card shadow="hover" class="stat-card">
          <div class="flex justify-between items-center">
            <div>
              <div class="stat-icon task-icon">
                <Icon :size="40" icon="ep:document" />
              </div>
            </div>
            <div class="flex flex-col justify-between text-right">
              <div class="text-16px text-gray-500 mb-10px">任务总数</div>
              <CountTo
                :duration="2600"
                :end-val="statistics.task"
                :start-val="0"
                class="text-24px font-700"
              />
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :lg="6" :md="12" :sm="12" :xl="6" :xs="24">
        <el-card shadow="hover" class="stat-card">
          <div class="flex justify-between items-center">
            <div>
              <div class="stat-icon site-icon">
                <Icon :size="40" icon="ep:location" />
              </div>
            </div>
            <div class="flex flex-col justify-between text-right">
              <div class="text-16px text-gray-500 mb-10px">站点总数</div>
              <CountTo
                :duration="2600"
                :end-val="statistics.site"
                :start-val="0"
                class="text-24px font-700"
              />
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20">
      <!-- 告警类型分布 -->
      <el-col :lg="12" :md="24" :sm="24" :xl="12" :xs="24" class="mb-20px">
        <el-card shadow="hover">
          <template #header>
            <div class="flex justify-between items-center">
              <span class="text-16px font-600">告警类型分布</span>
            </div>
          </template>
          <Echart :height="300" :options="alarmTypeOptions" />
        </el-card>
      </el-col>

      <!-- 设备状态统计 -->
      <el-col :lg="12" :md="24" :sm="24" :xl="12" :xs="24" class="mb-20px">
        <el-card shadow="hover">
          <template #header>
            <div class="flex justify-between items-center">
              <span class="text-16px font-600">设备状态统计</span>
            </div>
          </template>
          <Echart :height="300" :options="deviceStatusOptions" />
        </el-card>
      </el-col>

      <!-- 任务完成趋势 -->
      <el-col :span="24" class="mb-20px">
        <el-card shadow="hover">
          <template #header>
            <div class="flex justify-between items-center">
              <span class="text-16px font-600">任务完成趋势</span>
            </div>
          </template>
          <Echart :height="350" :options="taskTrendOptions" />
        </el-card>
      </el-col>

      <!-- 站点分布 -->
      <el-col :span="24" class="mb-20px">
        <el-card shadow="hover">
          <template #header>
            <div class="flex justify-between items-center">
              <span class="text-16px font-600">站点分布统计</span>
            </div>
          </template>
          <Echart :height="350" :options="siteDistributionOptions" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script lang="ts" setup>
import { reactive } from 'vue'
import { EChartsOption } from 'echarts'
import { CountTo } from '@/components/CountTo'
import { Echart } from '@/components/Echart'

defineOptions({ name: 'HomeIndex' })

// 统计数据
const statistics = reactive({
  alarm: 12,
  device: 156,
  task: 48,
  site: 23
})

// 告警类型分布（饼图）
const alarmTypeOptions = reactive<EChartsOption>({
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b}: {c} ({d}%)'
  },
  legend: {
    orient: 'vertical',
    left: 'left',
    data: ['温度异常', '压力异常', '设备故障', '通信异常', '其他']
  },
  series: [
    {
      name: '告警类型',
      type: 'pie',
      radius: '55%',
      center: ['50%', '60%'],
      data: [
        { value: 3, name: '温度异常' },
        { value: 2, name: '压力异常' },
        { value: 4, name: '设备故障' },
        { value: 2, name: '通信异常' },
        { value: 1, name: '其他' }
      ],
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
})

// 设备状态统计（柱状图）
const deviceStatusOptions = reactive<EChartsOption>({
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    data: ['运行中', '待机', '故障', '维护中', '离线'],
    axisTick: {
      alignWithLabel: true
    }
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      name: '设备数量',
      type: 'bar',
      data: [98, 35, 12, 8, 3],
      itemStyle: {
        color: '#409EFF'
      }
    }
  ]
})

// 任务完成趋势（折线图）
const taskTrendOptions = reactive<EChartsOption>({
  tooltip: {
    trigger: 'axis'
  },
  legend: {
    data: ['已完成', '进行中', '待处理']
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      name: '已完成',
      type: 'line',
      smooth: true,
      data: [5, 8, 6, 10, 7, 4, 3]
    },
    {
      name: '进行中',
      type: 'line',
      smooth: true,
      data: [3, 5, 4, 6, 5, 2, 2]
    },
    {
      name: '待处理',
      type: 'line',
      smooth: true,
      data: [2, 3, 2, 4, 3, 1, 1]
    }
  ]
})

// 站点分布统计（柱状图）
const siteDistributionOptions = reactive<EChartsOption>({
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    data: ['站点A', '站点B', '站点C', '站点D', '站点E', '站点F', '站点G', '站点H'],
    axisLabel: {
      rotate: 45
    }
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      name: '设备数量',
      type: 'bar',
      data: [25, 18, 22, 15, 20, 12, 16, 28],
      itemStyle: {
        color: '#67C23A'
      }
    }
  ]
})
</script>

<style lang="scss" scoped>
.stat-card {
  .stat-icon {
    width: 60px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .alarm-icon {
    color: #f56c6c;
    background-color: rgba(245, 108, 108, 0.1);
  }

  .device-icon {
    color: #409eff;
    background-color: rgba(64, 158, 255, 0.1);
  }

  .task-icon {
    color: #e6a23c;
    background-color: rgba(230, 162, 60, 0.1);
  }

  .site-icon {
    color: #67c23a;
    background-color: rgba(103, 194, 58, 0.1);
  }

  &:hover {
    .stat-icon {
      transform: scale(1.1);
    }

    .alarm-icon {
      background-color: #f56c6c;
      color: #fff;
    }

    .device-icon {
      background-color: #409eff;
      color: #fff;
    }

    .task-icon {
      background-color: #e6a23c;
      color: #fff;
    }

    .site-icon {
      background-color: #67c23a;
      color: #fff;
    }
  }
}
</style>

