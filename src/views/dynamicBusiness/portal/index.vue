<template>
  <div class="business-portal">
    <div class="portal-header">
      <h2>业务管理</h2>
      <div class="header-actions">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索业务"
          clearable
          style="width: 200px; margin-right: 12px;"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="showCreateDialog">
          <el-icon><Plus /></el-icon>
          创建业务
        </el-button>
      </div>
    </div>

    <div class="portal-content">
      <!-- 加载骨架屏 -->
      <div v-if="loading && businessList.length === 0" class="business-grid">
        <el-skeleton
          v-for="i in 6"
          :key="i"
          animated
          class="business-card-skeleton"
        >
          <template #template>
            <div class="skeleton-card">
              <el-skeleton-item variant="circle" style="width: 48px; height: 48px; margin: 0 auto 12px;" />
              <el-skeleton-item variant="text" style="width: 60%; margin: 0 auto 12px;" />
              <el-skeleton-item variant="text" style="width: 80%; margin: 0 auto 4px;" />
              <el-skeleton-item variant="text" style="width: 70%; margin: 0 auto;" />
            </div>
          </template>
        </el-skeleton>
      </div>
      
      <!-- 业务列表 -->
      <div v-else class="business-grid" v-loading="loading">
        <!-- <BusinessCard
          v-for="business in filteredBusinessList"
          :key="business.id"
          :business="business"
          @click="handleBusinessClick"
          @edit="handleBusinessEdit"
        /> -->
        <BusinessCardv2
          v-for="business in filteredBusinessList"
          :key="business.id"
          :business="business"
          @click="handleBusinessClick"
          @edit="handleBusinessEdit"
        />
      </div>
      
      <!-- 空状态 -->
      <div v-if="!loading && filteredBusinessList.length === 0" class="empty-state">
        <el-empty description="暂无业务数据">
          <template #description>
            <div class="empty-description">
              <p v-if="!searchKeyword">还没有创建任何业务</p>
              <p v-else>未找到包含 "{{ searchKeyword }}" 的业务</p>
              <p class="empty-tip" v-if="!searchKeyword">创建业务后，可以为其添加功能页面</p>
              <p class="empty-tip" v-else>尝试使用其他关键词搜索</p>
            </div>
          </template>
          <el-button
            v-if="!searchKeyword"
            type="primary"
            @click="showCreateDialog"
          >
            <el-icon><Plus /></el-icon>
            创建第一个业务
          </el-button>
          <el-button v-else @click="searchKeyword = ''">清除搜索</el-button>
        </el-empty>
      </div>
    </div>

    <CreateBusinessDialog
      v-model:visible="createDialogVisible"
      @success="handleCreateSuccess"
      @cancel="createDialogVisible = false"
    />

    <EditBusinessDialog
      v-model:visible="editDialogVisible"
      :business="currentEditBusiness"
      @success="handleEditSuccess"
      @cancel="editDialogVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import BusinessCard from './components/BusinessCard.vue'
import BusinessCardv2 from './components/BusinessCard-v2.vue'
import CreateBusinessDialog from './components/CreateBusinessDialog.vue'
import EditBusinessDialog from './components/EditBusinessDialog.vue'
import { useBusinessManage } from './hooks/useBusinessManage'
import type { BusinessPortalRespVO, BusinessPortalCreateReqVO, BusinessPortalUpdateReqVO } from '@/api/system/businessPortal'
import { usePermissionStoreWithOut } from '@/store/modules/permission'

const router = useRouter()
const { businessList, loading, loadBusinessList, handleCreateBusiness, handleUpdateBusiness, handleDeleteBusiness } = useBusinessManage()
const permissionStore = usePermissionStoreWithOut()

const searchKeyword = ref('')
const createDialogVisible = ref(false)
const editDialogVisible = ref(false)
const currentEditBusiness = ref<BusinessPortalRespVO | null>(null)

const filteredBusinessList = computed(() => {
  if (!searchKeyword.value) {
    return businessList.value
  }
  const keyword = searchKeyword.value.toLowerCase()
  return businessList.value.filter(business =>
    business.name.toLowerCase().includes(keyword) ||
    business.code.toLowerCase().includes(keyword) ||
    business.alias?.toLowerCase().includes(keyword) ||
    business.description?.toLowerCase().includes(keyword)
  )
})

const showCreateDialog = () => {
  createDialogVisible.value = true
}

const handleCreateSuccess = async (data: BusinessPortalCreateReqVO) => {
  try {
    const res = await handleCreateBusiness(data)
    createDialogVisible.value = false
    ElMessage.success('业务创建成功')
    
    // 动态添加路由（确保新创建的菜单路由立即生效）
    try {
      const routes = permissionStore.getAddRouters
      routes.forEach((route) => {
        router.addRoute(route as any)
      })
      await nextTick()
    } catch (routeError) {
      console.warn('添加路由时出错:', routeError)
      // 路由添加失败不影响功能，路由会在下次导航时自动更新
    }
    
    // 跳转到功能页面管理界面
    router.push(`/dynamicBusiness/${data.code}/pages`)
  } catch (error) {
    // 错误已在 hook 中处理
  }
}

const handleBusinessClick = async (business: BusinessPortalRespVO) => {
  // 跳转到功能页面管理界面（/dynamicBusiness/:code/pages）
  router.push(`/dynamicBusiness/${business.code}/pages`)
}

const handleBusinessEdit = (business: BusinessPortalRespVO) => {
  currentEditBusiness.value = business
  editDialogVisible.value = true
}

const handleEditSuccess = async (data: BusinessPortalUpdateReqVO) => {
  if (!currentEditBusiness.value) return
  
  try {
    await handleUpdateBusiness(currentEditBusiness.value.id, data)
    ElMessage.success('业务更新成功')
    editDialogVisible.value = false
    currentEditBusiness.value = null
  } catch (error) {
    // 错误已在 hook 中处理，保持弹窗打开以便用户修改
    // loading 状态会在弹窗关闭时重置
  }
}


onMounted(() => {
  // 如果列表为空才加载，避免重复加载
  if (businessList.value.length === 0) {
  loadBusinessList()
  }
})
</script>

<style scoped lang="scss">
.business-portal {
  padding: 20px;

  .portal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    h2 {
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

  .portal-content {
    min-height: 400px;

    .business-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 16px;
    }
    
    .business-card-skeleton {
      width: 240px;
      height: 200px;
    }
    
    .skeleton-card {
      width: 240px;
      height: 200px;
      padding: 20px;
      border: 1px solid #e4e7ed;
      border-radius: 8px;
      background: #fff;
    }
    
    .empty-state {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 400px;
      
      .empty-description {
        margin-bottom: 16px;
        
        p {
          margin: 8px 0;
          color: #606266;
          
          &.empty-tip {
            font-size: 14px;
            color: #909399;
          }
        }
      }
    }
  }
}
</style>

