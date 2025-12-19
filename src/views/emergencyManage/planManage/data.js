export const listData = [
  { id: 1, name: '爆炸应急预案', leader:'王明', type:'自然灾害', status: 1, createTime: '2021-09-01 12:41:00', updateTime: '2025-01-01' },
  { id: 2, name: '防雷应急预案', leader:'刘雨星', type:'违章事故',status: 1, createTime: '2021-09-01 11:15:00', updateTime: '2023-01-01' },
  { id: 3, name: '防盗应急预案', leader:'王明', type:'安全隐患',tatus: 1, createTime: '2021-09-01 07:01:01', updateTime: '2023-01-01' },
  { id: 4, name: '泄露应急预案', leader:'王明', type:'偷窃事故',status: 1, createTime: '2021-09-01 10:32:00', updateTime: '2022-03-01' },
  { id: 5, name: '火灾应急预案', leader:'张超', type:'安全隐患',status: 1, createTime: '2021-09-01 09:33:03', updateTime: '2023-02-01' },
  { id: 6, name: '防恐应急预案', leader:'王明', type:'自然灾害',status: 1, createTime: '2021-09-01 08:01:01', updateTime: '2023-01-01' },
]

export const listData2 = [
  // 信息接报和研判
  {
    label: '事件类型',
    prop: 'eventType',
    type: 'select',
    options: [
      { label: '突发事件', value: '1' },
      { label: '常规事件', value: '2' },
    ]
  },
  {
    label: '响应级别',
    prop: 'responseLevel',
    type: 'select',
    options: [
      { label: '一级响应', value: '1' },
      { label: '二级响应', value: '2' },
    ]
  },
  {
    label: '发现时间',
    prop: 'discoveryTime',
    type: 'dateTime',
  },
  {
    label: '发现人员',
    prop: 'discoveryPerson',
    type: 'select',
    options: [
      { label: '值班人员', value: '1' },
      { label: '群众上报', value: '2' },
    ]
  },
  // 应急调整
  {
    label: '事件类型',
    prop: 'moduleType',
    type: 'select',
    options: [
      { label: '火灾', value: '1' },
      { label: '群众上报', value: '2' },
    ]
  },
  {
    label: '响应级别',
    prop:'responseLevel',
    type: 'select',
    options: [
      { label: '一级', value: '1' },
      { label: '二级', value: '2' },
    ]
  },
  {
    label: '发现时间',
    prop: 'discoveryTime',
    type: 'dateTime',
  },
  {
    label: '发现人员',
    prop: 'discoveryPerson',
    type: 'input',
  },
  // 报告与协调
   {
    label: '是否已向集团公司发送初报？',
    prop:'isSendToGroup',
    type: 'radio',
    options: [
      { label: '已发送', value: '1' },
      { label: '未发送', value: '2' },
    ]
  },
  {
    label: '是否已向政府部门发送初报？',
    prop:'isSendToGroup',
    type: 'radio',
    options: [
      { label: '已发送', value: '1' },
      { label: '未发送', value: '2' },
    ]
  },
  {
    label: '是否已协调应急资源？',
    prop:'isSendToGroup',
    type: 'radio',
    options: [
      { label: '已协调', value: '1' },
      { label: '未协调', value: '2' },
    ]
  },
  {
    label: '是否派出人员赶赴现场？',
    prop:'isSendToGroup',
    type: 'radio',
    options: [
      { label: '已派出', value: '1' },
      { label: '未派出', value: '2' },
    ]
  },
]

export default {
  listData,
  listData2
}
