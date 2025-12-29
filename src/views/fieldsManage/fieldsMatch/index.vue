<template>
  <div class="proTableContentHeight">
    <ProTable 
      :columns="tableColumns" 
      :data="tableData" 
      :treeData="treeData" 
      :treeNodeProps="treeNodeProps" 
      :treeDefaultExpandAll="true"
      row-key="id"
      :treeNodeKey="'id'"
      @row-drop-to-tree="handleRowDropToTree"
      @tree-node-reorder="handleTreeNodeReorder"
      @add="handleAdd"
    >
      <!-- 左侧树上方：业务类型字典切换 -->
      <template #left-panel-top>
        <div class="business-type-filter">
          <div class="filter-title">
            <!-- <div>业务类型</div> -->

            <el-select v-model="currentBusinessType" placeholder="请选择" @change="handleBusinessTypeChange">
              <el-option
                v-for="item in businessTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
        </div>
      </template>
      <template #position="{ row }">
        {{ getPositionName(row.position) }}
      </template>
      <!-- 自定义树节点：在叶子节点上添加新增模型按钮 -->
      <template #tree-node="{ node, data }">
        <div class="tree-node-wrapper">
          <span class="tree-node-label">{{ node.label }}</span>
          <el-button
            v-if="isLeafNode(node, data)"
            type="primary"
            size="small"
            link
            class="add-model-btn"
            @click.stop="handleAddModel(data)"
          >
            新增模型
          </el-button>
        </div>
      </template>
    </ProTable>
  </div>
  <FormConfig ref="formConfigRef" @save="handleConfigSave" :initial-config="initialConfig" />
  <BusinessModelDrawer
    ref="businessModelDrawerRef"
    :business-type-options="businessTypeOptions"
    :default-business-type-code="currentBusinessType"
    @success="handleModelCreateSuccess"
  />
</template>
<script setup>
import { computed, ref, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import * as CategoryApi from '@/api/system/category'
import { getDictDataPage } from '@/api/system/dict/dict.data'
import FormConfig from '@/components/FormConfig/index.vue'
import BusinessModelDrawer from './BusinessModelDrawer.vue'

// FormConfig 组件引用
const formConfigRef = ref(null)
// BusinessModelDrawer 组件引用
const businessModelDrawerRef = ref(null)

// 初始配置
const initialConfig = ref({
  title: '字段匹配配置',
  fields: [],
  submitText: '保存',
  cancelText: '取消',
})

const treeNodeProps = {
  children: 'children',
  label: 'name',
}

// 右侧列表数据暂时为空
const tableData = ref([])

// 左侧树数据
const treeData = ref([])

// 业务类型字典列表
const businessTypeOptions = ref([])
// 当前选中的业务类型编码
const currentBusinessType = ref(null)

// 加载业务类型字典：/system/dict-data/page?pageNo=1&pageSize=10&label=&dictType=business_type
const loadBusinessTypes = async () => {
  try {
    const params = {
      pageNo: 1,
      pageSize: 10,
      label: '',
      dictType: 'business_type'
    }
    const res = await getDictDataPage(params)
    const records =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []
    businessTypeOptions.value = records.map((item) => ({
      label: item.label,
      value: item.value
    }))
    if (businessTypeOptions.value.length && !currentBusinessType.value) {
      currentBusinessType.value = businessTypeOptions.value[0].value
    }
  } catch (error) {
    console.error('获取业务类型字典失败', error)
    businessTypeOptions.value = []
  }
}

// 加载分类树：/system/category/tree?pageNo=1&pageSize=10&businessTypeCode=xxx
const loadCategoryTree = async () => {
  if (!currentBusinessType.value) return
  try {
    const params = {
      pageNo: 1,
      pageSize: 10,
      businessTypeCode: currentBusinessType.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []
    treeData.value = list
  } catch (error) {
    console.error('获取分类树失败', error)
    treeData.value = []
  }
}

// 点击业务类型切换树数据
const handleBusinessTypeChange = async (value) => {
  console.log('点击业务类型切换树数据:', value)
  // v-model 已经自动更新了 currentBusinessType.value，所以直接加载树数据
  await loadCategoryTree()
}

// 递归提取树中所有节点作为位置选项
const extractTreeNodes = (nodes, result = []) => {
  nodes.forEach(node => {
    result.push({
      label: node.name,
      value: node.id
    })
    if (node.children && node.children.length > 0) {
      extractTreeNodes(node.children, result)
    }
  })
  return result
}

// 根据ID查找节点名称
const findNodeById = (nodes, id) => {
  for (const node of nodes) {
    if (node.id === id) {
      return node.name
    }
    if (node.children) {
      const found = findNodeById(node.children, id)
      if (found) return found
    }
  }
  return ''
}

// 获取位置名称
const getPositionName = (positionId) => {
  return findNodeById(treeData.value, positionId) || `未知位置(${positionId})`
}

// 生成位置选项
const positionOptions = computed(() => extractTreeNodes(treeData.value || []))

// 处理表格行拖拽到树节点的事件
const handleRowDropToTree = (rowData, treeNodeData, treeNode) => {
  console.log('表格行拖拽到树节点:', {
    rowData,
    treeNodeData,
    treeNode
  })
  let str = `确认将${rowData.name}放置到${treeNodeData.name}吗？`
  ElMessageBox.confirm(str, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    console.log('确定')
    // TODO: 实现表格行数据更新逻辑
  }).catch(() => {
    console.log('取消')
  })
}

// 处理树节点之间排序的事件
const handleTreeNodeReorder = (draggedNodeData, draggedNode, targetNodeData, targetNode, position) => {
  console.log('树节点排序:', {
    draggedNodeData,
    draggedNode,
    targetNodeData,
    targetNode,
    position
  })
  
  // 根据位置类型显示不同的提示信息
  let positionText = ''
  if (position === 'before') {
    positionText = `之前（同级前面）`
  } else if (position === 'after') {
    positionText = `之后（同级后面）`
  } else if (position === 'inside') {
    positionText = `下级（作为子节点）`
  }
  
  let str = `确认将"${draggedNodeData.name}"移动到"${targetNodeData.name}"的${positionText}吗？`
  ElMessageBox.confirm(str, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    console.log('确定排序', {
      position,
      draggedNode: draggedNodeData.name,
      targetNode: targetNodeData.name
    })
    // TODO: 实现树节点排序逻辑
    // 根据 position 参数更新 treeData：
    // - 'before': 将 draggedNodeData 插入到 targetNodeData 同级的前面
    // - 'after': 将 draggedNodeData 插入到 targetNodeData 同级的后面
    // - 'inside': 将 draggedNodeData 作为 targetNodeData 的子节点
  }).catch(() => {
    console.log('取消排序')
  })
}

