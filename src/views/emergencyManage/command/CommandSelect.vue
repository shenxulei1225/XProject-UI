<template>
  <el-drawer
    v-model="drawerVisible"
    title="添加指令"
    direction="rtl"
    size="60%"
    class="command-selector-drawer"
    :before-close="handleClose"
  >
    <div class="command-selector-content" v-loading="loading">
      <!-- 左侧：指令列表（按分类） -->
      <div class="selector-left">
        <div class="list-header">
          <h4>指令列表</h4>
          <div class="header-actions">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索指令..."
              clearable
              size="small"
              style="flex: 1; min-width: 50px;"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
            <el-button
              type="primary"
              size="small"
              @click="handleQuickAdd"
              style="white-space: nowrap;"
            >
              <el-icon><Plus /></el-icon>
              <!-- <span>新增</span> -->
            </el-button>
          </div>
        </div>
        <div class="command-list">
          <!-- 分类分组 -->
          <div
            v-for="category in filteredCategories"
            :key="category.value"
            class="category-section"
          >
            <div class="category-header" @click="toggleCategory(category.value)">
              <el-icon class="category-icon" :class="{ rotated: expandedCategories.includes(category.value) }">
                <ArrowRight />
              </el-icon>
              <span class="category-title">{{ category.label }}</span>
              <span class="category-count">({{ getCategoryCommandCount(category.value) }})</span>
            </div>
            <div
              v-show="expandedCategories.includes(category.value)"
              class="command-items"
            >
              <div
                v-for="command in getCommandsByCategory(category.value)"
                :key="command.id"
                class="command-item"
                :class="{ selected: isSelected(command.id) }"
                @click="toggleCommand(command)"
              >
                <div class="command-info">
                  <div class="command-name">{{ command.name }}</div>
                  <div class="command-desc" v-if="command.contentTemplate">
                    {{ truncateText(command.contentTemplate, 30) }}
                  </div>
                </div>
                <el-icon class="add-icon">
                  <Plus v-if="!isSelected(command.id)" />
                  <Check v-else />
                </el-icon>
              </div>
              <div v-if="getCommandsByCategory(category.value).length === 0" class="empty-commands">
                暂无指令
              </div>
            </div>
          </div>
          
          <!-- 无分类数据时的提示 -->
          <div v-if="filteredCategories.length === 0" class="empty-categories">
            <el-empty description="暂无指令分类" :image-size="80" />
          </div>
        </div>
      </div>

      <!-- 右侧：已选指令列表 -->
      <div class="selector-right">
        <div class="selected-header">
          <h4>已选指令</h4>
          <span class="selected-count">已选 {{ selectedCommands.length }} 项</span>
          <el-button
            v-if="selectedCommands.length > 0"
            link
            type="danger"
            size="small"
            @click="clearAll"
          >
            清空
          </el-button>
        </div>
        <div class="selected-list">
          <div
            v-for="(command, index) in selectedCommands"
            :key="command.id"
            class="selected-item"
          >
            <div class="selected-info">
              <div class="selected-name">
                <el-tag size="small" type="primary" class="category-tag">
                  {{ getCategoryLabel(command.category) }}
                </el-tag>
                {{ command.name }}
              </div>
              <div class="selected-desc" v-if="command.contentTemplate">
                {{ truncateText(command.contentTemplate, 40) }}
              </div>
            </div>
            <div class="selected-actions">
              <el-button
                link
                type="danger"
                size="small"
                @click="removeCommand(index)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
          
          <div v-if="selectedCommands.length === 0" class="empty-selected">
            <el-empty description="暂未选择指令，请在左侧选择指令" :image-size="100" />
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <el-button @click="drawerVisible = false">取 消</el-button>
        <el-button
          type="primary"
          @click="confirmSelection"
          :disabled="selectedCommands.length === 0"
        >
          确 定 ({{ selectedCommands.length }})
        </el-button>
      </div>
    </template>
  </el-drawer>
  
  <!-- 新增指令抽屉 -->
  <CommandDrawer ref="commandDrawerRef" @success="handleAddSuccess" />
</template>

