<template>
  <el-drawer
    v-model="drawerVisible"
    :title="formConfig.title"
    size="75%"
    direction="rtl"
    destroy-on-close
    :show-close="true"
    class="formConfig-drawer"
  >
    <div class="app-container">
    <!-- <el-table :data="tableData" size="small" style="width: 100%;">
        <el-table-column prop="date" label="日期" width="180" />
        <el-table-column prop="title" label="名称" width="180" />
        <el-table-column prop="description" label="描述" />
        <el-table-column label="操作">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="preview(scope.row)">预览</el-button>
            <el-button type="primary" link size="small" @click="edit(scope.row)">修改</el-button>
            <el-button type="danger" link size="small" @click="deleteRow(scope.row)">删除</el-button>
          </template>
        </el-table-column>
    </el-table> -->
    <!-- <el-tabs type="card"  v-model="tabActiveName" class="demo-tabs" @tab-click="handleClick" style="margin-top: 10px;">
    <el-tab-pane label="新增" name="first"> -->
        <ConfigComponent ref="configComponentRef" @save="handleConfigSave" :initial-config="initialConfig" />
    <!-- </el-tab-pane> -->
    <!-- <el-tab-pane label="预览" name="second">
         <form-renderer v-model:visible="showForm" :config="formConfig" @submit="handleFormSubmit"
          @cancel="handleFormCancel" />
    </el-tab-pane> -->
  <!-- </el-tabs> -->
   
        <!-- <ConfigComponent ref="configComponentRef" @save="handleConfigSave" :initial-config="initialConfig" /> -->

      <!-- 配置组件 -->
      <!-- <ConfigComponent @save="handleConfigSave" :initial-config="initialConfig" /> -->

      <!-- 显示配置好的表单 -->
      <!-- <div class="demo-section">
        <h3>已配置的表单：</h3>
        <el-button type="primary" @click="showForm = true">
          打开信息收集弹窗
        </el-button> -->

        <!-- 表单渲染 -->
        <!-- <form-renderer v-model:visible="showForm" :config="formConfig" @submit="handleFormSubmit"
          @cancel="handleFormCancel" /> -->
      <!-- </div> -->

      <!-- 配置数据显示 -->
      <!-- <div class="config-display" v-if="formConfig.fields.length > 0">
        <h3>当前配置：</h3>
        <pre>{{ JSON.stringify(formConfig, null, 2) }}</pre>
      </div> -->
    </div>
    
    <!-- <template #footer>
      <div style="flex: auto">
        <el-button @click="closeDrawer">关闭</el-button>
      </div>
    </template> -->
  </el-drawer>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ConfigComponent from './ConfigComponent.vue'
import FormRenderer from './FormRenderer.vue'
import type { FormConfig as IFormConfig } from './types'
import { ElMessage } from 'element-plus'

const emit = defineEmits(['setData'])

const drawerVisible = ref(false)
const showForm = ref(true)

const formConfig = ref<IFormConfig>({
  title: '填报管理',
  fields: [],
  submitText: '提交',
  cancelText: '取消',
})

// 示例初始配置
const initialConfig: IFormConfig = {
  title: '用户信息收集',
  fields: [
    {
      id: 'name',
      label: '姓名',
      fieldName: 'name',
      type: 'input',
      span: 12,
      required: true,
      placeholder: '请输入您的姓名'
    },
    {
      id: 'gender',
      label: '性别',
      fieldName: 'gender',
      type: 'select',
      span: 12,
      required: true,
      options: [
        { label: '男', value: 'male' },
        { label: '女', value: 'female' }
      ],
      placeholder: '请选择性别'
    }
  ],
  submitText: '保存',
  cancelText: '关闭',
  width: '500px'
}

