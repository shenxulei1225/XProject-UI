<template>
  <div class="model-manage-container">
    <!-- 分类树 -->
    <div class="main-content">
      <div class="left-panel">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <div>区域设备</div>
              </div>
            
            </div>
          </template>
          <el-tree
            v-if="categoryTree.length > 0"
            ref="categoryTreeRef"
            :data="categoryTree"
            :props="{ children: 'children', label: 'name' }"
            node-key="id"
            :default-expand-all="categoryTreeExpanded"
            :expand-on-click-node="false"
            class="category-tree"
            @node-click="handleCategoryNodeClick"
          >
            <template #default="{ node, data }">
              <div 
                class="tree-node-content" 
                :class="{ 
                  'is-leaf': isLeafNode(data),
                  'is-model': data.isModel
                }"
                :data-node-id="data.id"
              >
                <el-tag 
                  v-if="data.isModel && data.status" 
                  :type="getStatusType(data.status)" 
                  size="small" 
                  class="status-tag"
                >
                  {{ data.status }}
                </el-tag>
                <span class="node-label">
                  <i class="iconfont" v-if="data.isModel && !data.icon" style="color: var(--el-color-primary);font-size: 14px;margin-right: 4px;display: inline-flex;align-items: center;flex-shrink: 0;">&#xe615;</i>
                  <span v-if="data.isModel && data.icon" class="custom-icon" v-html="data.icon"></span>
                  <span style="flex: 1;overflow: hidden;text-overflow: ellipsis;white-space: nowrap;">{{ node.label }}</span>
                </span>
                <div class="tree-node-actions" @click.stop v-if="!data.isModel">
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :icon="Plus"
                    class="tree-action-btn"
                    title="新增子节点"
                    @click="handleAddChildCategory(data)"
                  />
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :icon="Edit"
                    class="tree-action-btn"
                    title="编辑"
                    @click="handleEditCategory(data)"
                  />
                  <el-button
                    type="danger"
                    link
                    size="small"
                    :icon="Delete"
                    class="tree-action-btn"
                    title="删除"
                    @click="handleDeleteCategory(data)"
                  />
                </div>
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无分类数据" />
        </el-card>
      </div>

      <!-- 右侧：Tab面板 -->
      <div class="right-panel" v-if="selectedNodeData && selectedNodeData.page && selectedNodeData.page.length > 0">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <div>{{ selectedNodeData.name }}</div>
              </div>
            </div>
          </template>
          <el-tabs v-model="activeTab" class="content-tabs">
            <el-tab-pane 
              v-for="(pageItem, index) in selectedNodeData.page" 
              :key="index"
              :label="pageItem" 
              :name="String(index)"
            >
              <div class="tab-content">
                <!-- 详细信息页面显示表单 -->
                <template v-if="pageItem === '详细信息'">
                  <el-form :model="detailFormData" label-width="120px" class="detail-form">
                    <el-row :gutter="20">
                      <el-col :span="12" v-for="(field, fieldIndex) in detailFormFields" :key="fieldIndex">
                        <el-form-item :label="field.label">
                          <el-input 
                            v-if="field.type === 'input'"
                            v-model="detailFormData[field.prop]" 
                            :placeholder="field.placeholder"
                          />
                          <el-select 
                            v-else-if="field.type === 'select'"
                            v-model="detailFormData[field.prop]" 
                            :placeholder="field.placeholder"
                            style="width: 100%"
                          >
                            <el-option 
                              v-for="option in field.options" 
                              :key="option.value"
                              :label="option.label"
                              :value="option.value"
                            />
                          </el-select>
                        </el-form-item>
                      </el-col>
                    </el-row>
                  </el-form>
                </template>
                <!-- 其他页面显示文本 -->
                <template v-else>
                  {{ pageItem }}
                </template>
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import { useMessage } from '@/hooks/web/useMessage'

