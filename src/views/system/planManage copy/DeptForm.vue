<template>
  <!-- 将 Dialog 替换为 Drawer -->
  <el-drawer 
    v-model="dialogVisible" 
    :title="dialogTitle" 
    direction="rtl"
    size="70%"
    class="custom-drawer"
  >
 
    <div class="form-title">
      <h4>预案信息</h4>
    </div>
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      style="padding-left: 20px;"
    >
    
       <el-row :gutter="10">
        <el-col :span="12">
    <el-form-item label="应急类型" prop="leaderUserId" required >
        <el-select v-model="formData.leaderUserId" clearable placeholder="请选择">
          <el-option label="自然灾害" :value="1"/>
          <el-option label="违章事故" :value="2"/>
          <el-option label="安全隐患" :value="3"/>
          <el-option label="偷窃" :value="4"/>
        </el-select>
      </el-form-item>
        </el-col>
        <el-col :span="12">
      <el-form-item label="方案名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入" />
      </el-form-item>
        </el-col>
      </el-row>

       <el-row :gutter="10">
        <el-col :span="12">
          <el-form-item label="修订人" prop="name" required>
            <el-input v-model="formData.name" placeholder="请输入" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="修订时间" prop="date" required>
            <el-date-picker v-model="formData.date" placeholder="请选择时间" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
     
    <div class="form-title-wrapper">
      <div class="form-title">
        <h4>流程信息</h4>
      </div>
      <el-button 
        :type="isEditMode ? 'warning' : 'primary'" 
        :icon="isEditMode ? Lock : Edit"
        @click="toggleEditMode"
        size="small"
        class="edit-mode-button"
      >
        {{ isEditMode ? '退出编辑模式' : '进入编辑模式' }}
      </el-button>
    </div>

    <div class="table-container" >
    <template v-for="(item,resIndex) in resLevelList" :key="item.name">
        <div class="tableBox" 
        :class="{ 'expanded': activeTree === resIndex, 'collapsed': activeTree !== resIndex }"
       >
          <div class="tableBody" >
            <TreeStep 
            ref="treeStepRef"
            :treeData="{...item, index: resIndex}" 
            :index="resIndex"
            :isActive="activeTree===resIndex"
            :isEditMode="isEditMode"
            @update-tree-data="updateTreeData"
            @change-active="handleChangeActive"
          />  
          </div>
          <div v-if="!item||!item.data||!item.data.length" class="tipBox" @click="addResLevel(item,resIndex)">
            <el-icon class="add-icon"><DocumentAdd /></el-icon>
            <div class="tip-text">点击添加响应流程</div>
          </div>
        </div>
      </template>
    </div>
    

    <!-- 抽屉底部操作按钮 -->
    <template #footer>
      <div style="padding: 5px;">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'
import * as DeptApi from '@/api/system/dept'
import * as UserApi from '@/api/system/user'
import { CommonStatusEnum } from '@/utils/constants'
import { FormRules,ElMessageBox,ElMessage  } from 'element-plus'
import { Plus,CirclePlus,DocumentAdd,Edit,Lock } from '@element-plus/icons-vue'

import TreeStep from './component/TreeStep.vue'

