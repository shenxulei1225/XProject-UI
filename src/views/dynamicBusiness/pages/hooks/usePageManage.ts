import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { PageConfigApi, PAGE_TYPE_DATA_MANAGEMENT, type PageConfigRespVO } from '@/api/system/pageConfig'
import { getMenu, type MenuVO } from '@/api/system/menu'
import { getBusinessTypeByCode, getBusinessTypeById, type BusinessTypeDetailRespVO } from '@/api/system/businessType'

/**
 * 页面信息接口
 */
export interface PageInfo {
  id: number
  name: string
  path: string
  menuId: number
  pageConfigId: number
  pattern?: string
  createTime?: number
}

/**
 * 页面管理 Hook
 */
export function usePageManage() {
  const loading = ref(false)
  const businessInfo = ref<BusinessTypeDetailRespVO | null>(null)
  const pageList = ref<PageInfo[]>([])
  const savingSettings = ref(false)

  /**
   * 加载业务信息和页面列表
   */
  async function loadBusinessPages(businessCode: string) {
    loading.value = true
    try {
      // 1. 获取业务类型基本信息
      const biz = await getBusinessTypeByCode(businessCode)
      businessInfo.value = biz

      // 2. 获取所有 data_management 类型的页面配置
      const allConfigs: PageConfigRespVO[] = await PageConfigApi.getPageConfigListByPageType(PAGE_TYPE_DATA_MANAGEMENT)
      console.log('[usePageManage] 所有页面配置----->>:', allConfigs)

      // 3. 过滤出当前业务类型的页面
      const relatedConfigs = (allConfigs || []).filter((cfg) => {
        const cfgBizType = (cfg.config as any)?.businessType
        return cfgBizType === businessCode
      })

      // 4. 补齐菜单路径等信息
      const pages: PageInfo[] = []
      for (const cfg of relatedConfigs) {
        let path = ''
        try {
          const menu = (await getMenu(cfg.menuId)) as MenuVO
          path = menu?.path || ''
        } catch {
          // 菜单获取失败时仅记录日志，不阻断
          console.warn('[usePageManage] 获取菜单失败, menuId =', cfg.menuId)
        }

        const configData = (cfg.config || {}) as any
        pages.push({
          id: cfg.id,
          name: configData.pageName || biz.name,
          path,
          menuId: cfg.menuId,
          pageConfigId: cfg.id,
          pattern: configData.pattern,
          createTime: cfg.createTime
        })
      }

      pageList.value = pages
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
    } catch (error_) {
      if (error_ === 'cancel') {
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
        await request.delete({
          url: '/system/business-type/delete',
          params: { id: businessId }
        })
        ElMessage.success('删除成功')
        return true
      } catch (error: any) {
        console.error('[usePageManage] 删除业务失败:', error)
        ElMessage.error(error.message || '删除业务失败')
        throw error
      } finally {
        loading.value = false
      }
    } catch (error_) {
      if (error_ === 'cancel') {
        ElMessage.info('已取消删除')
      }
      return false
    }
  }

  /**
   * 更新业务设置
   */
  async function updateBusinessSettings(businessId: number, data: { name: string; alias?: string; icon?: string; description?: string }) {
    savingSettings.value = true
    try {
      const current = await getBusinessTypeById(businessId)
      if (!current) {
        throw new Error('业务不存在')
      }

      const payload = {
        id: current.id,
        sort: current.sort,
        name: data.name,
        code: current.code,
        parentId: current.parentId ?? null,
        status: current.status,
        description: data.description ?? current.description,
        icon: data.icon ?? current.icon,
        associationFields: current.associationFields,
        storageType: current.storageType,
        dedicatedTableName: current.dedicatedTableName,
        physicalColumnMapping: current.physicalColumnMapping,
        enableRuleEngine: current.enableRuleEngine
      }

      await request.put({
        url: '/system/business-type/update',
        data: payload
      })

      ElMessage.success('业务设置保存成功')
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