// 摄像头
const cameraIcon = '<svg t="1767517567771" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="10798" width="200" height="200"><path d="M214.4 684.8H105.6v-137.6L0 528v441.6l105.6-35.2v-153.6h169.6l92.8-124.8-121.6-64-32 92.8z m550.4 28.8l246.4-156.8-768-505.6H153.6L32 243.2v64l675.2 409.6h57.6v-3.2z m-92.8 32L89.6 368l-60.8 64L704 841.6h60.8l32-32 32-92.8s-89.6 64-92.8 64c-35.2-22.4-64-35.2-64-35.2z" fill="#666666" p-id="10799"></path></svg>'

// 门
// const  doorIcon = '<svg t="1767517508647" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="9751" width="200" height="200"><path d="M761.344 119.296H226.816c-18.944 0-39.424 11.776-39.424 30.72V921.6h614.4V148.48c0.512-18.944-22.016-29.184-40.448-29.184z m-537.6 768c-2.048 0-2.048 0 0 0L221.696 163.84c0-5.12 5.12-10.24 10.24-10.24h522.24c8.704 0 13.824 5.12 13.824 13.824v720.384s0 1.536-1.536 1.536h-15.36V194.56c0-16.896-8.704-24.064-29.184-24.064H266.24c-18.944 0-27.136 8.704-27.136 24.064v692.736h-15.36z m49.152 0V204.8H716.8v682.496H272.896z" p-id="9752"></path><path d="M648.704 508.416c-16.896 0-32.256 13.824-32.256 32.256 0 16.896 13.824 32.256 32.256 32.256s32.256-13.824 32.256-32.256c0-16.896-13.824-32.256-32.256-32.256z" p-id="9753"></path></svg>'
const  doorIcon = '<svg t="1767518075903" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="12089" width="200" height="200"><path d="M917.333333 938.666667h-21.333333V96a53.393333 53.393333 0 0 0-53.333333-53.333333H181.333333a53.393333 53.393333 0 0 0-53.333333 53.333333v842.666667h-21.333333a21.333333 21.333333 0 0 0 0 42.666666h810.666666a21.333333 21.333333 0 0 0 0-42.666666z m-128-384H661.333333a21.333333 21.333333 0 0 1 0-42.666667h128a21.333333 21.333333 0 0 1 0 42.666667z m21.333334 64v256a21.333333 21.333333 0 0 1-42.666667 0V618.666667a21.333333 21.333333 0 0 1 42.666667 0z m-597.333334 320V149.333333a21.333333 21.333333 0 0 1 21.333334-21.333333h554.666666a21.333333 21.333333 0 0 1 21.333334 21.333333v298.666667a21.333333 21.333333 0 0 1-42.666667 0V170.666667H256v768z" fill="#666666" p-id="12090"></path></svg>'
// 灭火器
const fireExtinguisherIcon = '<svg t="1767519534397" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="13237" width="200" height="200"><path d="M793.088 307.2v-10.24a5.12 5.12 0 0 0-5.632-5.12h-5.632a184.832 184.832 0 0 0-77.824-158.72 181.248 181.248 0 0 0-105.472-36.352 12.8 12.8 0 0 1-7.168-4.096 9.728 9.728 0 0 0-10.24-9.216h-31.744a60.416 60.416 0 0 0-51.2-28.672 61.952 61.952 0 0 0-45.056 18.944c-29.184 0-139.264 0-220.16-3.072-12.8 0-12.8 0-19.456 6.144a40.96 40.96 0 0 0 0 35.84 11.264 11.264 0 0 0 7.68 3.072A744.448 744.448 0 0 1 398.848 102.4c4.096 0 8.704 5.632 0 10.24-26.112 15.36-106.496 41.984-134.656 51.2a19.968 19.968 0 0 0-12.288 12.288 108.032 108.032 0 0 0 0 22.528 9.728 9.728 0 0 0 13.824 7.68 879.104 879.104 0 0 1 157.184-71.68 43.008 43.008 0 0 1 19.456 0v107.52a144.896 144.896 0 0 0-140.8 138.752v554.496c0 27.136 6.144 36.864 24.064 36.864h349.696c17.92 0 24.064-9.728 24.064-36.864V387.584v-3.072a145.92 145.92 0 0 0-145.408-138.752v-102.4h28.16a9.728 9.728 0 0 0 10.24-9.216s4.608-5.12 6.656-5.12a146.432 146.432 0 0 1 83.456 24.576 153.6 153.6 0 0 1 68.608 135.68h-4.096a5.12 5.12 0 0 0-5.632 5.12V307.2a51.2 51.2 0 0 0-28.672 44.032v135.68a5.12 5.12 0 0 0 5.632 5.12H819.2a5.12 5.12 0 0 0 5.12-5.12V350.208a51.2 51.2 0 0 0-31.232-43.008z" p-id="13238" fill="#666666"></path></svg>'