defineOptions({ name: 'SystemDeptForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  title: '',
  parentId: undefined,
  name: undefined,
  sort: undefined,
  leaderUserId: undefined,
  phone: undefined,
  email: undefined,
  date: undefined,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules>({
  parentId: [{ required: true, message: '上级部门不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '部门名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }],
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref() // 表单 Ref
const deptTree = ref() // 树形结构
const userList = ref<UserApi.UserVO[]>([]) // 用户列表

const resLevelList = ref<any>([
  { name: '一级响应', value: 1,data:[
    {
        id: 'node-1',
        title: '召集会议',
        description: '详情信息',
        time:10,
        status: 'pending',
        level: 1,
        // resLevel:1,
        configFields:{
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
  },
        children: [
            {
                id: 'node-1.1',
                title: '确定应急响应等级',
                description: '根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级，纲举而目张。“党的十八大以来，我们把网络生态治理摆在重要位置，不断壮大网上主流价值、主流舆论、主流文化，有效打击遏制网络乱象，网络生态总体向上向好。实践，认识，再实践，再认识。端详中国特色治网之道，有战略判断，也凝练出一套行之有效的方法论：“坚持党的领导、坚持人民至上、坚持守正创新、坚持法治护航、坚持系统观念”。习近平总书记鲜明指出，“要健全网络生态治理长效机制，着力提升治理的前瞻性、精准性、系统性、协同性”。',
                // description: '根据国家PMB-4.11-W54突发事件总体应急预案确',
                time:20,
                status: 'pending',
                level: 2,
                configFields:{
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
                children: []
            },
            {
                id: 'node-1.2',
                title: '准备应急器材',
                description: '器材清单XXXXXXXXXXXXXXXXXXXX',
                time:20,
                status: 'pending',
                level: 2,
                children: [
                    {
                        id: 'node-1.2.1',
                        title: '召回休假人员',
                        description: '详情信息',
                        time:30,
                        status: 'pending',
                        level: 3,
                        children: []
                    }
                ]
            }
        ]
    },
    {
        id: 'node-2',
        title: '现场核实',
        description: '现场核实情况准确性，确定人员伤亡、财务损失情况',
        time:60,
        status: 'pending',
        level: 1,
        children: []
    },
    {
        id: 'node-3',
        title: '上报上级主管部门',
        description: '主管部门负责人XXXX',
        time:60,
        status: 'pending',
        level: 1,
        children: []
    },
] },
  { name: '二级响应', value: 2,data:[
    {
        id: 'node-1',
        title: '召集会议',
        description: '详情信息',
        time:10,
        status: 'pending',
        level: 1,
        // resLevel:1,
        children: [
            {
                id: 'node-1.1',
                title: '确定应急响应等级',
                description: '根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级，纲举而目张。“党的十八大以来，我们把网络生态治理摆在重要位置，不断壮大网上主流价值、主流舆论、主流文化，有效打击遏制网络乱象，网络生态总体向上向好。实践，认识，再实践，再认识。端详中国特色治网之道，有战略判断，也凝练出一套行之有效的方法论：“坚持党的领导、坚持人民至上、坚持守正创新、坚持法治护航、坚持系统观念”。习近平总书记鲜明指出，“要健全网络生态治理长效机制，着力提升治理的前瞻性、精准性、系统性、协同性”。',
                // description: '根据国家PMB-4.11-W54突发事件总体应急预案确',
                
                time:20,
                status: 'pending',
                level: 2,
                children: []
            },
            {
                id: 'node-1.2',
                title: '准备应急器材',
                description: '器材清单XXXXXXXXXXXXXXXXXXXX',
                time:20,
                status: 'pending',
                level: 2,
                children: [
                    {
                        id: 'node-4',
                        title: '召回休假人员',
                        description: '详情信息',
                        time:30,
                        status: 'pending',
                        level: 3,
                        children: []
                    }
                ]
            }
        ]
    },
    {
        id: 'node-2',
        title: '现场核实',
        description: '现场核实情况准确性，确定人员伤亡、财务损失情况',
        time:60,
        status: 'pending',
        level: 1,
        children: []
    },
    {
        id: 'node-3',
        title: '上报上级主管部门',
        description: '主管部门负责人XXXX',
        time:60,
        status: 'pending',
        level: 1,
        children: []
    },
] },
  { name: '三级响应', value: 3,data:[]}
])

const setTestData = () => { 
}
const updateTreeData = (payload: { index: number, data: any[] }) => {
  console.log(payload)
  // 确保响应级别数据存在
  if (resLevelList.value && resLevelList.value[payload.index]) {
    resLevelList.value[payload.index].data = payload.data;
  }
}

const activeTree = ref(0)
const treeStepRef = ref()
const isEditMode = ref(false) // 编辑模式状态

// 切换编辑模式
const toggleEditMode = () => {
  isEditMode.value = !isEditMode.value
}
// 处理活跃
const handleChangeActive = (payload) => {
  console.log('payload:', payload);
  if(activeTree.value == payload.index){
    if(activeTree.value>=2){
      activeTree.value = 0
    }else{
      activeTree.value++
    }
  }else{
    activeTree.value = payload.index
  }
}
const addResLevel = (item: any, index: number) => {
  // 检查前一个级别是否有数据可以复制
  const prevIndex = index - 1
  let hasPrevData = false
  
  if (prevIndex >= 0 && resLevelList.value[prevIndex]?.data?.length > 0) {
    hasPrevData = true
  }
  console.log('==>>>>',treeStepRef.value)
  if (hasPrevData) {
    // 弹出确认框询问用户是否需要复制
    ElMessageBox.confirm(
      '是否需要复制上一级别响应级别流程数据？',
      '提示',
      {
        confirmButtonText: '是',
        cancelButtonText: '不需要，自行添加',
        type: 'info',
      }
    ).then(() => {
      // 选择复制
      const prevData = resLevelList.value[prevIndex].data
      // 拷贝数据
      const copiedData = JSON.parse(JSON.stringify(prevData))
      resLevelList.value[index].data = copiedData
    
    }).catch(() => {
      console.log(treeStepRef.value[index],index)
      //选择新增
      resLevelList.value[index].data = []
      treeStepRef.value[index].addRootStep()
    })
  } else {
    resLevelList.value[index].data = []
     treeStepRef.value[index].addRootStep()
  }
}
/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await DeptApi.getDept(id)
    } 
    catch(error) { 
      formLoading.value = false
    }
    finally {
      formLoading.value = false
    }
  }else{
    setTestData()
  }
  // 获得用户列表
  userList.value = await UserApi.getSimpleUserList()
  // 获得部门树
  await getTree()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as unknown as DeptApi.DeptVO
    if (formType.value === 'create') {
      await DeptApi.createDept(data)
      message.success(t('common.createSuccess'))
    } else {
      await DeptApi.updateDept(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    title: '',
    parentId: undefined,
    name: undefined,
    sort: undefined,
    leaderUserId: undefined,
    phone: undefined,
    email: undefined,
    date: undefined, 
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

/** 获得部门树 */
const getTree = async () => {
  deptTree.value = []
  const data = await DeptApi.getSimpleDeptList()
  let dept: Tree = { id: 0, name: '顶级部门', children: [] }
  dept.children = handleTree(data)
  deptTree.value.push(dept)
}

// const editItem = (item: any) => { 
//   // 关闭所有编辑状态
//   processList.value.forEach(processItem => {
//     processItem.isEdit = false
//   })
//   // 开启当前项的编辑状态
//   item.isEdit = true
  
// }
// const finishEdit = (item: any) => {
//   item.isEdit = false
// }
</script>
<style lang="scss">
.table-container{
  display: flex;
  .tableBox{
     height: 100%;
    border-right: 1px solid #ebeef5;
    transition: all 0.3s ease;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    
    &.expanded {
      flex: 0 0 60%;
      .tableBody {
        flex: 1;
      }
    }
    
    &.collapsed {
      flex: 0 0 20%;
      .tableBody {
        flex: 1;
      }
    }
    .tableBody{
      // width: 100%;
       overflow-y: auto;
      flex: 1;
    //  height: 400px;
     border-right: 1px solid #ebeef5;
    }
    .tipBox{
      width: 100%;
      height: 100%;
      max-height: 400px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      cursor: pointer;
      transition: all .3s;
     
      &:hover {
        border-radius: 5px;
        box-shadow: 0 2px 12px 0 rgba(0,0,0,.1);
        transform: translateY(-2px);
        
      }

      .add-icon {
        font-size: 40px;
        color: #C0C4CC;
        margin-bottom: 12px;
      }
      
      .tip-text {
        font-size: 14px;
        color: #909399;
      }

    }
  }
}

</style>


<style>
/* 添加自定义样式减少标题底部间距 */
.custom-drawer .el-drawer__header {
  margin-bottom: 10px !important; /* 默认是 20px 或更大 */
}
.form-title-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.form-title {
  background: linear-gradient(to right, #409EFF, #c2dcf6);
  padding: 2px 8px;
  border-radius: 4px 0px 0px 4px;
  display: inline-flex;
  align-items: center;
  min-width: 30px;
  width: fit-content;
}

.form-title h4 {
  margin: 0;
  color: white;
  font-weight: 500;
}
.descriptionText{
  color:#999
}
.tagText{
  cursor: pointer;
}
</style>