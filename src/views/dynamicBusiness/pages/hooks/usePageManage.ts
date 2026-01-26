import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getBusinessPagesByCode, deleteBusiness, updateBusiness, type BusinessPortalRespVO, type BusinessPortalUpdateReqVO } from '@/api/system/businessPortal'
import { PageConfigApi } from '@/api/system/pageConfig'

/**
 * 页面管理 Hook
 */
export function usePageManage() {
  const loading = ref(false)
  const businessInfo = ref<BusinessPortalRespVO | null>(null)
  const pageList = ref<BusinessPortalRespVO['pages']>([])
  const savingSettings = ref(false)

  /**
   * 加载业务信息和页面列表
   */
  async function loadBusinessPages(businessCode: string) {
    loading.value = true
    try {
      const res = await getBusinessPagesByCode(businessCode)
      console.log('[usePageManage] API 响应:', res) // 添加日志
      businessInfo.value = res
      console.log('[usePageManage] businessInfo.value:', businessInfo.value) // 添加日志
      pageList.value = res.pages || []
    } catch (error: any) {
      console.error('[usePageManage] 加载业务页面失败:', error)
      if (error.response?.status === 403) {
        ElMessage.error('没有权限访问该业务')
      } else if (error.response?.status === 401) {
        ElMessage.error('请先登录')
      } else if (error.response?.status === 500) {
        ElMessage.error('服务器错误，请稍后重试')
      } else {
        ElMessage.error(error.message || '加载业务页面失败')
      }
      throw error
    } finally {
      loading.value = false
    }
  }

  /**
   * 删除页面
   */
  async function deletePage(pageConfigId: number, pageName: string) {
    try {
      await ElMessageBox.confirm(
        `确定要删除页面"${pageName}"吗？删除后将同时删除页面配置和菜单。`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
          distinguishCancelAndClose: true
        }
      )

      loading.value = true
      try {
        await PageConfigApi.deletePageWithMenu(pageConfigId)
        ElMessage.success('删除成功')
        // 重新加载页面列表
        if (businessInfo.value) {
          await loadBusinessPages(businessInfo.value.code)
        }
      } catch (error: any) {
        console.error('[usePageManage] 删除页面失败:', error)
        ElMessage.error(error.message || '删除页面失败')
        throw error
      } finally {
        loading.value = false
      }
    } catch (action) {
      if (action === 'cancel') {
        ElMessage.info('已取消删除')
      }
    }
  }

  /**
   * 删除业务
   */
  async function deleteBusinessType(businessId: number, businessName: string) {
    try {
      await ElMessageBox.confirm(
        `确定要删除业务"${businessName}"吗？删除后将同时删除所有功能页面和菜单。此操作不可恢复！`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
          distinguishCancelAndClose: true,
          dangerouslyUseHTMLString: false
        }
      )

      loading.value = true
      try {
        await deleteBusiness(businessId)
        ElMessage.success('删除成功')
        return true
      } catch (error: any) {
        console.error('[usePageManage] 删除业务失败:', error)
        ElMessage.error(error.message || '删除业务失败')
        throw error
      } finally {
        loading.value = false
      }
    } catch (action) {
      if (action === 'cancel') {
        ElMessage.info('已取消删除')
      }
      return false
    }
  }

  /**
   * 更新业务设置
   */
  async function updateBusinessSettings(businessId: number, data: BusinessPortalUpdateReqVO) {
    savingSettings.value = true
    try {
      await updateBusiness(businessId, data)
      ElMessage.success('业务设置保存成功')
      // 刷新业务信息，确保页面显示最新数据
      if (businessInfo.value) {
        await loadBusinessPages(businessInfo.value.code)
      }
    } catch (error: any) {
      console.error('[usePageManage] 保存业务设置失败:', error)
      ElMessage.error(error.message || '保存业务设置失败')
      throw error
    } finally {
      savingSettings.value = false
    }
  }

  return {
    loading,
    businessInfo,
    pageList,
    savingSettings,
    loadBusinessPages,
    deletePage,
    deleteBusinessType,
    updateBusinessSettings
  }
}