<template>
  <div class="proTableContentHeight">
    <!-- 关联关系配置抽屉 -->
    <BusinessRelationDrawer ref="relationDrawerRef" />

    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="true"
      :pageNo="queryParams.pageNo"
      :pageSize="queryParams.pageSize"
      :total="total"
      rowKey="id"
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
      @filter="handleFilter"
      @filter-reset="handleFilterReset"
    >
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          size="small"
          @click="handleRelationConfig(row)"
        >
          关联关系配置
        </el-button>
        <!-- <el-button
          link
          type="primary"
          size="small"
          @click="handleEdit(row)"
        >
          编辑
        </el-button> -->
        <el-button
          link
          type="danger"
          size="small"
          @click="handleDelete(row)"
        >
          删除
        </el-button>
      </template>
      <template #status="{ row }">
        <!-- <dict-tag :type=" DICT_TYPE.COMMON_STATUS" :value="row.status" /> -->
         <el-tag :type="row.status === 1 ? 'success' : 'danger'">{{ row.status === 1 ? '启用' : '禁用' }}</el-tag>
      </template>
    </ProTable>
  </div>
</template>

<script lang="ts" setup>
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { BusinessTypeApi } from '@/api/system/businessType'
import type { BusinessTypeRespVO } from '@/api/system/businessType'
import { DICT_TYPE } from '@/utils/dict'
import BusinessRelationDrawer from './BusinessRelationDrawer.vue'
import { ElMessageBox } from 'element-plus'
import * as MenuApi from '@/api/system/menu'
import { SystemMenuTypeEnum } from '@/utils/constants'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { useUserStoreWithOut } from '@/store/modules/user'
import { useRouter } from 'vue-router'
import { nextTick } from 'vue'

defineOptions({ name: 'DynamicBusinessConfig' })

const message = useMessage() // 消息弹窗
const { wsCache } = useCache()
const permissionStore = usePermissionStoreWithOut()
const userStore = useUserStoreWithOut()
const router = useRouter()

const loading = ref(false) // 列表的加载中
const list = ref<BusinessTypeRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const allList = ref<BusinessTypeRespVO[]>([]) // 所有数据（用于前端分页）
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  value: undefined, // 业务类型编码
  label: undefined, // 业务类型名称
  status: undefined
})

