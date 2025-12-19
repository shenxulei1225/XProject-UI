<template>

<div style="height:calc(100vh - 130px);">
  <ProTable :data="tableData" :columns="columns" :loading="loading" :pagination="true">
    <template #left-panel>
      <el-input
    v-model="filterText"
    class="w-60 mb-2"
    placeholder="关键字"
  />
      <el-tree
      ref="treeRef"
    style="max-width: 600px"
    :data="treeData"
    :props="defaultProps"
    @node-click="handleNodeClick"
    :filter-node-method="filterNode"
  />
    </template>
    <template #alarmLevel="{row}">
      <el-tag :type="alarmLevelType[row.alarmLevel]">{{ row.alarmLevel }}</el-tag>
    </template>
  </ProTable>
</div>
</template>

<script setup>
import { ref } from 'vue'
import ProTable from '@/components/ProTable/index.vue'

const loading = ref(false)

const treeData = [
  {
    label: '级别 1',
    children: [
      {
        label: '级别 1-1',
        children: [
          {
            label: '级别 1-1-1',
          },
        ],
      },
    ],
  },
  {
    label: '级别 2',
    children: [
      {
        label: '级别 2-1',
        children: [
          {
            label: '级别 2-1-1',
          },
        ],
      },
      {
        label: '级别 2-2',
        children: [
          {
            label: '级别 2-2-1',
          },
        ],
      },
    ],
  },
  {
    label: '级别 3',
    children: [
      {
        label: '级别 3-1',
        children: [
          {
            label: '级别 3-1-1',
          },
        ],
      },
      {
        label: '级别 3-2',
        children: [
          {
            label: '级别 3-2-1',
          },
        ],
      },
    ],
  },
]

const defaultProps = {
  children: 'children',
  label: 'label',
}

const tableData = ref([

  {
    alarmEvent: '仓库温度异常',
    alarmType: '温度',
    alarmLevel: '高',
    alarmStatus: '未处理',
    alarmTime: '2024-05-01 09:20:00',
    alarmPerson: '张三',
    alarmSource: '仓库温感'
  },
  {
    alarmEvent: '配电柜烟雾告警',
    alarmType: '烟雾',
    alarmLevel: '中',
    alarmStatus: '处理中',
    alarmTime: '2024-05-01 10:05:00',
    alarmPerson: '李四',
    alarmSource: '机房烟感'
  },
  {
    alarmEvent: '泵房压力过低',
    alarmType: '压力',
    alarmLevel: '中',
    alarmStatus: '已处理',
    alarmTime: '2024-05-01 10:45:00',
    alarmPerson: '王五',
    alarmSource: '泵房监控'
  },
  {
    alarmEvent: '门禁异常开启',
    alarmType: '门禁',
    alarmLevel: '低',
    alarmStatus: '未处理',
    alarmTime: '2024-05-01 11:10:00',
    alarmPerson: '赵六',
    alarmSource: '门禁系统'
  },
  {
    alarmEvent: '仓库温度异常',
    alarmType: '温度',
    alarmLevel: '高',
    alarmStatus: '未处理',
    alarmTime: '2024-05-01 09:20:00',
    alarmPerson: '张三',
    alarmSource: '仓库温感'
  },
  {
    alarmEvent: '配电柜烟雾告警',
    alarmType: '烟雾',
    alarmLevel: '中',
    alarmStatus: '处理中',
    alarmTime: '2024-05-01 10:05:00',
    alarmPerson: '李四',
    alarmSource: '机房烟感'
  },
  {
    alarmEvent: '泵房压力过低',
    alarmType: '压力',
    alarmLevel: '中',
    alarmStatus: '已处理',
    alarmTime: '2024-05-01 10:45:00',
    alarmPerson: '王五',
    alarmSource: '泵房监控'
  },
  {
    alarmEvent: '门禁异常开启',
    alarmType: '门禁',
    alarmLevel: '低',
    alarmStatus: '未处理',
    alarmTime: '2024-05-01 11:10:00',
    alarmPerson: '赵六',
    alarmSource: '门禁系统'
  },
  {
    alarmEvent: '仓库温度异常',
    alarmType: '温度',
    alarmLevel: '高',
    alarmStatus: '未处理',
    alarmTime: '2024-05-01 09:20:00',
    alarmPerson: '张三',
    alarmSource: '仓库温感'
  },
  {
    alarmEvent: '配电柜烟雾告警',
    alarmType: '烟雾',
    alarmLevel: '中',
    alarmStatus: '处理中',
    alarmTime: '2024-05-01 10:05:00',
    alarmPerson: '李四',
    alarmSource: '机房烟感'
  },
  {
    alarmEvent: '泵房压力过低',
    alarmType: '压力',
    alarmLevel: '中',
    alarmStatus: '已处理',
    alarmTime: '2024-05-01 10:45:00',
    alarmPerson: '王五',
    alarmSource: '泵房监控'
  },
  {
    alarmEvent: '门禁异常开启',
    alarmType: '门禁',
    alarmLevel: '低',
    alarmStatus: '未处理',
    alarmTime: '2024-05-01 11:10:00',
    alarmPerson: '赵六',
    alarmSource: '门禁系统'
  },
])

const columns = ref([

  {
    label: '告警事件',
    prop: 'alarmEvent'
  },
  {
    label: '告警类型',
    prop: 'alarmType',
    search: true,
    searchType: 'select',
    options: [
      { label: '温度', value: '温度' },
      { label: '烟雾', value: '烟雾' },
      { label: '压力', value: '压力' },
      { label: '门禁', value: '门禁' }
    ]
  },
  {
    label: '告警级别',
    prop: 'alarmLevel'
  },
  {
    label: '告警状态',
    prop: 'alarmStatus'
  },
  {
    label: '告警时间',
    prop: 'alarmTime'
  },
  {
    label: '告警人',
    prop: 'alarmPerson'
  },
  {
    label: '告警来源',
    prop: 'alarmSource'
  }
])

const alarmLevelType = ref({
  '高': 'danger',
  '中': 'warning',
  '低': 'success'
})
</script>