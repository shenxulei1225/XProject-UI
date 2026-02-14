<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="60%"
    :close-on-click-modal="true"
    @close="handleClose"
  >
    <div class="drawer-content">
      <!-- 关联关系列表 -->
      <div class="relation-list">
        <div class="list-header">
          <span class="header-title">已关联的业务类型</span>
          <el-button type="primary" size="small" @click="handleAddRelation">
            <el-icon><Plus /></el-icon>
            添加关联
          </el-button>
        </div>

        <el-table
          v-loading="loading"
          :data="relationList"
          border
          stripe
          style="width: 100%"
        >
          <el-table-column prop="targetBusinessTypeName" label="目标业务类型" min-width="150" />
          <el-table-column prop="relationName" label="关联名称" min-width="120" />
          <el-table-column prop="modelRelationCount" label="Model双向关联数" width="150" align="center">
            <template #default="{ row }">
              {{ row.modelRelationCount || 0 }}
            </template>
          </el-table-column>
          <el-table-column prop="autoCreateField" label="自动创建双向字段" width="140" align="center">
            <template #default="{ row }">
              <el-tag :type="row.autoCreateField ? 'success' : 'info'" size="small">
                {{ row.autoCreateField ? '是' : '否' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center" fixed="right">
            <template #default="{ row }">
              <el-button
                link
                type="danger"
                size="small"
                @click="handleDeleteRelation(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-empty v-if="!loading && relationList.length === 0" description="暂无关联关系" />
      </div>
    </div>

    <!-- 添加关联对话框 -->
    <el-dialog
      v-model="addDialogVisible"
      title="添加关联关系"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="addFormRef"
        :model="addFormData"
        :rules="addFormRules"
        label-width="120px"
      >
        <el-form-item label="目标业务类型" prop="targetBusinessTypeCode">
          <el-select
            v-model="addFormData.targetBusinessTypeCode"
            placeholder="请选择目标业务类型"
            style="width: 100%"
            filterable
            @change="handleTargetChange"
          >
            <el-option
              v-for="target in availableTargets"
              :key="target.businessTypeCode"
              :label="`${target.businessTypeName} (${target.businessTypeCode})`"
              :value="target.businessTypeCode"
            >
              <div style="display: flex; justify-content: space-between">
                <span>{{ target.businessTypeName }}</span>
                <span style="color: #909399; font-size: 12px">
                  {{ target.modelCount }} 个Model
                </span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <!-- <el-form-item label="关联名称" prop="relationName">
          <el-input
            v-model="addFormData.relationName"
            placeholder="留空则自动生成"
            clearable
          />
        </el-form-item> -->

        <el-form-item label="字段名称" prop="defaultFieldName">
          <el-input
            v-model="addFormData.defaultFieldName"
            placeholder="留空则自动生成"
            clearable
          />
        </el-form-item>

        <el-form-item label="自动创建字段">
          <el-switch v-model="addFormData.autoCreateField" />
          <span style="margin-left: 10px; color: #909399; font-size: 12px">
            是否自动创建双向关联字段（为源 Model 和目标 Model 都创建关联字段）
          </span>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addLoading" @click="handleSubmitAdd">
          确定
        </el-button>
      </template>
    </el-dialog>
  </el-drawer>
</template>

<script lang="ts" setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { BusinessTypeRelationApi, type BusinessTypeRelationRespVO, type BusinessTypeRelationCreateReqVO, type AvailableTarget } from '@/api/system/businessType'
import { useMessage } from '@/hooks/web/useMessage'

defineOptions({ name: 'BusinessRelationDrawer' })

const message = useMessage()

interface SimpleBusinessType {
  value: string
  label?: string
}

const visible = ref(false)
const loading = ref(false)
const addLoading = ref(false)
const addDialogVisible = ref(false)
const relationList = ref<BusinessTypeRelationRespVO[]>([])
const availableTargets = ref<AvailableTarget[]>([])
const currentBusinessType = ref<SimpleBusinessType | null>(null)

const drawerTitle = computed(() => {
  if (!currentBusinessType.value) return '关联关系配置'
  return `关联关系配置 - ${currentBusinessType.value.label || currentBusinessType.value.value}`
})

const addFormRef = ref()
const addFormData = reactive<BusinessTypeRelationCreateReqVO>({
  sourceBusinessTypeCode: '',
  targetBusinessTypeCode: '',
  relationName: '',
  defaultFieldName: '',
  autoCreateField: true
})

const addFormRules = {
  targetBusinessTypeCode: [
    { required: true, message: '请选择目标业务类型', trigger: 'change' }
  ]
}

/** 打开抽屉 */
const open = async (businessType: SimpleBusinessType) => {
  currentBusinessType.value = businessType
  visible.value = true
  await loadRelationList()
  await loadAvailableTargets()
}

/** 关闭抽屉 */
const handleClose = () => {
  visible.value = false
  currentBusinessType.value = null
  relationList.value = []
  availableTargets.value = []
  resetAddForm()
}

/** 加载关联关系列表 */
const loadRelationList = async () => {
  if (!currentBusinessType.value?.value) return

  loading.value = true
  try {
    const data = await BusinessTypeRelationApi.getRelationsBySourceCode(currentBusinessType.value.value)
    relationList.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    console.error('加载关联关系列表失败:', error)
    message.error('加载关联关系列表失败：' + (error?.message || '未知错误'))
    relationList.value = []
  } finally {
    loading.value = false
  }
}

/** 加载可关联的目标业务类型列表 */
const loadAvailableTargets = async () => {
  if (!currentBusinessType.value?.value) return

  try {
    const data = await BusinessTypeRelationApi.getAvailableTargets(currentBusinessType.value.value)
    availableTargets.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    console.error('加载可关联目标列表失败:', error)
    message.error('加载可关联目标列表失败：' + (error?.message || '未知错误'))
    availableTargets.value = []
  }
}

/** 打开添加关联对话框 */
const handleAddRelation = () => {
  resetAddForm()
  addFormData.sourceBusinessTypeCode = currentBusinessType.value?.value || ''
  addDialogVisible.value = true
}

/** 目标业务类型变化 */
const handleTargetChange = (targetCode: string) => {
  // 根据目标业务类型编码获取目标业务类型名称
  // const target = availableTargets.value.find(t => t.businessTypeCode === targetCode)

  // if (target && !addFormData.relationName) {
  //   // 自动生成关联名称
  //   addFormData.relationName = `关联${target.businessTypeName}`
  // }
  // if (target && !addFormData.defaultFieldName) {
  //   // 自动生成默认字段名称
  //   addFormData.defaultFieldName = `关联${target.businessTypeName}`
  // }
}

/** 提交添加关联 */
const handleSubmitAdd = async () => {
  if (!addFormRef.value) return

  try {
    await addFormRef.value.validate()
  } catch {
    return
  }

  addLoading.value = true
  try {
    const createData: BusinessTypeRelationCreateReqVO = {
      sourceBusinessTypeCode: addFormData.sourceBusinessTypeCode,
      targetBusinessTypeCode: addFormData.targetBusinessTypeCode,
      relationName: addFormData.relationName || undefined,
      defaultFieldName: addFormData.defaultFieldName || undefined,
      autoCreateField: addFormData.autoCreateField !== false
    }

    await BusinessTypeRelationApi.create(createData)
    message.success('添加关联关系成功')
    addDialogVisible.value = false
    resetAddForm()
    await loadRelationList()
    await loadAvailableTargets()
  } catch (error: any) {
    console.error('添加关联关系失败:', error)
    message.error('添加关联关系失败：' + (error?.message || '未知错误'))
  } finally {
    addLoading.value = false
  }
}

/** 删除关联关系 */
const handleDeleteRelation = async (row: BusinessTypeRelationRespVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除与"${row.targetBusinessTypeName}"的关联关系吗？删除后，所有展开的 Model 双向关联也会被删除，相关的字段分配记录会被级联删除。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    loading.value = true
    try {
      await BusinessTypeRelationApi.delete(row.id)
      message.success('删除关联关系成功')
      await loadRelationList()
      await loadAvailableTargets()
    } catch (error: any) {
      console.error('删除关联关系失败:', error)
      message.error('删除关联关系失败：' + (error?.message || '未知错误'))
    } finally {
      loading.value = false
    }
  } catch {
    // 用户取消
  }
}

/** 重置添加表单 */
const resetAddForm = () => {
  addFormData.targetBusinessTypeCode = ''
  addFormData.relationName = ''
  addFormData.defaultFieldName = ''
  addFormData.autoCreateField = true
  addFormRef.value?.resetFields()
}

defineExpose({
  open
})
</script>

<style lang="scss" scoped>
.drawer-content {
  padding: 20px;
}

.relation-list {
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    .header-title {
      font-size: 16px;
      font-weight: 500;
      color: #303133;
    }
  }
}
</style>

