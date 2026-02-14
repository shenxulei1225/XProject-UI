<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="35%"
    class="base-field-drawer"
  >
    <div v-loading="loading">
      <div class="header">
        <!-- <div class="business-info">
          <span class="label">业务类型：</span>
          <span class="value">
            {{ businessName || '-' }}
            <span v-if="businessTypeCode" class="code">({{ businessTypeCode }})</span>
          </span>
        </div> -->
        <el-button type="primary" :icon="Plus" @click="handleAdd">
          新增基础字段
        </el-button>
      </div>

      <div class="field-preview-list">
        <el-form
        v-if="(fieldList && fieldList.length) || currentEntityAlias"
        label-width="100px"
        size="small"
        class="base-field-form"
        >
        <el-form-item
            :label="currentEntityAlias ? `${currentEntityAlias}名称` : '实体名称'"
            :required="true"
            class="base-field-item"
          >
          <el-input v-model="configEntityAlias" placeholder="可配置别名，例如：设备名称、产品名称等" style="width: 80%;"/>
          <el-button type="primary" @click="handleRefreshEntityAlias" style="width: 15%;margin-left: 5%;">配置</el-button>
        </el-form-item>
          <el-form-item
            v-for="item in fieldList"
            :key="item.id"
            :label="item.fieldName"
            :required="item.required"
            class="base-field-item"
            @click="handleEdit(item)"
          >
            <DynamicFieldRenderer
              :field="{
                id: item.id,
                name: item.fieldName,
                type: item.dataType,
                code: item.fieldCode
              }"
              :model-value="item.defaultValue ?? ''"
              :disabled="false"
              mode="preview"
            />
            <el-icon
              class="base-field-delete"
              @click.stop="handleDelete(item)"
            >
              <CircleClose />
            </el-icon>
          </el-form-item>
        </el-form>

        <el-empty
          v-if="!loading && (!fieldList || fieldList.length === 0) && !currentEntityAlias"
          description="暂无基础字段，请点击右上角按钮新增"
        />
      </div>
    </div>

    <!-- 新增 / 编辑表单（抽离组件） -->
    <BusinessBaseFieldDialog
      ref="baseFieldDialogRef"
      @success="loadFieldList"
    />

    <!-- 配置别名弹窗 -->
    <el-dialog
      v-model="aliasDialogVisible"
      title="配置业务数据别名"
      width="500px"
      @close="handleAliasDialogClose"
    >
      <el-form
        ref="aliasFormRef"
        :model="aliasFormData"
        label-width="120px"
      >
        <el-form-item label="业务名称">
          <span>{{ businessName }}</span>
        </el-form-item>
        <el-form-item label="业务数据别名" prop="alias">
          <el-input
            v-model="aliasFormData.alias"
            placeholder="例如：产品、设备、人员等"
            maxlength="128"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="aliasDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="handleAliasSubmit" :loading="aliasSaving">
          确 定
        </el-button>
      </template>
    </el-dialog>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import type { FormInstance } from 'element-plus'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, CircleClose } from '@element-plus/icons-vue'
import {
  BusinessTypeBaseFieldApi,
  type BusinessTypeBaseFieldRespVO,
  type BusinessTypeBaseFieldSaveReqVO
} from '@/api/system/businessType'
import { getBusinessPagesByCode, updateBusiness, type BusinessPortalUpdateReqVO } from '@/api/system/businessPortal'
import DynamicFieldRenderer from '../business/components/field/DynamicFieldRenderer.vue'
import BusinessBaseFieldDialog from './BusinessBaseFieldDialog.vue'

defineOptions({ name: 'BusinessBaseFieldDrawer' })

const visible = ref(false)
const loading = ref(false)
const saving = ref(false)

const businessTypeCode = ref<string>('')
const businessName = ref<string>('')
const businessId = ref<number | null>(null)
// 当前业务的别名
const currentEntityAlias = ref<string>('')
const configEntityAlias = ref<string>('')

// 别名配置弹窗相关
const aliasDialogVisible = ref(false)
const aliasSaving = ref(false)
const aliasFormRef = ref<FormInstance>()
const aliasFormData = reactive({
  alias: ''
})

const fieldList = ref<BusinessTypeBaseFieldRespVO[]>([])

const formRef = ref<FormInstance>()
const baseFieldDialogRef = ref<InstanceType<typeof BusinessBaseFieldDialog> | null>(null)

const emptyForm: BusinessTypeBaseFieldSaveReqVO = {
  businessTypeCode: '',
  fieldCode: '',
  fieldName: '',
  dataType: '',
  required: true,
  defaultValue: '',
  description: '',
  typeConfig: '',
  sortOrder: 1,
  status: 1
}

const drawerTitle = computed(() => {
  return businessName.value
    ? `${businessName.value} - 基础字段配置`
    : '基础字段配置'
})

const emit = defineEmits<{ refresh: [] }>()

