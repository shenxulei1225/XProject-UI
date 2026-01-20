import { ref } from 'vue'
import { getBusinessList, createBusiness, updateBusiness, getBusinessPages, deleteBusiness, type BusinessPortalRespVO, type BusinessPortalCreateReqVO, type BusinessPortalCreateRespVO, type BusinessPortalUpdateReqVO, type PageInfo } from '@/api/system/businessPortal'
import { ElMessage } from 'element-plus'

/**
 * 业务管理 Hook
 */
export function useBusinessManage() {
  const businessList = ref<BusinessPortalRespVO[]>([])
  const loading = ref(false)

  /**
   * 加载业务列表
   */
  async function loadBusinessList() {
    loading.value = true
    try {
      const res = await getBusinessList()
      console.log('[loadBusinessList] 获取到的业务列表:', res)
      businessList.value = res || []
    } catch (error: any) {
      console.error('加载业务列表失败:', error)
      
      // 根据错误类型显示不同消息
      let errorMessage = '加载业务列表失败'
      if (error?.code === 403 || error?.response?.status === 403) {
        errorMessage = '没有权限访问业务列表，请联系管理员分配权限：system:business-portal:query'
      } else if (error?.code === 401 || error?.response?.status === 401) {
        errorMessage = '登录已过期，请重新登录'
      } else if (error?.code === 500 || error?.response?.status === 500) {
        errorMessage = '服务器错误，请稍后重试'
      } else if (error?.message) {
        errorMessage = error.message
      }
      
      ElMessage.error(errorMessage)
      businessList.value = [] // 确保列表为空，避免显示旧数据
      throw error
    } finally {
      loading.value = false
    }
  }

  /**
   * 创建业务
   */
  async function handleCreateBusiness(data: BusinessPortalCreateReqVO): Promise<BusinessPortalCreateRespVO> {
    try {
      const res = await createBusiness(data)
      await loadBusinessList()
      return res
    } catch (error: any) {
      console.error('创建业务失败:', error)
      
      // 根据错误类型显示不同消息
      let errorMessage = '创建业务失败'
      if (error?.code === 400) {
        errorMessage = error.message || '请求参数错误'
      } else if (error?.code === 409) {
        errorMessage = '业务类型代码已存在，请修改后重试'
      } else if (error?.code === 500) {
        errorMessage = '服务器错误，请稍后重试'
      } else if (error?.message) {
        errorMessage = error.message
      }
      
      ElMessage.error(errorMessage)
      throw error
    }
  }

  /**
   * 更新业务
   */
  async function handleUpdateBusiness(businessId: number, data: BusinessPortalUpdateReqVO): Promise<void> {
    try {
      await updateBusiness(businessId, data)
      await loadBusinessList()
    } catch (error: any) {
      console.error('更新业务失败:', error)

      // 根据错误类型显示不同消息
      let errorMessage = '更新业务失败'
      if (error?.code === 400) {
        errorMessage = error.message || '请求参数错误'
      } else if (error?.code === 404) {
        errorMessage = '业务不存在'
      } else if (error?.code === 409) {
        errorMessage = '业务名称已存在，请修改后重试'
      } else if (error?.code === 500) {
        errorMessage = '服务器错误，请稍后重试'
      } else if (error?.message) {
        errorMessage = error.message
      }
      
      ElMessage.error(errorMessage)
      throw error
    }
  }

  /**
   * 删除业务
   */
  async function handleDeleteBusiness(businessId: number): Promise<void> {
    try {
      await deleteBusiness(businessId)
      await loadBusinessList()
    } catch (error: any) {
      console.error('删除业务失败:', error)
      
      let errorMessage = '删除业务失败'
      if (error?.code === 404) {
        errorMessage = '业务不存在'
      } else if (error?.code === 500) {
        errorMessage = '服务器错误，请稍后重试'
      } else if (error?.message) {
        errorMessage = error.message
      }
      
      ElMessage.error(errorMessage)
      throw error
    }
  }

  /**
   * 获取业务的所有页面
   */
  async function loadBusinessPages(businessId: number): Promise<PageInfo[]> {
    try {
      const res = await getBusinessPages(businessId)
      return res
    } catch (error: any) {
      console.error('加载业务页面失败:', error)
      ElMessage.error('加载业务页面失败')
      throw error
    }
  }

  return {
    businessList,
    loading,
    loadBusinessList,
    handleCreateBusiness,
    handleUpdateBusiness,
    handleDeleteBusiness,
    loadBusinessPages
  }
}

