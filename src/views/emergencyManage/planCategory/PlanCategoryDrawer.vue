<template>
  <el-drawer 
    v-model="dialogVisible" 
    :title="dialogTitle" 
    direction="rtl"
    size="50%"
    class="custom-drawer"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      style="padding: 20px;"
    >
      <el-form-item label="分组名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入分组名称" />
      </el-form-item>

      <el-form-item label="分组编码" prop="code" required>
        <el-input v-model="formData.code" placeholder="请输入分组编码" />
      </el-form-item>

      <el-form-item label="父级分组" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="groupTreeOptions"
          :props="{ label: 'name', value: 'id', children: 'children' }"
          placeholder="请选择父级分组（不选则为顶级分组）"
          check-strictly
          default-expand-all
          clearable
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="排序" prop="sort">
        <el-input-number 
          v-model="formData.sort" 
          :min="0" 
          :step="1" 
          placeholder="请输入排序" 
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="状态" prop="status" required>
        <el-select v-model="formData.status" clearable placeholder="请选择状态" style="width: 100%">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.START_STOP_STATUS)"
            :key="parseInt(dict.value as any)"
            :label="dict.label"
            :value="parseInt(dict.value as any)"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <el-input 
          v-model="formData.description" 
          type="textarea" 
          :rows="4"
          placeholder="请输入描述" 
        />
      </el-form-item>
    </el-form>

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
import { FormRules } from 'element-plus'
import * as PlanGroupApi from '@/api/emergency/planGroup'
import { handleTree } from '@/utils/tree'

defineOptions({ name: 'PlanCategoryDrawer' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 抽屉的是否展示
const dialogTitle = ref('') // 抽屉的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改

const formData = ref<{
  id?: number
  name: string
  code: string
  parentId?: number | null
  sort: number
  description: string
  status: number
}>({
  name: '',
  code: '',
  parentId: null,
  sort: 1,
  description: '',
  status: 0
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '分组名称不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '分组编码不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

const formRef = ref() // 表单 Ref
const groupTreeOptions = ref<any[]>([]) // 分组树形选项

/** 获取分组树形数据 */
const getGroupTreeOptions = async () => {
  try {
    const data = await PlanGroupApi.getPlanGroupTree({})
    // 如果返回的是树形数据，直接使用；否则使用 handleTree 转换
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      groupTreeOptions.value = data
    } else {
      groupTreeOptions.value = handleTree(data || [], 'id', 'parentId', 'children')
    }
  } catch (error) {
    console.error('获取分组树形数据失败:', error)
    groupTreeOptions.value = []
  }
}

/** 打开抽屉 */
const open = async (type: string, id?: number, parentId?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增预案分类' : '修改预案分类'
  formType.value = type
  resetForm()
  
  // 获取分组树形数据
  await getGroupTreeOptions()

  // 新增时，如果传入了 parentId，自动设置为父级分组
  if (type === 'create' && parentId) {
    formData.value.parentId = parentId
  }

  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await PlanGroupApi.getPlanGroupById(id)
      formData.value = {
        id: data.id,
        name: data.name || '',
        code: data.code || '',
        parentId: data.parentId || null,
        sort: data.sort ?? 1,
        description: data.description || '',
        status: data.status !== undefined ? Number(data.status) : 0
      }
      // 如果是修改，需要过滤掉当前节点及其子节点（不能选择自己作为父级）
      if (data.id) {
        filterGroupTreeOptions(data.id)
      }
    } catch (error) {
      console.error('获取预案分类信息失败:', error)
    } finally {
      formLoading.value = false
    }
  }
}

/** 过滤分组树形选项（修改时，不能选择自己作为父级） */
const filterGroupTreeOptions = (currentId: number) => {
  const filterNode = (nodes: any[]): any[] => {
    return nodes
      .filter(node => node.id !== currentId)
      .map(node => ({
        ...node,
        children: node.children ? filterNode(node.children) : undefined
      }))
  }
  groupTreeOptions.value = filterNode(groupTreeOptions.value)
}

defineExpose({ open }) // 提供 open 方法，用于打开抽屉

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    const payload = {
      ...formData.value,
      parentId: formData.value.parentId || null
    }
    
    if (formType.value === 'update' && formData.value.id) {
      // 修改
      await PlanGroupApi.updatePlanGroup(payload)
      message.success(t('common.updateSuccess'))
    } else {
      // 新增
      await PlanGroupApi.createPlanGroup(payload)
      message.success(t('common.createSuccess'))
    }
    
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch (error) {
    console.error('提交失败:', error)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    name: '',
    code: '',
    parentId: null,
    sort: 1,
    description: '',
    status: 0
  }
  formRef.value?.resetFields()
}
</script>

<style>
/* 添加自定义样式减少标题底部间距 */
.custom-drawer .el-drawer__header {
  margin-bottom: 10px !important;
}
</style>