const testData = ref([
  {
    id: 1,
    name: '1号管廊正门摄像头',
    icon: cameraIcon,
    status: '在线',
    page:['详细信息','实时画面','语音对讲','联动记录']
  },
  {
    id: 2,
    name: '2号管廊走廊摄像头',
    icon: cameraIcon,
    status: '离线',
    page:['详细信息','实时画面','语音对讲','联动记录']
  },
  {
    id: 3,
    name: '2号管廊防火门',
    icon: doorIcon,
    status: '在线',
    page:['详细信息','开门关门','联动记录']
  },
  {
    id: 4,
    name: '2号管廊灭火器',
    icon: fireExtinguisherIcon,
    status: '不可联动',
    page:['详细信息']
  }
])

// 业务类型
const currentBusinessType = ref(4) // 业务类型

// 分类树
const categoryTree = ref([])
const categoryTreeRef = ref(null)
const categoryTreeExpanded = ref(true)

// 分类抽屉引用
const categoryDrawerRef = ref(null)

// 消息提示
const message = useMessage()

// 模型列表（用于选择设备型号）
const modelList = ref([])

// 实体相关变量（用于分类节点点击时的状态管理）
const selectedCategoryId = ref(null)
const selectedCategoryName = ref('')
const selectedModelId = ref(null) // 当前选中的模型ID
const selectedNodeData = ref(null) // 当前选中的节点数据（包含page信息）
const activeTab = ref('0') // 当前激活的tab

// 详细信息表单数据
const detailFormData = ref({})
// 详细信息表单字段配置
const detailFormFields = ref([
  {
    label: '设备名称',
    prop: 'deviceName',
    type: 'input',
    placeholder: '请输入设备名称'
  },
  {
    label: '设备编号',
    prop: 'deviceCode',
    type: 'input',
    placeholder: '请输入设备编号'
  },
  {
    label: '设备类型',
    prop: 'deviceType',
    type: 'select',
    placeholder: '请选择设备类型',
    options: [
      { label: '摄像头', value: 'camera' },
      { label: '防火门', value: 'door' },
      { label: '传感器', value: 'sensor' }
    ]
  },
  {
    label: '安装位置',
    prop: 'installLocation',
    type: 'input',
    placeholder: '请输入安装位置'
  },
  {
    label: '设备状态',
    prop: 'deviceStatus',
    type: 'select',
    placeholder: '请选择设备状态',
    options: [
      { label: '正常', value: 'normal' },
      { label: '故障', value: 'fault' },
      { label: '离线', value: 'offline' },
      { label: '维护中', value: 'maintenance' }
    ]
  },
  {
    label: 'IP地址',
    prop: 'ipAddress',
    type: 'input',
    placeholder: '请输入IP地址'
  },
  {
    label: '端口号',
    prop: 'port',
    type: 'input',
    placeholder: '请输入端口号'
  },
  {
    label: '所属区域',
    prop: 'region',
    type: 'input',
    placeholder: '请输入所属区域'
  },
  {
    label: '生产厂家',
    prop: 'manufacturer',
    type: 'input',
    placeholder: '请输入生产厂家'
  },
  {
    label: '安装日期',
    prop: 'installDate',
    type: 'input',
    placeholder: '请输入安装日期'
  }
])

