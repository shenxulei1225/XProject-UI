// src/mock/deptData.ts

// 定义数据类型
// export interface DeptNode {
//   id: number
//   name: string
//   parentId: number
//   type?: string
//   sort?: number
//   status?: number
//   [key: string]: any
// }

// export interface DeptNum {
//   id: number
//   name: string
//   num:number
// }

// 类型定义
export interface TunnelNode {
  id: number
  name: string
  parentId: number
  type:
    | 'road'
    | 'tunnel_section'
    | 'fire_prevention_zone'
    | 'compartment'
    | 'structure'
    | 'auxiliary_structure'
  sort?: number
  status?: number

  // 道路属性
  // ... 可添加道路特有属性

  // 管廊段属性
  tunnelType?: string // 管廊类型：干支、支、电力专用等
  pipelines?: string // 入廊管线

  // 防火区属性
  code?: string // 编号 TY01等
  startMark?: string // 起点标号
  endMark?: string // 终点标号
  length?: string // 路长

  // 舱室属性
  sectionCode?: string // 管廊段标号
  tunnelSize?: string // 管廊尺寸
  innerHeight?: string // 舱内高
  powerWidth?: string // 电力专用舱宽度
  pipelineWidth?: string // 综合管道舱宽度
  wallThickness?: string // 墙体厚度
  buriedDepth?: string // 埋地深度

  // 构筑物属性
  // ... 可添加构筑物特有属性

  // 附属构筑物属性
  quantity?: number // 数量
  correspondingStructure?: string // 对应分区构筑物的名称
}

export type { TunnelNode as DeptNode } // 保持兼容性

export const numList: DeptNum[] = []

