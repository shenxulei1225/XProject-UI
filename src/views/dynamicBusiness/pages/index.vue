<template>
  <div class="pages-management">
    <div class="page-header">
      <el-button
        type="primary"
        @click="handleBack"
        style="margin-right: 16px;"
      >
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <h2>{{ businessInfo?.name || '页面配置' }} - 页面配置</h2>
      <div class="header-actions">
       
      </div>
    </div>

    <div class="page-content" v-loading="loading">
      <!-- 业务设置 -->
        <el-card class="business-settings-card" style="margin-bottom: 20px;">
          <template #header>
            <span>业务设置
              <span style="font-size: 12px; color: #909399; margin-left: 10px;">在此修改当前业务的基础信息，包括名称和图标。</span>
            </span>
          </template>
        <el-form :model="businessForm" label-width="100px">
          <el-form-item label="业务名称">
            <el-input
              v-model="businessForm.name"
              placeholder="请输入业务名称"
              style="width: 300px;"
            />
          </el-form-item>
          <el-form-item label="业务图标">
            <IconSelect v-model="businessForm.icon" clearable style="width: 300px;" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSaveSettings">
              保存设置
            </el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 功能页面列表 -->
      <el-card class="pages-list-card">
        <template #header>
          <span>功能页面列表</span>
          <el-button
          type="primary"
          @click="handleAddPage"
          :disabled="!businessInfo?.menuId"
          style="margin-left: 16px;"
        >
          <el-icon><Plus /></el-icon>
          添加页面
        </el-button>
        </template>
        <el-table
          :data="pageList"
          style="width: 100%"
          v-loading="loading"
        >
          <el-table-column prop="name" label="页面名称" width="200" />
          <el-table-column prop="pattern" label="模式" width="100">
            <template #default="{ row }">
              <el-tag size="small">{{ row.pattern || '未知' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" width="180" />
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                link
                @click="handleEditPage(row)"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                link
                :loading="deletingPage"
                @click="handleDeletePage(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-empty
          v-if="!loading && pageList.length === 0"
          description="暂无页面配置"
          style="padding: 40px 0;"
        />
      </el-card>

      <!-- 危险操作 -->
      <el-card class="danger-zone-card" style="margin-top: 20px;">
        <template #header>
          <span style="color: #f56c6c;">危险操作</span>
        </template>
        <div class="danger-zone-content">
          <p class="danger-warning">
            警告：删除业务将同时删除所有功能页面和菜单
          </p>
          <el-button
            type="danger"
            :loading="deletingBusiness"
            @click="handleDeleteBusiness"
            :disabled="!businessInfo"
          >
            删除业务
          </el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { IconSelect } from '@/components/Icon'
import { usePageManage } from './hooks/usePageManage'
import type { BusinessPortalUpdateReqVO } from '@/api/system/businessPortal'
import { useUserStoreWithOut } from '@/store/modules/user'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'

// 页面信息类型定义
interface PageInfo {
  id: number
  name: string
  path: string
  menuId: number
  pageConfigId?: number
  pattern?: string
  createTime?: string
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStoreWithOut()
const permissionStore = usePermissionStoreWithOut()

const { loading, businessInfo, pageList, loadBusinessPages, deletePage, deleteBusinessType, updateBusinessSettings } = usePageManage()

// 删除操作的加载状态
const deletingPage = ref(false)
const deletingBusiness = ref(false)

const businessForm = ref({
  name: '',
  icon: ''
})

/**
 * 返回业务管理Portal页面
 */
const handleBack = () => {
  router.push('/dynamicBusiness/portal')
}

/**
 * 添加页面
 */
const handleAddPage = () => {
  console.log('[index.vue] handleAddPage called. businessInfo.value?.menuId:', businessInfo.value?.menuId) // 新增日志
  if (!businessInfo.value?.menuId) {
    ElMessage.warning('该业务还没有创建菜单，无法添加页面')
    return
  }
  router.push({
    path: '/dynamicBusiness/templateConfig',
    query: {
      parentMenuId: businessInfo.value.menuId,
      businessType: businessInfo.value.code,
      businessCode: businessInfo.value.code,
      from: 'pages'
    }
  })
}

/**
 * 编辑页面
 */
const handleEditPage = (page: PageInfo) => {
  if (!page.pageConfigId) {
    ElMessage.warning('该页面没有配置ID，无法编辑')
    return
  }
  router.push({
    path: '/dynamicBusiness/templateConfig',
    query: {
      configId: page.pageConfigId,
      businessCode: businessInfo.value?.code,
      from: 'pages'
    }
  })
}

/**
 * 删除页面
 */
const handleDeletePage = async (page: PageInfo) => {
  if (!page.pageConfigId) {
    ElMessage.warning('该页面没有配置ID，无法删除')
    return
  }

  deletingPage.value = true
  try {
    await deletePage(page.pageConfigId, page.name)
  } finally {
    deletingPage.value = false
  }
}

/**
 * 保存业务设置
 */
const handleSaveSettings = async () => {
  if (!businessInfo.value) {
    ElMessage.error('业务信息不存在')
    return
  }

  try {
    const updateData: BusinessPortalUpdateReqVO = {
      name: businessForm.value.name.trim(),
      icon: businessForm.value.icon?.trim() || undefined
    }

    // 验证业务名称
    if (!updateData.name) {
      ElMessage.error('业务名称不能为空')
      return
    }

    if (updateData.name.length > 50) {
      ElMessage.error('业务名称不能超过50个字符')
      return
    }

    await updateBusinessSettings(businessInfo.value.id, updateData)
    ElMessage.success('业务设置保存成功')

    // 更新本地业务信息
    if (businessInfo.value) {
      businessInfo.value.name = updateData.name
      businessInfo.value.icon = updateData.icon
    }

    // 清除用户缓存，强制重新获取菜单数据
    const { wsCache } = useCache()
    wsCache.delete(CACHE_KEY.USER)
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
    
    // 重新请求菜单数据，更新本地菜单列表
    await userStore.setUserInfoAction()
    await permissionStore.generateRoutes()
    
    // 动态添加路由
    const routes = permissionStore.getAddRouters
    routes.forEach((route) => {
      router.addRoute(route as any)
    })
  } catch (error) {
    // 错误已在Hook中处理
  } finally {
    // 保存后重新加载业务页面，确保获取最新的菜单信息
    if (businessInfo.value?.code) {
      await loadBusinessPages(businessInfo.value.code)
    }
  }
}

/**
 * 删除业务
 */
const handleDeleteBusiness = async () => {
  if (!businessInfo.value) {
    return
  }

  deletingBusiness.value = true
  try {
    const success = await deleteBusinessType(businessInfo.value.id, businessInfo.value.name)
    if (success) {
      router.push('/dynamicBusiness/portal')
    }
  } finally {
    deletingBusiness.value = false
  }
}

/**
 * 初始化
 */
onMounted(async () => {
  const businessCode = route.params.code as string
  if (!businessCode) {
    ElMessage.error('业务代码参数缺失')
    router.push('/dynamicBusiness/portal')
    return
  }
  
  await loadBusinessPages(businessCode)
  
  console.log('[index.vue] onMounted after loadBusinessPages. businessInfo.value:', businessInfo.value); // 新增日志
  console.log('[index.vue] onMounted after loadBusinessPages. businessInfo.value?.menuId:', businessInfo.value?.menuId); // 新增日志

  // 初始化表单
  if (businessInfo.value) {
    businessForm.value.name = businessInfo.value.name
    businessForm.value.icon = businessInfo.value.icon || ''
  }
})

// 监听 businessInfo 的变化，同步更新 businessForm
watch(
  () => businessInfo.value,
  (newVal) => {
    console.log('[index.vue] watch businessInfo triggered. newVal:', newVal); // 新增日志
    console.log('[index.vue] watch businessInfo triggered. newVal?.menuId:', newVal?.menuId); // 新增日志
    if (newVal) {
      businessForm.value.name = newVal.name
      businessForm.value.icon = newVal.icon || ''
    }
  },
  { deep: true, immediate: true }
)
</script>

<style scoped lang="scss">
.pages-management {
  padding: 20px;

  .page-header {
    display: flex;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      flex: 1;
      margin: 0;
      font-size: 20px;
      font-weight: 500;
      color: #303133;
    }

    .header-actions {
      display: flex;
      align-items: center;
    }
  }

  .page-content {
    .business-settings-card {
      // 业务设置卡片样式
    }

    .pages-list-card {
      // 页面列表卡片样式
    }

    .danger-zone-card {
      border-color: #f56c6c;

      .danger-zone-content {
        .danger-warning {
          color: #f56c6c;
          margin-bottom: 16px;
          font-size: 14px;
        }
      }
    }
  }
}
</style>