// ProTable 列配置
const columns = ref<ProColumn[]>([
  // {
  //   prop: 'id',
  //   label: 'ID',
  //   width: 80,
  //   align: 'center'
  // },
  {
    prop: 'value',
    label: '业务类型编码',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入业务类型编码'
  },
  {
    prop: 'label',
    label: '业务类型名称',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入业务类型名称'
  },
  // {
  //   prop: 'sort',
  //   label: '排序',
  //   width: 100,
  //   align: 'center'
  // },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    search: true,
    searchType: 'select',
    placeholder: '请选择状态',
    options: [
      { label: '启用', value: 1 },
      { label: '禁用', value: 0 }
    ]
  },

  {
    prop: 'remark',
    label: '备注',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'action',
    label: '操作',
    width: 150,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await BusinessTypeApi.getList()
    
    // BusinessTypeApi.getList() 返回的是 BusinessTypeRespVO[] 数组
    const dataList: BusinessTypeRespVO[] = Array.isArray(data) ? data : []
    
    // 保存所有数据
    allList.value = dataList
    
    // 应用搜索过滤
    applyFilters()
  } catch (error) {
    console.error('获取业务类型列表失败:', error)
    message.error('获取列表失败')
    allList.value = []
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

/** 应用搜索过滤 */
const applyFilters = () => {
  let filteredList = [...allList.value]
  
  // 业务类型编码过滤
  if (queryParams.value && String(queryParams.value).trim()) {
    const code = String(queryParams.value).toLowerCase().trim()
    filteredList = filteredList.filter(item => 
      String(item.value || '').toLowerCase().includes(code)
    )
  }
  
  // 业务类型名称过滤
  if (queryParams.label && String(queryParams.label).trim()) {
    const name = String(queryParams.label).trim()
    filteredList = filteredList.filter(item => 
      String(item.label || '').includes(name)
    )
  }
  
  // 状态过滤
  if (queryParams.status !== undefined && queryParams.status !== null && queryParams.status !== '') {
    filteredList = filteredList.filter(item => 
      item.status === queryParams.status
    )
  }
  
  // 计算总数
  total.value = filteredList.length
  
  // 前端分页
  const start = (queryParams.pageNo - 1) * queryParams.pageSize
  const end = start + queryParams.pageSize
  list.value = filteredList.slice(start, end)
}

/** 搜索操作 */
const handleSearch = (searchParams: Record<string, any>) => {
  // 处理搜索参数，将空字符串转换为 undefined
  const processedParams: Record<string, any> = {}
  Object.keys(searchParams).forEach(key => {
    const value = searchParams[key]
    // 将空字符串、null、undefined 统一处理为 undefined
    processedParams[key] = value === '' || value === null ? undefined : value
  })
  Object.assign(queryParams, processedParams)
  queryParams.pageNo = 1
  // 重新获取数据（刷新按钮也会触发此事件，所以需要重新请求接口）
  getList()
}

/** 重置操作 */
const handleReset = () => {
  queryParams.value = undefined
  queryParams.label = undefined
  queryParams.status = undefined
  queryParams.pageNo = 1
  applyFilters()
}

/** 分页变化 */
const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  applyFilters()
}

/** 每页数量变化 */
const handlePageSizeChange = (size: number) => {
  queryParams.pageSize = size
  queryParams.pageNo = 1
  applyFilters()
}

/** 新增操作 */
const handleAdd = () => {
  router.push('/dynamicBusiness/dynamicBusinessMain')
}

/** 编辑操作 */
const handleEdit = (_row: any) => {
  // TODO: 打开编辑对话框
  message.info('编辑功能待实现')
}

/** 删除操作 */
const handleDelete = async (row: BusinessTypeRespVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除业务类型 "${row.label}" 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const dictValue = row.value // 业务类型编码，例如：region, equipment 等
    
    // 1. 查找并删除对应的菜单和目录
    try {
      // 获取菜单列表
      const menuList = await MenuApi.getMenuList({})
      const menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      
      // 查找业务目录：path = `/${dictValue}`，parentId = 0，type = DIR
      const businessDirPath = `/${dictValue}`
      const businessDir = menus.find((menu: any) => 
        menu.path === businessDirPath && 
        menu.type === SystemMenuTypeEnum.DIR &&
        menu.parentId === 0
      )
      
      // 如果找到业务目录，查找该目录下的所有子菜单
      if (businessDir) {
        // 查找目录下的所有子菜单（parentId = 业务目录ID）
        const childMenus = menus.filter((menu: any) => 
          menu.parentId === businessDir.id
        )
        
        // 先删除所有子菜单
        if (childMenus.length > 0) {
          for (const childMenu of childMenus) {
            try {
              await MenuApi.deleteMenu(childMenu.id)
              console.log('子菜单删除成功:', childMenu.id, childMenu.name)
            } catch (error: any) {
              console.warn('删除子菜单失败:', childMenu.id, error)
              // 继续删除其他子菜单，不阻止后续流程
            }
          }
        }
        
        // 再删除业务目录（父目录）
        try {
          await MenuApi.deleteMenu(businessDir.id)
          console.log('业务目录删除成功:', businessDir.id)
        } catch (error: any) {
          console.warn('删除业务目录失败:', error)
          // 不阻止后续流程，继续删除业务类型
        }
      }
    } catch (error: any) {
      console.warn('查找或删除菜单/目录时出错:', error)
      // 不阻止后续流程，继续删除业务类型
    }
    
    // 2. 删除业务类型
    await BusinessTypeApi.delete(row.id)
    
    // 3. 刷新菜单
    try {
      // 删除菜单缓存
      wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
      wsCache.delete(CACHE_KEY.USER)
      
      // 重新获取用户信息（会更新菜单）
      await userStore.setUserInfoAction()
      
      // 等待一小段时间，确保数据更新完成
      await new Promise(resolve => setTimeout(resolve, 300))
      
      // 重新生成路由
      await permissionStore.generateRoutes()
      
      // 等待 Vue 更新完成
      await nextTick()
      
      // 动态添加路由
      const routes = permissionStore.getAddRouters
      routes.forEach((route) => {
        router.addRoute(route as any)
      })
      
      // 再次等待，确保路由注册完成
      await nextTick()
    } catch (error: any) {
      console.warn('刷新菜单时出错:', error)
      // 即使刷新菜单失败，也提示删除成功
    }
    
    message.success('删除成功')
    
    // 4. 刷新列表
    await getList()
  } catch (error: any) {
    // 用户取消删除时不显示错误
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      message.error(error?.message || '删除失败')
    }
  }
}

/** 筛选操作 */
const handleFilter = (filterParams: Record<string, any>) => {
  Object.assign(queryParams, filterParams)
  queryParams.pageNo = 1
  applyFilters()
}

/** 筛选重置操作 */
const handleFilterReset = () => {
  queryParams.pageNo = 1
  applyFilters()
}

/** 关联关系配置 */
const relationDrawerRef = ref()
const handleRelationConfig = (row: BusinessTypeRespVO) => {
  relationDrawerRef.value?.open(row)
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>