// 初始化详细信息表单数据
const initDetailFormData = () => {
  const deviceName = selectedNodeData.value?.name || ''
  // 根据设备名称判断设备类型
  let deviceType = 'camera'
  if (deviceName.includes('防火门') || deviceName.includes('门')) {
    deviceType = 'door'
  } else if (deviceName.includes('传感器')) {
    deviceType = 'sensor'
  }
  
  const defaultData = {
    deviceName: deviceName,
    deviceCode: 'DEV' + (selectedNodeData.value?.id || '001'),
    deviceType: deviceType,
    installLocation: deviceName.includes('正门') ? '1号管廊正门' : (deviceName.includes('走廊') ? '1号管廊走廊' : '1号管廊'),
    deviceStatus: 'normal',
    ipAddress: '192.168.1.' + (100 + (selectedNodeData.value?.id || 1)),
    port: '8080',
    region: '1号管廊',
    manufacturer: deviceType === 'door' ? '霍尼韦尔' : '海康威视',
    installDate: '2024-01-15'
  }
  detailFormData.value = { ...defaultData }
}


// 规范化树节点数据，将 null 的 children 转换为 undefined
const normalizeTreeData = (nodes) => {
  if (!Array.isArray(nodes)) {
    return []
  }
  return nodes.map(node => {
    const normalizedNode = { ...node }
    // 将 null 的 children 转换为 undefined，空数组保持不变
    if (normalizedNode.children === null) {
      normalizedNode.children = undefined
    } else if (Array.isArray(normalizedNode.children) && normalizedNode.children.length > 0) {
      // 递归处理子节点
      normalizedNode.children = normalizeTreeData(normalizedNode.children)
    }
    return normalizedNode
  })
}

// 加载分类树
const loadCategoryTree = async () => {
  try {
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    let treeData = normalizeTreeData(list)
    
    // 找到第一个叶子节点，将 testData 添加到其下
    const firstLeafNode = findFirstLeafNode(treeData)
    if (firstLeafNode && testData.value && testData.value.length > 0) {
      // 将 testData 转换为树节点格式
      const testDataNodes = testData.value.map(item => ({
        id: `test_${item.id}`, // 使用特殊前缀避免与分类ID冲突
        name: item.name,
        icon: item.icon,
        status: item.status, // 保存状态数据
        isModel: true, // 标记为模型节点
        page: item.page, // 保存page数据
        children: undefined // 模型节点没有子节点
      }))
      
      // 确保 children 数组存在
      if (!firstLeafNode.children) {
        firstLeafNode.children = []
      }
      
      // 将 testData 添加到第一个叶子节点的 children 中
      firstLeafNode.children = [...testDataNodes, ...firstLeafNode.children]
    }
    
    categoryTree.value = treeData
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
  }
}

// 将模型数据添加到分类树中
const addModelsToCategoryTree = (treeData, models) => {
  // 创建一个映射，key 是 categoryId，value 是该分类下的模型列表
  const categoryModelMap = new Map()
  
  models.forEach(model => {
    if (model.categoryId) {
      if (!categoryModelMap.has(model.categoryId)) {
        categoryModelMap.set(model.categoryId, [])
      }
      categoryModelMap.get(model.categoryId).push({
        ...model,
        id: `model_${model.id}`, // 使用特殊前缀避免与分类ID冲突
        originalModelId: model.id, // 保存原始模型ID，方便后续使用
        name: model.name,
        isModel: true, // 标记为模型节点
        children: undefined // 模型节点没有子节点
      })
    }
  })
  
  // 递归处理树节点，将模型添加到对应分类的 children 中
  const processNode = (node) => {
    const processedNode = { ...node }
    
    // 如果该分类有模型，添加到 children 中
    if (categoryModelMap.has(node.id)) {
      const models = categoryModelMap.get(node.id)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 将模型添加到 children 的开头或末尾
      processedNode.children = [...models, ...processedNode.children]
    }
    
    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map(child => {
        // 如果是模型节点，直接返回
        if (child.isModel) {
          return child
        }
        // 否则递归处理
        return processNode(child)
      })
    }
    
    return processedNode
  }
  
  return treeData.map(node => processNode(node))
}

