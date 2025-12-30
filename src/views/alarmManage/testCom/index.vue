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
      <template #position="{ row }">
        {{ getPositionName(row.position) }}
      </template>
    </ProTable>
  </div>
  <FormConfig ref="formConfigRef" @save="handleConfigSave" :initial-config="initialConfig" />
</template>
<script setup>
import { computed } from 'vue'
import { ElMessageBox } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import { tableData, treeData } from './mockData'

const treeNodeProps = {
  children: 'children',
  label: 'name',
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

// FormConfig 组件引用
const formConfigRef = ref(null)
// 处理新增按钮点击
const handleAdd = () => {
  if (formConfigRef.value) {
    formConfigRef.value.openDrawer()
  }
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
  return findNodeById(treeData, positionId) || `未知位置(${positionId})`
}

// 生成位置选项
const positionOptions = computed(() => extractTreeNodes(treeData))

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
</script>