<script setup lang="ts">
import { ref, computed, watch, provide, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Plus, Check, Delete, ArrowRight } from '@element-plus/icons-vue'
import { getStrDictOptions, DICT_TYPE } from '@/utils/dict'
import { getCommandTemplateListByCategory } from '@/api/emergency/command'
import * as CategoryApi from '@/api/system/category'
import { handleTree } from '@/utils/tree'
import CommandDrawer from '@/views/emergencyManage/command/CommandDrawer.vue'

// 定义事件
const emit = defineEmits<{
  (e: 'confirm', commands: any[]): void
}>()

// 定义 props
const props = defineProps<{
  planCategoryId?: number | string // 预案分类ID，用于快速添加时作为适用场景
}>()

// 抽屉可见性
const drawerVisible = ref(false)

// 加载状态
const loading = ref(false)

// 搜索关键词
const searchKeyword = ref('')

// 指令分类选项
const categoryOptions = ref(getStrDictOptions(DICT_TYPE.COMMAND_CATEGORY))

// 所有指令列表（按分类存储）
const commandsByCategoryMap = ref<Record<string, any[]>>({})

// 已展开的分类
const expandedCategories = ref<string[]>([])

// 已选择的指令
const selectedCommands = ref<any[]>([])

// 新增指令抽屉引用
const commandDrawerRef = ref<InstanceType<typeof CommandDrawer> | null>(null)

// 预案分类树选项（用于适用场景）
const planCategoryTreeOptions = ref<any[]>([])

/** 获取预案分类树数据（使用业务分类 businessTypeCode = 'emergency_event'） */
const getPlanCategoryTreeOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: 'emergency_event' })
    // 如果返回的是树形数据，直接使用；否则使用 handleTree 转换
    let treeData: any[] = []
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      treeData = data
    } else {
      const list = (data as any)?.list || data || []
      treeData = handleTree(list, 'id', 'parentId', 'children')
    }
    planCategoryTreeOptions.value = treeData
  } catch (error) {
    console.error('获取预案分类树数据失败:', error)
    planCategoryTreeOptions.value = []
  }
}

// 通过 provide 提供给子组件
provide('planCategoryTreeOptions', planCategoryTreeOptions)

// 过滤后的分类（根据搜索关键词）
const filteredCategories = computed(() => {
  if (!searchKeyword.value) {
    return categoryOptions.value
  }
  // 如果有关键词，只显示包含匹配指令的分类
  return categoryOptions.value.filter(category => {
    const commands = commandsByCategoryMap.value[category.value] || []
    return commands.some((cmd: any) => 
      cmd.name?.toLowerCase().includes(searchKeyword.value.toLowerCase()) ||
      cmd.contentTemplate?.toLowerCase().includes(searchKeyword.value.toLowerCase())
    )
  })
})

// 获取指定分类的指令列表
const getCommandsByCategory = (categoryValue: string) => {
  let commands = commandsByCategoryMap.value[categoryValue] || []
  
  // 如果有搜索关键词，进行过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    commands = commands.filter((cmd: any) =>
      cmd.name?.toLowerCase().includes(keyword) ||
      cmd.contentTemplate?.toLowerCase().includes(keyword)
    )
  }
  
  return commands
}

// 获取分类下的指令数量
const getCategoryCommandCount = (categoryValue: string) => {
  return getCommandsByCategory(categoryValue).length
}

// 获取分类标签
const getCategoryLabel = (categoryValue: string) => {
  const category = categoryOptions.value.find(cat => cat.value === categoryValue)
  return category?.label || categoryValue
}

// 切换分类展开/收起
const toggleCategory = (categoryValue: string) => {
  const index = expandedCategories.value.indexOf(categoryValue)
  if (index > -1) {
    expandedCategories.value.splice(index, 1)
  } else {
    expandedCategories.value.push(categoryValue)
  }
}

// 判断指令是否已选择
const isSelected = (commandId: number) => {
  return selectedCommands.value.some(cmd => cmd.id === commandId)
}

// 切换指令选择状态
const toggleCommand = (command: any) => {
  const index = selectedCommands.value.findIndex(cmd => cmd.id === command.id)
  if (index > -1) {
    // 已选择，则移除
    selectedCommands.value.splice(index, 1)
  } else {
    // 未选择，则添加
    selectedCommands.value.push({ ...command })
  }
}

// 移除已选指令
const removeCommand = (index: number) => {
  selectedCommands.value.splice(index, 1)
}