const tableData = reactive([
  {
    id:1,
    date: '2016-05-03',
    title: '会议记录',
    description: '会议记录需填报字段',
    fields: [
    {
      id: "conferenceName",
      label: "会议名称",
      fieldName: "conferenceName",
      type: "input",
      span: 12,
      required: true,
      placeholder: "请输入会议名称"
    },
    {
      id: "gender",
      label: "性别",
      fieldName: "gender",
      type: "select",
      span: 12,
      required: true,
      options: [
        {
          label: "男",
          value: "male"
        },
        {
          label: "女",
          value: "female"
        }
      ],
      placeholder: "请选择性别"
    }
  ],
  },
  {
    id:2,
    date: '2016-05-02',
    title: '报告与协调',
    description: '向集团部门和上级政府报告',
  },
  {
    id:3,
    date: '2016-05-04',
    title: '应急调整',
    description: '调整应急等级',
  },
  {
    id:4,
    date: '2016-05-01',
    title: '自定义1',
    description: '自定义信息',
  },
])

const tabActiveName = ref('first')
const configComponentRef = ref()
const preview = (item) => {
  console.log(item)

    // 创建一个新的配置对象
  const previewConfig: IFormConfig = {
    title: item.title || '表单预览',
    fields: item.fields ? [...item.fields] : [],
    submitText: item.submitText || '提交',
    cancelText: item.cancelText || '取消',
    width: item.width || '500px'
  }

  // 使用 nextTick 确保 DOM 更新后再执行
  nextTick(() => {
    // 调用 ConfigComponent 的 loadConfig 方法加载配置
    if (configComponentRef.value && typeof configComponentRef.value.loadConfig === 'function') {
      configComponentRef.value.loadConfig(previewConfig)
    }
  })
}


// 暴露打开抽屉的方法
const openDrawer = () => {
  drawerVisible.value = true
}

// 关闭抽屉的方法
const closeDrawer = () => {
  drawerVisible.value = false
}
// 处理配置保存
const handleConfigSave = (config: IFormConfig) => {
  formConfig.value = JSON.parse(JSON.stringify(config))
  ElMessage.success('配置已更新！')
  
  // 查找是否已存在相同ID的配置项
  const existingItemIndex = tableData.findIndex(item => item.title === config.title);
  
  // 构建要保存的配置项
  const configToSave = {
    id: Date.now(), // 简单的ID生成方式，实际项目中建议使用更可靠的ID生成策略
    date: new Date().toISOString().split('T')[0], // 当前日期
    title: config.title,
    description: `${config.fields?.length || 0}个字段的表单配置`,
    fields: config.fields ? [...config.fields] : [],
    submitText: config.submitText,
    cancelText: config.cancelText,
    width: config.width
  };
  
  if (existingItemIndex >= 0) {
    // 如果找到相同标题的项，则更新它
    tableData[existingItemIndex] = { ...configToSave, id: tableData[existingItemIndex].id };
    ElMessage.success('表单配置已更新！');
  } else {
    // 否则添加新项
    tableData.push(configToSave);
    ElMessage.success('表单配置已保存！');
  }
    //   2025.12.4  正常情况下是调用接口，现在没有后端,直接返回先展示数据
    emit('setData', { ...configToSave })
    closeDrawer()

  // 切换到预览标签页
//   tabActiveName.value = 'second';
}

// 处理表单提交
const handleFormSubmit = (formData: Record<string, any>) => {
  console.log('表单提交数据:', formData)
  ElMessage.success('表单提交成功！')
  showForm.value = false
  
  // 保存数据
  // saveFormData(formData)
}

// 处理表单取消
const handleFormCancel = () => {
  ElMessage.info('已取消')
  showForm.value = false
}

defineExpose({
  openDrawer
})
</script>

<style scoped>
.app-container {
  padding: 0px;
  max-width: 1200px;
  margin: 0 auto;
}

.demo-section {
  margin: 30px 0;
  padding: 20px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fafafa;
}

.config-display {
  margin-top: 30px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 4px;
}

.config-display pre {
  margin: 0;
  padding: 15px;
  background: white;
  border-radius: 4px;
  max-height: 400px;
  overflow-y: auto;
  font-size: 14px;
}

h1 {
  color: #409eff;
  margin-bottom: 30px;
}

h3 {
  color: #606266;
  margin-bottom: 15px;
}
</style>
<style>
.formConfig-drawer .el-drawer__header {
  margin-bottom: 10px !important; /* 默认是 20px 或更大 */
}
.formConfig-drawer .el-drawer__body {
  padding: 0px 20px !important; /* 默认是 20px 或更大 */
}
</style>