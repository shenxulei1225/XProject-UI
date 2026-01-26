import { store } from '@/store'
import { defineStore } from 'pinia'
import { getAccessToken, removeToken } from '@/utils/auth'
import { CACHE_KEY, useCache, deleteUserCache } from '@/hooks/web/useCache'
import { getInfo, loginOut } from '@/api/login'

const { wsCache } = useCache()

interface UserVO {
  id: number
  avatar: string
  nickname: string
  deptId: number
}

interface UserInfoVO {
  // USER 缓存
  permissions: Set<string>
  roles: string[]
  isSetUser: boolean
  user: UserVO
}

export const useUserStore = defineStore('admin-user', {
  state: (): UserInfoVO => ({
    permissions: new Set<string>(),
    roles: [],
    isSetUser: false,
    user: {
      id: 0,
      avatar: '',
      nickname: '',
      deptId: 0
    }
  }),
  getters: {
    getPermissions(): Set<string> {
      return this.permissions
    },
    getRoles(): string[] {
      return this.roles
    },
    getIsSetUser(): boolean {
      return this.isSetUser
    },
    getUser(): UserVO {
      return this.user
    }
  },
  actions: {
    async setUserInfoAction() {
      if (!getAccessToken()) {
        this.resetState()
        return null
      }
      let userInfo = wsCache.get(CACHE_KEY.USER)
      if (!userInfo) {
        // 没有缓存时才请求接口
        userInfo = await getInfo()
      this.permissions = new Set(userInfo.permissions || []) // 兜底为 [] https://t.zsxq.com/xCJew
      this.roles = userInfo.roles
      this.user = userInfo.user
      this.isSetUser = true
      wsCache.set(CACHE_KEY.USER, userInfo)
      // 菜单数据校验：确保 menus 为数组且每个菜单都有 id
      const rawMenus = userInfo.menus
      const menusArray = Array.isArray(rawMenus) ? rawMenus : []
      if (!Array.isArray(rawMenus)) {
        console.error('[setUserInfoAction] userInfo.menus 不是数组，无法生成动态路由:', {
          menusType: typeof rawMenus,
          menusValue: rawMenus
        })
      }
      const invalidMenus = menusArray.filter((m: any) => m == null || m.id == null)
      if (invalidMenus.length > 0) {
        console.error('[setUserInfoAction] 发现缺少 id 的菜单，将过滤这些菜单避免路由 meta.id 丢失:', {
          invalidCount: invalidMenus.length,
          sample: invalidMenus.slice(0, 5)
        })
      }
      const sanitizedMenus = menusArray.filter((m: any) => m != null && m.id != null)
      wsCache.set(CACHE_KEY.ROLE_ROUTERS, sanitizedMenus)
      } else {
        // 有缓存时直接使用，不请求接口，提升页面打开速度
        this.permissions = new Set(userInfo.permissions || [])
        this.roles = userInfo.roles
        this.user = userInfo.user
        this.isSetUser = true
        // 后台静默更新用户信息，不阻塞页面加载
        getInfo().then((freshUserInfo) => {
          this.permissions = new Set(freshUserInfo.permissions || [])
          this.roles = freshUserInfo.roles
          this.user = freshUserInfo.user
          wsCache.set(CACHE_KEY.USER, freshUserInfo)
          // 菜单数据校验：确保 menus 为数组且每个菜单都有 id
          const rawMenus = (freshUserInfo as any)?.menus
          const menusArray = Array.isArray(rawMenus) ? rawMenus : []
          if (!Array.isArray(rawMenus)) {
            console.error('[setUserInfoAction] freshUserInfo.menus 不是数组，无法生成动态路由:', {
              menusType: typeof rawMenus,
              menusValue: rawMenus
            })
          }
          const invalidMenus = menusArray.filter((m: any) => m == null || m.id == null)
          if (invalidMenus.length > 0) {
            console.error('[setUserInfoAction] freshUserInfo 发现缺少 id 的菜单，将过滤这些菜单避免路由 meta.id 丢失:', {
              invalidCount: invalidMenus.length,
              sample: invalidMenus.slice(0, 5)
            })
          }
          const sanitizedMenus = menusArray.filter((m: any) => m != null && m.id != null)
          wsCache.set(CACHE_KEY.ROLE_ROUTERS, sanitizedMenus)
        }).catch(() => {
          // 静默更新失败不影响使用
        })
      }
    },
    async setUserAvatarAction(avatar: string) {
      const userInfo = wsCache.get(CACHE_KEY.USER)
      // NOTE: 是否需要像`setUserInfoAction`一样判断`userInfo != null`
      this.user.avatar = avatar
      userInfo.user.avatar = avatar
      wsCache.set(CACHE_KEY.USER, userInfo)
    },
    async setUserNicknameAction(nickname: string) {
      const userInfo = wsCache.get(CACHE_KEY.USER)
      // NOTE: 是否需要像`setUserInfoAction`一样判断`userInfo != null`
      this.user.nickname = nickname
      userInfo.user.nickname = nickname
      wsCache.set(CACHE_KEY.USER, userInfo)
    },
    async loginOut() {
      await loginOut()
      removeToken()
      deleteUserCache() // 删除用户缓存
      this.resetState()
    },
    resetState() {
      this.permissions = new Set<string>()
      this.roles = []
      this.isSetUser = false
      this.user = {
        id: 0,
        avatar: '',
        nickname: '',
        deptId: 0
      }
    }
  }
})

export const useUserStoreWithOut = () => {
  return useUserStore(store)
}