// 清空所有已选指令
const clearAll = () => {
  selectedCommands.value = []
}

// 截断文本
const truncateText = (text: string, maxLength: number) => {
  if (!text) return ''
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

// 加载指令列表
const loadCommands = async () => {
  loading.value = true
  try {
    // 初始化分类映射
    commandsByCategoryMap.value = {}
    
    // 为每个分类加载指令
    const promises = categoryOptions.value.map(async (category) => {
      try {
        const params = { category: category.value, status: 1 } // status: 1 表示启用状态
        const data = await getCommandTemplateListByCategory(params)
        commandsByCategoryMap.value[category.value] = Array.isArray(data) ? data : (data?.list || [])
      } catch (error) {
        console.error(`加载分类 ${category.label} 的指令失败:`, error)
        commandsByCategoryMap.value[category.value] = []
      }
    })
    
    await Promise.all(promises)
    
    // 默认展开所有有数据的分类
    expandedCategories.value = categoryOptions.value
      .filter(cat => (commandsByCategoryMap.value[cat.value] || []).length > 0)
      .map(cat => cat.value)
  } catch (error) {
    console.error('加载指令列表失败:', error)
    ElMessage.error('加载指令列表失败')
  } finally {
    loading.value = false
  }
}

// 确认选择
const confirmSelection = () => {
  if (selectedCommands.value.length === 0) {
    ElMessage.warning('请至少选择一个指令')
    return
  }
  
  emit('confirm', [...selectedCommands.value])
  drawerVisible.value = false
}

// 关闭前处理
const handleClose = (done: () => void) => {
  done()
  // 清空已选指令（可选，根据需求决定是否保留）
  // selectedCommands.value = []
}

// 打开选择器
const openSelector = async (initialCommands?: any[]) => {
  drawerVisible.value = true
  // 初始化已选指令
  if (initialCommands && Array.isArray(initialCommands)) {
    selectedCommands.value = [...initialCommands]
  } else {
    selectedCommands.value = []
  }
  // 加载预案分类树数据（如果还没有加载）
  if (planCategoryTreeOptions.value.length === 0) {
    await getPlanCategoryTreeOptions()
  }
  // 加载指令列表
  loadCommands()
}

// 监听搜索关键词变化，自动展开有匹配项的分类
watch(searchKeyword, (newVal) => {
  if (newVal) {
    // 搜索时展开所有有匹配项的分类
    expandedCategories.value = filteredCategories.value
      .filter(cat => getCategoryCommandCount(cat.value) > 0)
      .map(cat => cat.value)
  }
})

// 快速新增指令
const handleQuickAdd = () => {
  // 如果有预案分类ID，将其作为适用场景参数传入
  const initialData: any = {}
  if (props.planCategoryId) {
    // 将预案分类ID转换为数组格式（因为适用场景是多选）
    initialData.applicableScenarios = Array.isArray(props.planCategoryId) 
      ? props.planCategoryId 
      : [props.planCategoryId]
  }
  commandDrawerRef.value?.open('create', undefined, initialData)
}

// 新增指令成功回调
const handleAddSuccess = () => {
  // 刷新指令列表
  loadCommands()
}

// 组件挂载时加载预案分类树数据
onMounted(() => {
  getPlanCategoryTreeOptions()
})

// 暴露方法
defineExpose({
  openSelector
})
</script>

<style scoped lang="scss">
.command-selector-drawer {
  .command-selector-content {
    display: flex;
    height: calc(100vh - 120px);
    gap: 12px;
    padding: 0;
  }

  .selector-left {
    flex: 1;
    display: flex;
    flex-direction: column;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    background: #fff;
    overflow: hidden;

    .list-header {
      padding: 12px 16px;
      border-bottom: 1px solid #dcdfe6;
      background: #fafafa;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: nowrap;
      min-width: 0;
      overflow: hidden;

      h4 {
        margin: 0;
        font-size: 15px;
        font-weight: 500;
        color: #303133;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
        flex-wrap: nowrap;
        min-width: 0;
        flex: 1;
        justify-content: flex-end;

        :deep(.el-input) {
          flex: 1;
          min-width: 50px;
          
          .el-input__wrapper {
            white-space: nowrap;
          }
        }

        :deep(.el-button) {
          white-space: nowrap;
          flex-shrink: 0;
          
          .el-icon {
            flex-shrink: 0;
          }
        }
      }
    }

    .command-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px;

      .category-section {
        margin-bottom: 4px;

        .category-header {
          padding: 10px 12px;
          background: #f5f7fa;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          user-select: none;
          border-radius: 4px;
          margin-bottom: 4px;

          &:hover {
            background: #ebedf0;
          }

          .category-icon {
            transition: transform 0.2s;
            color: #606266;
            font-size: 12px;

            &.rotated {
              transform: rotate(90deg);
            }
          }

          .category-title {
            font-size: 14px;
            font-weight: 500;
            color: #303133;
            flex: 1;
          }

          .category-count {
            font-size: 12px;
            color: #909399;
          }
        }

        .command-items {
          padding-left: 20px;

          .command-item {
            padding: 10px 12px;
            margin-bottom: 4px;
            border: 1px solid #ebeef5;
            border-radius: 4px;
            background: #fff;
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            transition: border-color 0.2s;

            &:hover {
              border-color:  var(--el-color-primary);
            }

            &.selected {
              border-color:  var(--el-color-primary);
              background: #ecf5ff;

              .add-icon {
                color:  var(--el-color-primary);
              }
            }

            &:last-child {
              margin-bottom: 0;
            }

            .command-info {
              flex: 1;
              min-width: 0;

              .command-name {
                font-size: 14px;
                color: #303133;
                margin-bottom: 4px;
                word-break: break-word;
              }

              .command-desc {
                font-size: 12px;
                color: #909399;
                line-height: 1.4;
                word-break: break-word;
              }
            }

            .add-icon {
              flex-shrink: 0;
              margin-left: 12px;
              font-size: 16px;
              color: #c0c4cc;
            }
          }

          .empty-commands {
            padding: 16px;
            text-align: center;
            color: #909399;
            font-size: 12px;
          }
        }
      }

      .empty-categories {
        padding: 40px 20px;
        display: flex;
        justify-content: center;
        align-items: center;
      }
    }
  }

  .selector-right {
    flex: 1;
    display: flex;
    flex-direction: column;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    background: #fff;
    overflow: hidden;

    .selected-header {
      padding: 12px 16px;
      border-bottom: 1px solid #dcdfe6;
      background: #fafafa;
      display: flex;
      justify-content: space-between;
      align-items: center;

      h4 {
        margin: 0;
        font-size: 15px;
        font-weight: 500;
        color: #303133;
      }

      .selected-count {
        font-size: 13px;
        color: #606266;
        margin-right: 12px;
      }
    }

    .selected-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px;

      .selected-item {
        padding: 10px 12px;
        margin-bottom: 4px;
        border: 1px solid #ebeef5;
        border-radius: 4px;
        background: #fff;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        transition: border-color 0.2s;

        &:hover {
          border-color:  var(--el-color-primary);
        }

        &:last-child {
          margin-bottom: 0;
        }

        .selected-info {
          flex: 1;
          min-width: 0;

          .selected-name {
            font-size: 14px;
            color: #303133;
            margin-bottom: 4px;
            display: flex;
            align-items: center;
            gap: 8px;
            word-break: break-word;

            .category-tag {
              flex-shrink: 0;
              font-size: 11px;
            }
          }

          .selected-desc {
            font-size: 12px;
            color: #909399;
            line-height: 1.4;
            word-break: break-word;
          }
        }

        .selected-actions {
          flex-shrink: 0;
          margin-left: 12px;
        }
      }

      .empty-selected {
        padding: 60px 20px;
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 200px;
      }
    }
  }

  .drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 20px;
    border-top: 1px solid #dcdfe6;
  }
}

// 滚动条样式
.command-selector-content {
  .selector-left .command-list::-webkit-scrollbar,
  .selector-right .selected-list::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  .selector-left .command-list::-webkit-scrollbar-thumb,
  .selector-right .selected-list::-webkit-scrollbar-thumb {
    background-color: #c0c4cc;
    border-radius: 3px;
  }

  .selector-left .command-list::-webkit-scrollbar-track,
  .selector-right .selected-list::-webkit-scrollbar-track {
    background-color: #f5f7fa;
  }
}
</style>