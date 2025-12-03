<template>
  <div class="dept-tree-container">
    <!-- 搜索框固定不动 -->
    <div class="search-container">
      <el-input v-model="deptName" class="mb-20px" clearable placeholder="请输入部门名称">
        <template #prefix>
          <Icon icon="ep:search" />
        </template>
      </el-input>
    </div>

    <!-- 树形组件区域可滚动 -->
    <div class="tree-container">
      <el-tree
        ref="treeRef"
        :data="deptList"
        :expand-on-click-node="false"
        :filter-node-method="filterNode"
        :props="treeProps"
        :default-expand-all="false"
        highlight-current
        node-key="id"
        @node-click="handleNodeClick"
      >
        <template #default="{ data }">
          <span class="tree-node">
            <span>{{ data.name }}</span>
            <span v-if="data.children && data.children.length > 0" class="children-count">
              ( {{ data.children.length }} )
            </span>
          </span>
        </template>
      </el-tree>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ElTree } from 'element-plus'
import * as DeptApi from '@/api/system/dept'
import { defaultProps, handleTree } from '@/utils/tree'
import { mockDeptApiResponse } from './mockData'

defineOptions({ name: 'SystemUserDeptTree' })

const deptName = ref('')
const deptList = ref<Tree[]>([]) // 树形结构
const treeRef = ref<InstanceType<typeof ElTree>>()

// 定义事件
const emits = defineEmits(['node-click', 'dept-children-updated'])
/** 获得部门树 */
const getTree = async () => {
  // const res = await DeptApi.getSimpleDeptList()

  deptList.value = []
  deptList.value.push(...handleTree(mockDeptApiResponse.data))
  // console.log("res",res);

  // deptList.value.push(...handleTree(res))

  emits('dept-children-updated', deptList.value)
}

/** 基于名字过滤 */
const filterNode = (name: string, data: Tree) => {
  if (!name) return true
  return data.name.includes(name)
}

/** 处理部门被点击 */
let currentNode: any = {}
const handleNodeClick = async (row: { [key: string]: any }, treeNode: any) => {
  // 判断选中状态
  if (currentNode && currentNode.name === row.name) {
    treeNode.checked = !treeNode.checked
  } else {
    treeNode.checked = true
  }
  if (treeNode.checked) {
    // 选中
    currentNode = row
    emits('node-click', row)
  } else {
    // 取消选中
    treeRef.value!.setCurrentKey(undefined)
    emits('node-click', undefined)
    currentNode = null
  }
}

/** 监听deptName */
watch(deptName, (val) => {
  treeRef.value!.filter(val)
})

/** 初始化 */
onMounted(async () => {
  await getTree()
})
</script>

<style scoped>
.dept-tree-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 170px;
}

/* 搜索框区域 - 固定高度，不滚动 */
.search-container {
  flex-shrink: 0; /* 防止被压缩 */
}

/* 树形组件区域 - 可滚动 */
.tree-container {
  flex: 1; /* 占据剩余空间 */
  overflow-y: auto; /* 垂直滚动 */
  min-height: 0; /* flex 布局中需要这个才能正常滚动 */

  /* 隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
}

.tree-container::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
}

/* 可选：优雅的滚动条（悬停时显示） */
.tree-container.elegant-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}

.tree-container.elegant-scrollbar:hover {
  scrollbar-color: #c1c1c1 transparent;
}

.tree-container.elegant-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.tree-container.elegant-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.tree-container.elegant-scrollbar::-webkit-scrollbar-thumb {
  background-color: transparent;
  border-radius: 3px;
}

.tree-container.elegant-scrollbar:hover::-webkit-scrollbar-thumb {
  background-color: #c1c1c1;
}

/* 树节点样式 */
.tree-node {
  display: flex;
  align-items: center;
  width: 100%;
}

.children-count {
  font-size: 12px;
  color: #909399;
  margin-left: 4px;
}

/* 响应式调整 */
@media screen and (max-width: 768px) {
  .tree-container {
    max-height: 300px; /* 移动端限制最大高度 */
  }
}
</style>
