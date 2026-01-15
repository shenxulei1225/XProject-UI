import { ref } from 'vue'
import * as UserApi from '@/api/system/user'

export interface UserOption {
  id: number
  nickname?: string
  username?: string
}

/**
 * 用户搜索 Composable
 */
export function useUserSearch() {
  const userList = ref<UserOption[]>([])
  const userLoading = ref(false)

  /**
   * 搜索用户（支持分页和过滤）
   * @param query 搜索关键词
   */
  const searchUser = async (query = '') => {
    userLoading.value = true
    try {
      const params: any = {
        pageNo: 1,
        pageSize: 20
      }
      if (query) {
        params.nickname = query
      }
      const data = await UserApi.getUserPage(params)
      userList.value = data.list || []
    } catch (error) {
      console.error('搜索用户失败', error)
      userList.value = []
    } finally {
      userLoading.value = false
    }
  }

  return {
    userList,
    userLoading,
    searchUser
  }
}

