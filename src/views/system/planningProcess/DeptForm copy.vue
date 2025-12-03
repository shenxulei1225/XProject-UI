<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="65%" style="max-height:80vh" >
    <!-- <el-scrollbar wrap-style="overflow-x: hidden;"> -->

    <div class="form-title">
      <h3>预案信息</h3>
    </div>
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      style="padding-left: 20px;"
    >
    
    <el-form-item label="应急类型" prop="leaderUserId" required >
        <el-select v-model="formData.leaderUserId" clearable placeholder="请选择">
          <el-option label="自然灾害" :value="1"/>
          <el-option label="违章事故" :value="2"/>
          <el-option label="安全隐患" :value="3"/>
          <el-option label="偷窃" :value="4"/>
        </el-select>
      </el-form-item>
      <el-form-item label="方案名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入" />
      </el-form-item>
       <el-row :gutter="20">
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
     
        
      <!-- <div>
        <el-button type="success" size="small" plain :icon="Plus" @click="addProcess">添加流程</el-button>

      </div> -->
      
    </el-form>
     <div class="form-title">
        <h3>流程信息</h3>
      </div>
      
      <div style="padding-left: 20px;">
        <el-steps direction="vertical" :active="active" :process-status="'wait'" :finish-status="'success'">
          <template v-for="item in processList" :key="item.step">
            <el-step style="min-height: 100px;">
              <template #title>
                <span v-if="!item.isEdit" class="tagText" @click="editItem(item)">{{ item.title }}</span>
                <el-input 
                  v-else 
                  v-model="item.title" 
                  placeholder="请输入" 
                  class="el-input-tag" 
                  @blur="finishEdit(item)"
                  @keyup.enter="finishEdit(item)"
                />
              </template>
              <template #description>
                <span v-if="!item.isEdit" class="descriptionText" @click="editItem(item)">{{ item.description }}</span>
                <Editor v-else v-model="item.description" height="150px" />
                
              </template>
            </el-step>
          </template>
          <el-step  status="wait">
            <template #icon>
              <el-icon size="28"><CirclePlus /></el-icon>
            </template>
            <template #title>
              <el-tag class="tagText" @click="addProcess">添加流程</el-tag>
            </template>
            <template #description>
              <span>点击此处继续添加流程</span>
            </template>
          </el-step>
        </el-steps>
      </div>

    <template #footer>
      <el-button type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
     <!-- </el-scrollbar> -->
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'
import * as DeptApi from '@/api/system/dept'
import * as UserApi from '@/api/system/user'
import { CommonStatusEnum } from '@/utils/constants'
import { FormRules } from 'element-plus'
import { Plus,CirclePlus } from '@element-plus/icons-vue'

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

// 步骤
const processList = ref([
  { title: '召开会议',step:1,description:'',isEdit:false},
  // { title: '分配工作',step:2}
])
const active = ref(1)
const setTestData = () => { 
}
const addProcess = () => { 
  processList.value.forEach(processItem => {
    processItem.isEdit = false
  })
  processList.value.push({
    title: '未定义标题',
    step: processList.value.length + 1,
    description:'添加详情',
    isEdit:false
  })
  active.value = processList.value.length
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
    } finally {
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

const editItem = (item: any) => { 
  // 关闭所有编辑状态
  processList.value.forEach(processItem => {
    processItem.isEdit = false
  })
  // 开启当前项的编辑状态
  item.isEdit = true
  
}
const finishEdit = (item: any) => {
  item.isEdit = false
}
</script>
<style>
.form-title {
  background: linear-gradient(to right, #409EFF, #c2dcf6);
  padding: 2px 8px;
  border-radius: 4px 0px 0px 4px;
  display: inline-block;
  min-width: 30px;
  max-width: 100px;
  margin-bottom: 12px;
}

.form-title h3 {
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