// 导出假数据
// 导出假数据 - 管廊管理系统
export const mockDeptData = [
  // 第一层：道路 (parentId = 0, type: 'road')
  { id: 100, name: '神墩三路', parentId: 0, type: 'road', sort: 1, status: 1 },
  { id: 200, name: '托月路', parentId: 0, type: 'road', sort: 2, status: 1 },
  { id: 300, name: '神墩五路', parentId: 0, type: 'road', sort: 3, status: 1 },
  { id: 400, name: '清湾路', parentId: 0, type: 'road', sort: 4, status: 1 },
  { id: 500, name: '高新大道', parentId: 0, type: 'road', sort: 5, status: 1 },
  { id: 600, name: '神墩一路', parentId: 0, type: 'road', sort: 6, status: 1 },
  { id: 700, name: '光谷五路', parentId: 0, type: 'road', sort: 7, status: 1 },
  { id: 800, name: '高科园路', parentId: 0, type: 'road', sort: 8, status: 1 },
  { id: 900, name: '光谷六路南', parentId: 0, type: 'road', sort: 9, status: 1 },
  { id: 1000, name: '光谷六路北', parentId: 0, type: 'road', sort: 10, status: 1 },
  { id: 1100, name: '虎山东街', parentId: 0, type: 'road', sort: 11, status: 1 },

  // 第二层：管廊段 (parentId = 道路ID, type: 'tunnel_section')
  // 神墩三路的管廊段
  {
    id: 101,
    name: '光谷四路西-光谷四路东管廊段',
    parentId: 100,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 1
  },
  {
    id: 102,
    name: '光谷四路东-光谷七路管廊段',
    parentId: 100,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '220KV及以上线缆、110KV及以上线缆、20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 2
  },
  {
    id: 103,
    name: '神墩三路-盐控中心管廊段',
    parentId: 100,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '20KV线缆、通信线缆',
    sort: 3
  },

  // 托月路的管廊段
  {
    id: 201,
    name: '九峰变电站-光谷五路管廊段',
    parentId: 200,
    type: 'tunnel_section',
    tunnelType: '电力专用',
    pipelines: '110KV及以上线缆',
    sort: 1
  },

  // 神墩五路的管廊段
  {
    id: 301,
    name: '芷泉路-光谷六路管廊段',
    parentId: 300,
    type: 'tunnel_section',
    tunnelType: '支',
    pipelines: '20KV线缆、通信线缆、水、热/冷',
    sort: 1
  },

  // 清湾路的管廊段
  {
    id: 401,
    name: '高新二路-高新三路管廊段',
    parentId: 400,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '20KV线缆、通信线缆、给水、供热/冷',
    sort: 1
  },

  // 高新大道的管廊段
  {
    id: 501,
    name: '光谷三路-光谷四路管廊段',
    parentId: 500,
    type: 'tunnel_section',
    tunnelType: '支/电力专用',
    pipelines: '220KV及以上线缆、110KV及以上线缆',
    sort: 1
  },
  {
    id: 502,
    name: '光谷四路-绿源谷五路管廊段',
    parentId: 500,
    type: 'tunnel_section',
    tunnelType: '支/电力专用',
    pipelines: '220KV及以上线缆、110KV及以上线缆、20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 2
  },
  {
    id: 503,
    name: '光谷五路-星辰路管廊段',
    parentId: 500,
    type: 'tunnel_section',
    tunnelType: '支/电力专用',
    pipelines: '20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 3
  },

  // 神墩一路的管廊段
  {
    id: 601,
    name: '望月路-光谷六路管廊段',
    parentId: 600,
    type: 'tunnel_section',
    tunnelType: '支',
    pipelines: '20KV线缆、通信线缆、给水、再生水、供热/冷、垃圾气力管',
    sort: 1
  },

  // 光谷五路的管廊段
  {
    id: 701,
    name: '高新大道-三泰街管廊段',
    parentId: 700,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '220KV及以上线缆、110KV及以上线缆、20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 1
  },
  {
    id: 702,
    name: '三泰街-流苏街管廊段',
    parentId: 700,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines:
      '220KV及以上线缆、110KV及以上线缆、20KV线缆、通信线缆、给水、再生水、供热/冷、垃圾气力管',
    sort: 2
  },
  {
    id: 703,
    name: '流苏街-高新五路管廊段',
    parentId: 700,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '220KV及以上线缆、110KV及以上线缆、20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 3
  },

  // 高科园路的管廊段
  {
    id: 801,
    name: '神墩三路-高新三路管廊段',
    parentId: 800,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 1
  },
  {
    id: 802,
    name: '高新三路-虎山东街管廊段',
    parentId: 800,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 2
  },

  // 光谷六路南的管廊段
  {
    id: 901,
    name: '高新三路-高新五路管廊段',
    parentId: 900,
    type: 'tunnel_section',
    tunnelType: '支',
    pipelines: '220KV及以上线缆、110KV及以上线缆、20KV线缆、通信线缆、给水、再生水',
    sort: 1
  },

  // 光谷六路北的管廊段
  {
    id: 1001,
    name: '高新大道-神墩五路管廊段',
    parentId: 1000,
    type: 'tunnel_section',
    tunnelType: '支',
    pipelines: '20KV线缆、通信线缆、给水、再生水、供热/冷',
    sort: 1
  },

  // 虎山东街的管廊段
  {
    id: 1101,
    name: '光谷五路-高科园路管廊段',
    parentId: 1100,
    type: 'tunnel_section',
    tunnelType: '干支',
    pipelines: '20KV线缆、通信线缆、给水、供热/冷',
    sort: 1
  },

  // 第三层：防火区 (parentId = 管廊段ID, type: 'fire_prevention_zone')
  // 托月路管廊段的防火区
  {
    id: 20101,
    name: '1#防火区',
    parentId: 201,
    type: 'fire_prevention_zone',
    code: 'TY01',
    startMark: 'TY0-309',
    endMark: 'TY0-110',
    length: '189.8m',
    sort: 1
  },
  {
    id: 20102,
    name: '2#防火区',
    parentId: 201,
    type: 'fire_prevention_zone',
    code: 'TY02',
    startMark: 'TY0-110',
    endMark: 'TY0+030',
    length: '154m',
    sort: 2
  },
  {
    id: 20103,
    name: '3#防火区',
    parentId: 201,
    type: 'fire_prevention_zone',
    code: 'TY03',
    startMark: 'TY0+030',
    endMark: 'TY0+191',
    length: '160m',
    sort: 3
  },
  {
    id: 20104,
    name: '4#防火区',
    parentId: 201,
    type: 'fire_prevention_zone',
    code: 'TY04',
    startMark: 'TY0+191',
    endMark: 'TY0+341',
    length: '150m',
    sort: 4
  },
  {
    id: 20105,
    name: '5#防火区',
    parentId: 201,
    type: 'fire_prevention_zone',
    code: 'TY05',
    startMark: 'TY0+341',
    endMark: 'TY0+474',
    length: '132.7m',
    sort: 5
  },

  // 第四层：舱室 (parentId = 管廊段ID, type: 'compartment')
  // 托月路管廊段的舱室
  {
    id: 201001,
    name: '托月路舱室',
    parentId: 201,
    type: 'compartment',
    sectionCode: 'TY0-309',
    tunnelSize: '5900×4300',
    innerHeight: '3500mm',
    powerWidth: '2800mm',
    pipelineWidth: '2000mm',
    wallThickness: '400mm',
    buriedDepth: '',
    sort: 1
  },

  // 第五层：构筑物 (parentId = 防火区ID, type: 'structure')
  // 1#防火区的构筑物
  { id: 2010101, name: '机械通风口', parentId: 20101, type: 'structure', code: 'TF', sort: 1 },

  // 第六层：附属构筑物 (parentId = 管廊段ID, type: 'auxiliary_structure')
  // 神墩三路管廊段的附属构筑物
  {
    id: 101001,
    name: '通风口A1型',
    parentId: 101,
    type: 'auxiliary_structure',
    quantity: 12,
    correspondingStructure: '自然进风口C',
    sort: 1
  }
]

// 模拟API响应
export const mockDeptApiResponse = {
  code: 200,
  msg: '成功',
  data: mockDeptData
}
