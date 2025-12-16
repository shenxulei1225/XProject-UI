
// emergencyResponseMockData.js
export const tableData = [
  {
    title: "突发事件初始报告表",
    submitText: "提交",
    cancelText: "取消",
    width: "600px",
    fields: [
      {
        id: "field_1001",
        label: "事件类型",
        fieldName: "eventType",
        type: "select",
        span: 10,
        required: true,
        placeholder: "请选择事件类型",
        options: [
          { label: "自然灾害", value: "naturalDisaster" },
          { label: "事故灾难", value: "accident" },
          { label: "公共卫生事件", value: "publicHealth" },
          { label: "社会安全事件", value: "socialSecurity" }
        ],
        defaultValue: ""
      },
      {
        id: "field_1002",
        label: "事件等级",
        fieldName: "eventLevel",
        type: "radio",
        span: 14,
        required: true,
        options: [
          { label: "一般", value: "general" },
          { label: "较大", value: "significant" },
          { label: "重大", value: "major" },
          { label: "特别重大", value: "extreme" }
        ],
        defaultValue: "general"
      },
      {
        id: "field_1003",
        label: "事发地点",
        fieldName: "location",
        type: "input",
        span: 24,
        required: true,
        placeholder: "请输入详细的事发地点",
        defaultValue: ""
      },
      {
        id: "field_1004",
        label: "事发时间",
        fieldName: "occurrenceTime",
        type: "datepicker",
        span: 12,
        required: true,
        placeholder: "请选择事发时间",
        defaultValue: ""
      }
    ]
  },
  {
    title: "应急资源调配表",
    submitText: "提交",
    cancelText: "取消",
    width: "600px",
    fields: [
      {
        id: "field_2001",
        label: "所需物资类型",
        fieldName: "resourceType",
        type: "select",
        span: 12,
        required: true,
        options: [
          { label: "医疗物资", value: "medical" },
          { label: "食品饮水", value: "foodWater" },
          { label: "救援设备", value: "rescueEquipment" },
          { label: "临时住所", value: "temporaryHousing" },
          { label: "交通车辆", value: "transportation" }
        ],
        defaultValue: "medical"
      },
      {
        id: "field_2002",
        label: "紧急程度",
        fieldName: "urgency",
        type: "radio",
        span: 12,
        required: true,
        options: [
          { label: "一般急需", value: "normal" },
          { label: "紧急", value: "urgent" },
          { label: "特急", value: "extreme" }
        ],
        defaultValue: "normal"
      },
      {
        id: "field_2003",
        label: "具体需求",
        fieldName: "specificNeeds",
        type: "textarea",
        span: 24,
        required: true,
        placeholder: "请详细说明具体的资源需求",
        defaultValue: ""
      },
      {
        id: "field_2004",
        label: "支援部门",
        fieldName: "supportDepartments",
        type: "checkbox",
        span: 24,
        required: false,
        options: [
          { label: "卫生部门", value: "health" },
          { label: "民政部门", value: "civilAffairs" },
          { label: "交通部门", value: "transport" },
          { label: "公安部门", value: "publicSecurity" },
          { label: "消防部门", value: "fire" }
        ],
        defaultValue: []
      }
    ]
  },
  {
    title: "现场处置情况报告",
    submitText: "提交",
    cancelText: "取消",
    width: "600px",
    fields: [
      {
        id: "field_3001",
        label: "现场指挥员",
        fieldName: "commander",
        type: "input",
        span: 12,
        required: true,
        placeholder: "请输入现场指挥员姓名",
        defaultValue: ""
      },
      {
        id: "field_3002",
        label: "处置进展",
        fieldName: "progress",
        type: "select",
        span: 12,
        required: true,
        options: [
          { label: "初期响应", value: "initial" },
          { label: "全面展开", value: "fullScale" },
          { label: "基本控制", value: "underControl" },
          { label: "处置完成", value: "completed" }
        ],
        defaultValue: "initial"
      },
      {
        id: "field_3003",
        label: "现场状况描述",
        fieldName: "situationDescription",
        type: "textarea",
        span: 24,
        required: true,
        placeholder: "请详细描述现场状况及发展趋势",
        defaultValue: ""
      },
      {
        id: "field_3004",
        label: "存在风险",
        fieldName: "risks",
        type: "checkbox",
        span: 24,
        required: false,
        options: [
          { label: "次生灾害风险", value: "secondaryDisaster" },
          { label: "人员伤亡扩大", value: "casualtyExpansion" },
          { label: "环境影响", value: "environmentalImpact" },
          { label: "舆情风险", value: "publicOpinion" }
        ],
        defaultValue: []
      }
    ]
  },
  {
    title: "应急人员派遣表",
    submitText: "提交",
    cancelText: "取消",
    width: "600px",
    fields: [
      {
        id: "field_4001",
        label: "派遣队伍类型",
        fieldName: "teamType",
        type: "select",
        span: 12,
        required: true,
        options: [
          { label: "医疗救护队", value: "medicalTeam" },
          { label: "消防救援队", value: "fireRescueTeam" },
          { label: "工程抢险队", value: "engineeringTeam" },
          { label: "治安维护队", value: "securityTeam" },
          { label: "专家咨询组", value: "expertGroup" }
        ],
        defaultValue: "medicalTeam"
      },
      {
        id: "field_4002",
        label: "派遣人数",
        fieldName: "personnelCount",
        type: "input",
        span: 12,
        required: true,
        placeholder: "请输入派遣人数",
        defaultValue: ""
      },
      {
        id: "field_4003",
        label: "带队负责人",
        fieldName: "leader",
        type: "input",
        span: 12,
        required: true,
        placeholder: "请输入带队负责人姓名",
        defaultValue: ""
      },
      {
        id: "field_4004",
        label: "联系方式",
        fieldName: "contact",
        type: "input",
        span: 12,
        required: true,
        placeholder: "请输入负责人联系电话",
        defaultValue: ""
      }
    ]
  },
  {
    title: "应急响应结束评估表",
    submitText: "提交",
    cancelText: "取消",
    width: "600px",
    fields: [
      {
        id: "field_5001",
        label: "事件最终等级",
        fieldName: "finalLevel",
        type: "radio",
        span: 24,
        required: true,
        options: [
          { label: "一般", value: "general" },
          { label: "较大", value: "significant" },
          { label: "重大", value: "major" },
          { label: "特别重大", value: "extreme" }
        ],
        defaultValue: "general"
      },
      {
        id: "field_5002",
        label: "人员伤亡情况",
        fieldName: "casualties",
        type: "textarea",
        span: 24,
        required: true,
        placeholder: "请说明人员伤亡及救治情况",
        defaultValue: ""
      },
      {
        id: "field_5003",
        label: "财产损失评估",
        fieldName: "propertyLoss",
        type: "textarea",
        span: 24,
        required: false,
        placeholder: "请说明财产损失情况",
        defaultValue: ""
      },
      {
        id: "field_5004",
        label: "经验总结",
        fieldName: "summary",
        type: "textarea",
        span: 24,
        required: true,
        placeholder: "请总结本次应急响应的经验教训",
        defaultValue: ""
      }
    ]
  }
];

export default {
  tableData
};