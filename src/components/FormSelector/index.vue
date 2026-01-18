<template>
  <div class="form-selector-container">
    <!-- 触发按钮 -->
    <!-- <el-button type="primary" @click="openSelector" :icon="Tickets" size="small">
      选择表单
    </el-button> -->

    <!-- 表单选择器弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      title="选择表单"
      width="80%"
      class="form-selector-dialog"
      :before-close="handleClose"
    >
      <div class="selector-content">
        <!-- 左侧列表 -->
        <div class="selector-left">
          <div class="list-header">
            <h4>表单列表</h4>
            <img :src="addIcon" @click="addConfigForm" style="width: 16px;height: 16px;margin-top: 3px;" />
          </div>
          <div class="form-list">
             <el-radio-group v-model="radio">
            <div
              v-for="(form, index) in tableData"
              :key="index"
              class="form-item"
              :class="{ active: selectedIndex === index }"
              @click="selectForm(index)"
            >
                <el-radio :value="form.title" style="width: 100%;">{{ form.title }}</el-radio>
              </div>
            </el-radio-group>
          </div>
        </div>

        <!-- 右侧预览 -->
        <div class="selector-right">
          <div class="preview-header">
            <h4>表单预览</h4>
          </div>
          <div class="preview-content" v-if="selectedForm">
            <el-card shadow="never" class="form-preview-card">
              <div class="preview-header-section">
                <h4>{{ selectedForm.title }}</h4>
              </div>

              <el-form 
                ref="previewFormRef" 
                :model="previewFormData" 
                label-width="100px" 
                size="small"
                class="preview-form"
              >
                <el-row :gutter="16">
                  <template v-for="field in selectedForm.fields" :key="field.id">
                    <el-col :span="field.span">
                      <el-form-item 
                        :label="field.label" 
                        :prop="field.fieldName"
                        :rules="field.required ? [
                          { required: true, message: `${field.label}不能为空`, trigger: 'blur' }
                        ] : []"
                      >
                        <!-- 输入框 -->
                        <el-input 
                          v-if="field.type === 'input'"
                          v-model="previewFormData[field.fieldName]"
                          :placeholder="field.placeholder || `请输入${field.label}`"
                          size="small" 
                        />

                        <!-- 下拉选择 -->
                        <el-select 
                          v-else-if="field.type === 'select'"
                          v-model="previewFormData[field.fieldName]"
                          :placeholder="field.placeholder || `请选择${field.label}`"
                          size="small" 
                          style="width: 100%"
                        >
                          <el-option 
                            v-for="option in field.options" 
                            :key="option.value"
                            :label="option.label" 
                            :value="option.value" 
                            size="small" 
                          />
                        </el-select>
                        
                        <!-- 单选框 -->
                        <el-radio-group 
                          v-else-if="field.type === 'radio'"
                          v-model="previewFormData[field.fieldName]"
                        >
                          <el-radio 
                            v-for="option in field.options" 
                            :key="option.value"
                            :label="option.value" 
                            size="small"
                          >
                            {{ option.label }}
                          </el-radio>
                        </el-radio-group>

                        <!-- 多选框 -->
                        <el-checkbox-group 
                          v-else-if="field.type === 'checkbox'"
                          v-model="previewFormData[field.fieldName]"
                        >
                          <el-checkbox 
                            v-for="option in field.options" 
                            :key="option.value"
                            :label="option.value" 
                            size="small"
                          >
                            {{ option.label }}
                          </el-checkbox>
                        </el-checkbox-group>

                        <!-- 文本域 -->
                        <el-input 
                          v-else-if="field.type === 'textarea'"
                          v-model="previewFormData[field.fieldName]" 
                          type="textarea"
                          :rows="2"
                          :placeholder="field.placeholder || `请输入${field.label}`"
                          size="small" 
                        />

                        <!-- 日期选择器 -->
                        <el-date-picker 
                          v-else-if="field.type === 'datepicker'"
                          v-model="previewFormData[field.fieldName]" 
                          type="date"
                          :placeholder="field.placeholder || `请选择${field.label}`"
                          size="small" 
                          style="width: 100%" 
                        />
                      </el-form-item>
                    </el-col>
                  </template>
                </el-row>

                <div v-if="selectedForm.fields.length === 0" class="empty-preview">
                  <el-empty description="该表单未配置字段" :image-size="80" />
                </div>

                <div v-else class="preview-actions">
                  <el-button type="primary" size="small">
                    {{ selectedForm.submitText || '提交' }}
                  </el-button>
                  <el-button size="small">
                    {{ selectedForm.cancelText || '取消' }}
                  </el-button>
                </div>
              </el-form>
            </el-card>
          </div>
          
          <div class="preview-content empty" v-else>
            <el-empty description="请选择一个表单查看预览" :image-size="100" />
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button 
            type="primary" 
            @click="confirmSelection"
            :disabled="selectedIndex === null"
          >
            确 定
          </el-button>
        </div>
      </template>
    </el-dialog>
    <FormConfig ref="formConfigRef" @set-data="saveConfig"/>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Tickets } from '@element-plus/icons-vue'
import { tableData } from '@/components/FormConfig/data.js'
import addIcon from '@/assets/imgs/add-icon.svg'