const tableColumns = computed(() => [

  {
    prop: 'name',
    label: '名称',
    minWidth: 120,
    search: true,
    searchType: 'input',
    placeholder: '请输入名称'
  },

  {
    prop: 'position',
    label: '位置',
    width: 150,
    search: true,
    searchType: 'select',
    options: positionOptions.value
  },
  {
    prop: 'createTime',
    label: '创建时间',
    width: 150,
    align: 'center'
  },
  {
    prop: 'remark1',
    label: '备注',
    minWidth: 80,
    showOverflowTooltip: true
  },
  {
    label: '操作',
    prop: 'action',
    width: 100,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

// 处理新增按钮点击
const handleAdd = () => {
  if (formConfigRef.value) {
    formConfigRef.value.openDrawer()
  }
}

// 处理配置保存
const handleConfigSave = (config) => {
  console.log('配置已保存:', config)
  // TODO: 实现保存逻辑，可以调用接口保存配置
  // 保存后可以刷新表格数据
  // loadTableData()
}

// 判断是否为叶子节点
const isLeafNode = (node, data) => {
  // 检查 node 的 childNodes 和 data 的 children
  const hasChildNodes = node.childNodes && node.childNodes.length > 0
  const hasChildren = data.children && data.children.length > 0
  return !hasChildNodes && !hasChildren
}

// 处理新增模型按钮点击
const handleAddModel = (nodeData) => {
  if (businessModelDrawerRef.value) {
    businessModelDrawerRef.value.open(currentBusinessType.value)
  }
}

// 处理模型创建成功
const handleModelCreateSuccess = () => {
  console.log('模型创建成功')
  // TODO: 可以在这里刷新相关数据
}

// 初始化：先加载业务类型，再根据业务类型加载分类树
onMounted(async () => {
  await loadBusinessTypes()
  await loadCategoryTree()
})
</script>

<style scoped lang="scss">
.business-type-filter {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
}

.filter-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 500;
  color: #333;
  font-size: 13px;
}

.business-type-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.business-type-item {
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  background: #f7f8fa;
  color: #3c3c3c;
  font-size: 12px;
  transition: all 0.15s ease-in-out;
}

.business-type-item:hover {
  background: #eef1f6;
  color: #2f7ae5;
}

.business-type-item.is-active {
  background: #e6f0ff;
  color: #2f7ae5;
  font-weight: 500;
}

.tree-node-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 8px;
  
  .tree-node-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  .add-model-btn {
    flex-shrink: 0;
    padding: 0 4px;
    font-size: 12px;
  }
}
</style>