// 加载模型列表（用于选择设备型号）
const loadModelList = async () => {
  try {
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    modelList.value = list
  } catch (error) {
    console.error('获取模型列表失败', error)
    modelList.value = []
  }
}


// 判断是否为叶子节点
const isLeafNode = (data) => {
  // 模型节点始终是叶子节点
  if (data.isModel) {
    return true
  }
  return !data.children || data.children.length === 0
}

// 找到第一个叶子节点
const findFirstLeafNode = (nodes) => {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return null
  }
  
  for (const node of nodes) {
    // 如果当前节点是叶子节点（不是模型节点，且没有子节点）
    if (!node.isModel && (!node.children || node.children.length === 0)) {
      return node
    }
    // 如果有子节点，递归查找
    if (node.children && node.children.length > 0) {
      const found = findFirstLeafNode(node.children)
      if (found) {
        return found
      }
    }
  }
  
  return null
}

// 找到第一个设备节点（isModel为true且有page数据）
const findFirstDeviceNode = (nodes) => {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return null
  }
  
  for (const node of nodes) {
    // 如果当前节点是设备节点（模型节点且有page数据）
    if (node.isModel && node.page && node.page.length > 0) {
      return node
    }
    // 如果有子节点，递归查找
    if (node.children && node.children.length > 0) {
      const found = findFirstDeviceNode(node.children)
      if (found) {
        return found
      }
    }
  }
  
  return null
}

// 新增分类
const handleAddCategory = () => {
  if (categoryDrawerRef.value) {
    categoryDrawerRef.value.open('create', undefined, currentBusinessType.value)
  }
}

// 新增子分类
const handleAddChildCategory = (row) => {
  // 计算该父节点下所有子节点的最大sort值
  let maxSort = 0
  if (row.children && row.children.length > 0) {
    const sortValues = row.children.map((child) => child.sort || 0)
    if (sortValues.length > 0) {
      maxSort = Math.max(...sortValues)
    }
  }
  // sort自增
  const nextSort = maxSort + 1
  if (categoryDrawerRef.value) {
    categoryDrawerRef.value.open('create', undefined, currentBusinessType.value, row.id ?? null, nextSort)
  }
}

// 编辑分类
const handleEditCategory = (row) => {
  if (categoryDrawerRef.value && row.id) {
    categoryDrawerRef.value.open('update', row.id, currentBusinessType.value)
  }
}

// 删除分类
const handleDeleteCategory = async (row) => {
  if (!row.id) return
  try {
    // 判断是否存在子节点
    const hasChildren = !!(row.children && row.children.length > 0)
    // 根据是否有子节点给出不同的删除提示
    const content = hasChildren
      ? '该分类存在子节点，继续删除将会同时删除其所有子节点，是否继续？'
      : undefined
    await message.delConfirm(content)
    const obj = {
      id: row.id,
      businessTypeCode: currentBusinessType.value,
      // 删除时显式传递是否级联删除
      cascade: hasChildren ? true : false
    }
    await CategoryApi.deleteCategory(obj)
    message.success('删除成功')
    await handleCategoryRefresh()
  } catch {}
}

// 分类刷新
const handleCategoryRefresh = async () => {
  await loadCategoryTree()
  // 刷新后重新选中第一个设备
  await selectFirstDevice()
}