// 定义事件
const emit = defineEmits<{
  (e: 'select', form: any): void
}>()

// 对话框可见性
const dialogVisible = ref(false)

// 选中的索引和表单
const selectedIndex = ref<number | null>(null)
const selectedForm = ref<any>(null)

// 预览表单数据
const previewFormData = reactive<Record<string, any>>({})

// 预览表单引用
const previewFormRef = ref()
const nodeData = ref()

// 配置表单的弹窗
const formConfigRef = ref()
const addConfigForm = () => {
  formConfigRef.value.openDrawer()
}
const saveConfig = (form: any) => {
  console.log('保存的表单数据:', form)
  // 没有后端，所以写的假流程，现在数据不更新是因为const定义的假数据
  // tableData.push(form)
}

// 打开选择器
const openSelector = (item:any) => {
  nodeData.value=item
  dialogVisible.value = true
  // 重置选择状态
  selectedIndex.value = null
  selectedForm.value = null
  // 清空预览数据
  Object.keys(previewFormData).forEach(key => {
    delete previewFormData[key]
  })
}

// 选择表单
const selectForm = (index: number) => {
  selectedIndex.value = index
  selectedForm.value = tableData[index]
  
  // 初始化预览数据
  initializePreviewData(selectedForm.value)
}

// 初始化预览数据
const initializePreviewData = (form: any) => {
  // 清空现有数据
  Object.keys(previewFormData).forEach(key => {
    delete previewFormData[key]
  })
  
  // 根据字段类型初始化默认值
  form.fields.forEach((field: any) => {
    if (field.type === 'checkbox') {
      // 多选框默认为空数组
      previewFormData[field.fieldName] = field.defaultValue ? 
        (Array.isArray(field.defaultValue) ? [...field.defaultValue] : [field.defaultValue]) : []
    } else {
      // 其他类型使用默认值或空字符串
      previewFormData[field.fieldName] = field.defaultValue !== undefined ? field.defaultValue : ''
    }
  })
}
const radio = ref(1)
// 确认选择
const confirmSelection = async () => {
  if (selectedIndex.value === null) {
    ElMessage.warning('请先选择一个表单')
    return
  }

 
  // 返回选中的表单和填写的数据
  emit('select', {
    form: selectedForm.value,
    data: nodeData.value
  })
  
  dialogVisible.value = false
}

// 关闭前处理
const handleClose = (done: () => void) => {
  done()
}

// 暴露方法
defineExpose({
  openSelector
})
</script>

<style scoped lang="scss">
.form-selector-container {
  display: inline-block;
}

.form-selector-dialog {
  .selector-content {
    display: flex;
    height: 60vh;
    gap: 20px;
  }
  
  .selector-left {
    flex: 0 0 250px;
    display: flex;
    flex-direction: column;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    
    .list-header {
      padding: 12px 16px;
      border-bottom: 1px solid #e8e8e8;
      background-color: #fafafa;
      display: flex;
      justify-content: space-between;
      h4 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
      }
    }
    
    .form-list {
      flex: 1;
      overflow-y: auto;
      
      .form-item {
        width: 100%;
        padding: 12px 16px;
        border-bottom: 1px solid #f0f0f0;
        cursor: pointer;
        transition: all 0.2s;
        
        &:hover {
          background-color: #f5f7fa;
        }
        
        &.active {
          background-color: #ecf5ff;
          border-left: 3px solid #409eff;
        }
        
        .form-title {
          font-size: 14px;
          color: #333;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
      
      .form-item:last-child {
        border-bottom: none;
      }
    }
  }
  
  .selector-right {
    flex: 1;
    display: flex;
    flex-direction: column;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    
    .preview-header {
      padding: 12px 16px;
      border-bottom: 1px solid #e8e8e8;
      background-color: #fafafa;
      
      h4 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
      }
    }
    
    .preview-content {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      
      &.empty {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .form-preview-card {
        height: 100%;
        display: flex;
        flex-direction: column;
        
        .preview-header-section {
          margin-bottom: 20px;
          padding-bottom: 12px;
          border-bottom: 1px solid #f0f0f0;
          text-align: left;
          
          h4 {
            margin: 0 0 4px 0;
            color: #333;
            font-size: 16px;
          }
        }
        
        .preview-form {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden; // 防止横向滚动
        }
        
        .preview-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid #f0f0f0;
        }
      }
    }
  }
  
  .dialog-footer {
    text-align: right;
  }
}

// 滚动条样式优化
.selector-left .form-list::-webkit-scrollbar,
.selector-right .preview-content::-webkit-scrollbar,
.preview-form::-webkit-scrollbar {
  width: 6px;
  height: 6px; // 添加水平滚动条高度控制
}

.selector-left .form-list::-webkit-scrollbar-thumb,
.selector-right .preview-content::-webkit-scrollbar-thumb,
.preview-form::-webkit-scrollbar-thumb {
  background-color: #c0c4cc;
  border-radius: 3px;
}

.selector-left .form-list::-webkit-scrollbar-track,
.selector-right .preview-content::-webkit-scrollbar-track,
.preview-form::-webkit-scrollbar-track {
  background-color: #f5f7fa;
}
</style>