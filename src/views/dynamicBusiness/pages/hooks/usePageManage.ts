import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getBusinessPagesByCode, deleteBusiness, updateBusiness, type BusinessPortalRespVO, type BusinessPortalUpdateReqVO } from '@/api/system/businessPortal'
import * as MenuApi from '@/api/system/menu'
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
   * 尝试从菜单列表中推断业务的 menuId（兜底修复旧数据缺少 menuId 的情况）
   * 规则：
   * - 找到 /dynamicBusiness 目录（type = DIR, path = '/dynamicBusiness'）
   * - 在其子菜单中，匹配 path 去掉 query 后与业务 code 相等
   */
  async function tryFillMenuIdByCode(code: string): Promise<number | null> {
    try {
      const menuList = await MenuApi.getMenuList({})
      const menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      const dir = menus.find((m: any) => m.path === '/dynamicBusiness' && m.type === 1 /* DIR */)
      if (!dir) return null
      // 先精确匹配：父级是 /dynamicBusiness，子菜单 path（去掉 ?）等于业务 code
      let candidate = menus.find((m: any) => {
        if (m.parentId !== dir.id) return false
        const pathWithoutQuery = (m.path || '').split('?')[0]
        return pathWithoutQuery === code
      })
      if (candidate) return Number(candidate.id)

      // 兜底：在所有菜单里查 path 去掉 ? 后包含业务 code 的
      candidate = menus.find((m: any) => {
        const pathWithoutQuery = (m.path || '').split('?')[0]
        return pathWithoutQuery?.includes(code)
      })
      return candidate ? Number(candidate.id) : null
    } catch (error) {
      console.warn('[usePageManage] 自动填充 menuId 失败:', error)
      return null
    }
  }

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

      // 如果业务缺少 menuId，尝试从菜单列表中补全（修复旧数据）
      if (businessInfo.value && !businessInfo.value.menuId) {
        const filledId = await tryFillMenuIdByCode(businessInfo.value.code)
        if (filledId) {
          businessInfo.value = { ...businessInfo.value, menuId: filledId }
          console.log('[usePageManage] 已自动补全业务 menuId:', filledId)
        } else {
          console.warn('[usePageManage] 未找到匹配的菜单，业务仍缺少 menuId，code=', businessInfo.value.code)
        }
      }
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