// 选中第一个设备
const selectFirstDevice = async () => {
  await nextTick()
  if (categoryTree.value && categoryTree.value.length > 0) {
    const firstDevice = findFirstDeviceNode(categoryTree.value)
    if (firstDevice && categoryTreeRef.value) {
      // 设置树节点为当前选中
      categoryTreeRef.value.setCurrentKey(firstDevice.id)
      // 触发点击事件以显示右侧tabs
      handleCategoryNodeClick(firstDevice)
    }
  }
}

// 根据状态返回标签类型
const getStatusType = (status) => {
  if (!status) return ''
  if (status === '在线') return 'success'
  if (status === '离线') return 'info'
  if (status === '不可联动') return 'warning'
  return ''
}

// 分类节点点击
const handleCategoryNodeClick = (data) => {
  if (isLeafNode(data)) {
    selectedCategoryId.value = data.id
    selectedCategoryName.value = data.name
    selectedModelId.value = null
    
    // 如果是模型节点且有page数据，保存节点数据并显示tabs
    if (data.isModel && data.page && data.page.length > 0) {
      selectedNodeData.value = data
      activeTab.value = '0' // 重置到第一个tab
      // 初始化详细信息表单数据
      initDetailFormData()
    } else {
      selectedNodeData.value = null
    }
  }
}


// 初始化
onMounted(async () => {
  // 先加载模型列表（如果是按分类视图需要用到），再加载分类树
  await loadModelList()
  await loadCategoryTree()
  // 默认选中第一个设备
  await selectFirstDevice()
})

// 清理事件监听（事件已在模板中绑定，Vue 会自动清理）
onUnmounted(() => {
  // 事件监听器由 Vue 自动管理，无需手动清理
})
</script>

<style scoped lang="scss">
.model-manage-container {
  // padding: 16px;
  height: calc(100vh  - 70px);
  // height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;

  .main-content {
    flex: 1;
    display: flex;
    gap: 16px;
    overflow: hidden;
    min-height: 0;

    .left-panel {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      width: 320px;
      flex-shrink: 0;
    }

    .right-panel {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-width: 0;
    }

    .panel-card {
      height: 100%;
      display: flex;
      flex-direction: column;

      :deep(.el-card__body) {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .card-title {
        font-weight: 500;
        font-size: 16px;
        color: #303133;
        display: flex;
        align-items: center;
        gap: 12px;
      }
    }
  }
}

// 分类树样式
.category-tree {
  flex: 1;
  overflow-y: auto;

  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    position: relative;

    .status-tag {
      position: absolute;
      right: 100%;
      top: 50%;
      transform: translateY(-50%);
      z-index: 1;
      white-space: nowrap;
    }

    .node-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: flex;
      align-items: center;
    }

    .tree-node-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s ease;
    }

    .tree-action-btn {
      padding: 4px;
      font-size: 14px;
    }

    &:hover .tree-node-actions {
      opacity: 1;
      visibility: visible;
    }

    // 模型节点样式
    &.is-model {
      // 不设置整行背景色
      .node-label {
        color: var(--el-color-primary);
        // font-weight: 500;
        // background-color: #f0f9ff;
        border-radius: 4px;
        padding: 4px 8px;
        transition: background-color 0.2s ease;
        
        // &:hover {
        //   background-color: #e0f2fe;
        // }
      }
    }
    
    .custom-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 14px;
      height: 14px;
      margin-right: 4px;
      flex-shrink: 0;
      
      :deep(svg) {
        width: 100%;
        height: 100%;
        display: block;
      }
    }
  }
}

// 空状态样式
:deep(.el-empty) {
  padding: 40px 0;
}

// Tab样式
.content-tabs {
  height: 100%;
  display: flex;
  flex-direction: column;
  
  :deep(.el-tabs__content) {
    flex: 1;
    overflow: auto;
    padding: 16px;
  }

  .tab-content {
    height: 100%;
    min-height: 200px;
  }
}

// 详细信息表单样式
.detail-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }
  
  :deep(.el-form-item__label) {
    font-weight: 500;
    color: #606266;
  }
}
</style>