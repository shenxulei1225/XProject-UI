import { ref, nextTick } from 'vue'
import { getBusinessList, createBusiness, type BusinessCreateReqVO, type BusinessCreateRespVO } from '@/api/system/businessPortal'
import { getBusinessTypeById, type BusinessTypeDetailRespVO } from '@/api/system/businessType'
import { ElMessage } from 'element-plus'
import * as MenuApi from '@/api/system/menu'
import { CommonStatusEnum, SystemMenuTypeEnum } from '@/utils/constants'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { useUserStoreWithOut } from '@/store/modules/user'

/**
 * 业务管理 Hook
 */
export function useBusinessManage() {
  const businessList = ref<BusinessTypeDetailRespVO[]>([])
  const loading = ref(false)
  const { wsCache } = useCache()
  const permissionStore = usePermissionStoreWithOut()
  const userStore = useUserStoreWithOut()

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
      
      // 输出详细的错误信息用于调试
      console.error('[loadBusinessList] 错误详情:', {
        message: error?.message,
        code: error?.code,
        response: error?.response,
        responseData: error?.response?.data,
        responseStatus: error?.response?.status,
        responseStatusText: error?.response?.statusText,
        request: error?.request,
        config: error?.config
      })
      
      // 根据错误类型显示不同消息
      let errorMessage = '加载业务列表失败'
      if (error?.code === 403 || error?.response?.status === 403) {
        errorMessage = '没有权限访问业务列表，请联系管理员分配权限：system:business-portal:query'
      } else if (error?.code === 401 || error?.response?.status === 401) {
        errorMessage = '登录已过期，请重新登录'
      } else if (error?.code === 500 || error?.response?.status === 500) {
        // 尝试从响应中获取更详细的错误信息
        const responseData = error?.response?.data
        if (responseData?.msg) {
          errorMessage = `服务器错误: ${responseData.msg}`
        } else if (responseData?.data?.msg) {
          errorMessage = `服务器错误: ${responseData.data.msg}`
        } else {
          errorMessage = '服务器错误，请稍后重试。请查看控制台获取详细错误信息。'
        }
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
  async function handleCreateBusiness(data: BusinessCreateReqVO): Promise<BusinessCreateRespVO> {
    try {
      // 1. 创建业务
      const res = await createBusiness(data)
      
      // // 2. 创建业务目录菜单（在根目录下）
      // try {
      //   if (data.code) {
      //     // 在根目录（parentId = 0）下创建业务目录
      //     await MenuApi.createMenu({
      //       name: data.name,
      //       permission: '',
      //       type: SystemMenuTypeEnum.DIR,
      //       sort: 1,
      //       parentId: 0, // 根目录
      //       path: `/${data.code}`, // 根路径
      //       icon: data.icon || 'ep:folder-opened',
      //       component: '',
      //       componentName: '',
      //       status: CommonStatusEnum.ENABLE,
      //       visible: true,
      //       keepAlive: false,
      //       alwaysShow: true
      //     } as unknown as MenuApi.MenuVO)
          
      //     // 3. 刷新菜单数据
      //     // 删除菜单缓存
      //     wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
      //     wsCache.delete(CACHE_KEY.USER)
          
      //     // 重新获取用户信息（会更新菜单）
      //     await userStore.setUserInfoAction()
          
      //     // 等待一小段时间，确保数据更新完成
      //     await new Promise(resolve => setTimeout(resolve, 300))
          
      //     // 重新生成路由
      //     await permissionStore.generateRoutes()
          
      //     // 等待 Vue 更新完成
      //     await nextTick()
          
      //     // 注意：路由会在下次导航时自动更新，这里已经刷新了菜单数据
      //   }
      // } catch (menuError: any) {
      //   console.error('创建业务目录菜单失败:', menuError)
      //   // 菜单创建失败不影响业务创建，只记录错误
      //   ElMessage.warning('业务创建成功，但创建目录菜单失败：' + (menuError?.message || '未知错误'))
      // }
      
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
  async function handleUpdateBusiness(businessId: number, data: { alias?: string; icon?: string; description?: string }): Promise<void> {
    try {
      // 1. 先根据 ID 获取最新的业务类型详情
      const current = await getBusinessTypeById(businessId)
      if (!current) {
        throw new Error('业务不存在')
      }

      // 2. 组装更新请求体：仅在保持后端字段完整的前提下，覆盖名称/描述/图标等基础信息
      const payload = {
        id: current.id,
        sort: current.sort,
        name: current.name,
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

      await loadBusinessList()
    } catch (error: any) {
      console.error('更新业务失败:', error)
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
      await request.delete({
        url: '/system/business-type/delete',
        params: { id: businessId }
      })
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

