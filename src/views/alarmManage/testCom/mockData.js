// 左侧树形数据
// 层级结构：管廊 -> 管廊段 -> 防火区 -> 构筑物
export const treeData = [
  {
    id: 1,
    name: '管廊A',
    children: [
      {
        id: 11,
        name: '管廊段A-01',
        children: [
          {
            id: 111,
            name: '防火区A-01-01',
            children: [
              { id: 1111, name: '构筑物A-01-01-01' },
              { id: 1112, name: '构筑物A-01-01-02' },
              { id: 1113, name: '构筑物A-01-01-03' }
            ]
          },
          {
            id: 112,
            name: '防火区A-01-02',
            children: [
              { id: 1121, name: '构筑物A-01-02-01' },
            ]
          },
          {
            id: 113,
            name: '防火区A-01-03',
            children: [
              { id: 1131, name: '构筑物A-01-03-01' },
            ]
          }
        ]
      },
    
    ]
  },

]

// 表格数据
// position 字段绑定到树节点的ID
export const tableData = [
  {
    id: 1,
    name: '干粉灭火器-001',
    status: 1,
    position: 1111, // 构筑物A-01-01-01
    createTime: '2024-01-15 10:30:00',
    updateTime: '2024-01-20 14:20:00',
    remark: '位于管廊A-01段，防火区A-01-01，压力正常，有效期至2025-06-30'
  },
  {
    id: 2,
    name: '烟雾报警器-002',
    status: 1,
    position: 1112, // 构筑物A-01-01-02
    createTime: '2024-01-16 09:15:00',
    updateTime: '2024-01-21 16:45:00',
    remark: '安装在管廊A-01段，防火区A-01-01，灵敏度正常，电池电量充足'
  },
  {
    id: 3,
    name: '消防栓-003',
    status: 0,
    position: 1121, // 构筑物A-01-02-01
    createTime: '2024-01-17 11:20:00',
    updateTime: '2024-01-22 10:30:00',
    remark: '位于管廊A-01段，防火区A-01-02，待维修，水压异常'
  },
  {
    id: 4,
    name: '监控摄像头-004',
    status: 1,
    position: 1113, // 构筑物A-01-01-03
    createTime: '2024-01-18 13:45:00',
    updateTime: '2024-01-23 09:10:00',
    remark: '管廊A-01段，防火区A-01-01，高清夜视功能正常，24小时监控'
  },
  {
    id: 5,
    name: '温度传感器-005',
    status: 1,
    position: 1131, // 构筑物A-01-03-01
    createTime: '2024-01-19 15:30:00',
    updateTime: '2024-01-24 11:25:00',
    remark: '管廊A-01段，防火区A-01-03，实时监测温度，当前温度25°C'
  },
  {
    id: 6,
    name: '应急照明灯-006',
    status: 1,
    position: 111, // 防火区A-01-01
    createTime: '2024-01-20 08:20:00',
    updateTime: '2024-01-25 15:50:00',
    remark: '管廊A-01段，防火区A-01-01，应急照明设备，断电自动启动'
  }
]