const loadFieldList = async () => {
  if (!businessTypeCode.value) return
  loading.value = true
  try {
    const list = await BusinessTypeBaseFieldApi.listByBusinessTypeCode(businessTypeCode.value)
    fieldList.value = Array.isArray(list) ? list : []
    emit('refresh')
  } catch (error: any) {
    console.error('加载基础字段失败', error)
    ElMessage.error(`加载基础字段失败：${error?.message || '未知错误'}`)
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  if (!businessTypeCode.value) {
    ElMessage.warning('缺少业务类型编码，无法新增基础字段')
    return
  }
  baseFieldDialogRef.value?.openCreate(businessTypeCode.value, businessName.value)
}

const handleEdit = (row: BusinessTypeBaseFieldRespVO) => {
  baseFieldDialogRef.value?.openEdit(row, businessName.value)
}

const handleDelete = async (row: BusinessTypeBaseFieldRespVO) => {

  try {
    await ElMessageBox.confirm(
      `确定要删除基础字段「${row.fieldName}」吗？此操作可能影响已使用该字段的模型和数据。`,
      '删除确认',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
  } catch {
    return
  }

  try {
    await BusinessTypeBaseFieldApi.delete(row.id)
    ElMessage.success('删除成功')
    await loadFieldList()
  } catch (error: any) {
    console.error('删除基础字段失败', error)
    ElMessage.error(`删除失败：${error?.message || '未知错误'}`)
  }
}

const handleToggleStatus = async (row: BusinessTypeBaseFieldRespVO) => {
  const targetStatus = row.status === 1 ? 0 : 1
  try {
    await BusinessTypeBaseFieldApi.updateStatus(row.id, targetStatus)
    ElMessage.success('状态更新成功')
    await loadFieldList()
  } catch (error: any) {
    console.error('更新状态失败', error)
    ElMessage.error(`更新状态失败：${error?.message || '未知错误'}`)
  }
}

const open = async (code: string, name?: string) => {
  businessTypeCode.value = code
  businessName.value = name || ''
  visible.value = true
  
  // 在加载基础字段之前，先获取业务的别名
  try {
    if (code) {
      const res = await getBusinessPagesByCode(code)
      businessId.value = res?.id ?? null
      currentEntityAlias.value = res?.alias ?? ''
    } else {
      businessId.value = null
      currentEntityAlias.value = ''
    }
  } catch (error) {
    console.error('获取业务别名失败', error)
    businessId.value = null
    currentEntityAlias.value = ''
  }
  
  await loadFieldList()
}

// 打开配置别名弹窗
const handleRefreshEntityAlias = () => {
  aliasFormData.alias = currentEntityAlias.value
  aliasDialogVisible.value = true
}

// 关闭别名弹窗
const handleAliasDialogClose = () => {
  aliasFormRef.value?.resetFields()
  aliasFormData.alias = ''
  aliasSaving.value = false
}

// 提交别名配置
const handleAliasSubmit = async () => {
  if (!businessId.value || !businessName.value) {
    ElMessage.warning('缺少业务信息，无法更新别名')
    return
  }

  aliasSaving.value = true
  try {
    const payload: BusinessPortalUpdateReqVO = {
      name: businessName.value,
      alias: aliasFormData.alias?.trim() || undefined
    }
    await updateBusiness(businessId.value, payload)
    ElMessage.success('别名更新成功')
    
    // 更新本地别名变量
    currentEntityAlias.value = aliasFormData.alias?.trim() || ''
    
    aliasDialogVisible.value = false
  } catch (error: any) {
    console.error('更新业务别名失败', error)
    ElMessage.error(`更新失败：${error?.message || '未知错误'}`)
  } finally {
    aliasSaving.value = false
  }
}

defineExpose({
  open
})
</script>

<style scoped lang="scss">
.base-field-drawer {
  // padding: 8px 16px 16px;

  .header {
    display: flex;
    align-items: center;
    justify-content: right;
    margin-bottom: 18px;

    .business-info {
      font-size: 13px;
      color: #606266;

      .label {
        color: #909399;
        margin-right: 4px;
      }

      .code {
        margin-left: 4px;
        color: #909399;
      }
    }
  }
}

.datatype-option {
  display: flex;
  flex-direction: column;
  .name {
    font-size: 13px;
  }
  .desc {
    font-size: 12px;
    color: #909399;
  }
}

.field-preview-list {
  margin-top: 8px;
}

.base-field-form {
  .base-field-item {
    margin-bottom: 12px;
    padding: 10px 26px 10px 0px;
    border-radius: 5px;
    cursor: pointer;
    position: relative;
    &:hover{
      background-color: #f5f7fa;
      // border: 1px solid #409eff;
      .base-field-delete{
        display: block;
      }
    }
  }

  .base-field-delete {
    position: absolute;
    top: -4px;
    right: -26px;
    width: 20px;
    height: 20px;
    // border-radius: 50%;
    // border: 1px solid #dcdfe6;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #f5f7fa;
    color: #f56c6c;
    cursor: pointer;
    transition: all 0.2s;
    font-size: 14px;
    display: none;
  }

  .base-field-delete:hover {
    // color: #f56c6c;
    // border-color: #f56c6c;
    // background-color: #ffecec;
  }

  /* 让选择器、输入框等在此场景下宽度 100% */
  :deep(.field-input-wrapper) {
    width: 100%;
  }

  :deep(.el-select),
  :deep(.el-input),
  :deep(.el-textarea),
  :deep(.el-date-editor),
  :deep(.el-input-number) {
    width: 100%;
  }
}
</style>
<style>
.base-field-drawer {
  .el-drawer__header {
    margin-bottom: 0px !important;
  }
  .el-drawer__body {
    padding-right: 10px !important;
  }
}
</style>