import { defineStore } from 'pinia'
import { store } from '@/store'
import { cloneDeep } from 'lodash-es'
import remainingRouter from '@/router/modules/remaining'
import { flatMultiLevelRoutes, generateRoute } from '@/utils/routerHelper'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'

const { wsCache } = useCache()

export interface PermissionState {
  routers: AppRouteRecordRaw[]
  addRouters: AppRouteRecordRaw[]
  menuTabRouters: AppRouteRecordRaw[]
}

export const usePermissionStore = defineStore('permission', {
  state: (): PermissionState => ({
    routers: [],
    addRouters: [],
    menuTabRouters: []
  }),
  getters: {
    getRouters(): AppRouteRecordRaw[] {
      return this.routers
    },
    getAddRouters(): AppRouteRecordRaw[] {
      return flatMultiLevelRoutes(cloneDeep(this.addRouters))
    },
    getMenuTabRouters(): AppRouteRecordRaw[] {
      return this.menuTabRouters
    }
  },
  actions: {
    async generateRoutes(): Promise<unknown> {
      return new Promise<void>(async (resolve) => {
        // 获得菜单列表，它在登录的时候，setUserInfoAction 方法中已经进行获取
        let res: AppCustomRouteRecordRaw[] = []
        const roleRouters = wsCache.get(CACHE_KEY.ROLE_ROUTERS)
        if (Array.isArray(roleRouters)) {
          // 过滤掉缺少 id 的菜单，避免后续 meta.id 丢失
          const invalidMenus = (roleRouters as any[]).filter((m) => m == null || m.id == null)
          if (invalidMenus.length > 0) {
            console.error('[permissionStore.generateRoutes] ROLE_ROUTERS 中存在缺少 id 的菜单，将过滤:', {
              invalidCount: invalidMenus.length,
              sample: invalidMenus.slice(0, 5)
            })
          }
          res = (roleRouters as any[]).filter((m) => m != null && m.id != null) as AppCustomRouteRecordRaw[]
        } else if (roleRouters != null) {
          console.error('[permissionStore.generateRoutes] ROLE_ROUTERS 缓存不是数组，无法生成动态路由:', {
            roleRoutersType: typeof roleRouters,
            roleRoutersValue: roleRouters
          })
        } else {
          console.warn('[permissionStore.generateRoutes] ROLE_ROUTERS 缓存为空，将生成空路由列表')
        }
        const routerMap: AppRouteRecordRaw[] = generateRoute(res)
        // 动态路由，404一定要放到最后面
        // preschooler：vue-router@4以后已支持静态404路由，此处可不再追加
        this.addRouters = routerMap.concat([
          {
            path: '/:path(.*)*',
            // redirect: '/404',
            component: () => import('@/views/Error/404.vue'),
            name: '404Page',
            meta: {
              hidden: true,
              breadcrumb: false
            }
          }
        ])
        // 渲染菜单的所有路由
        this.routers = cloneDeep(remainingRouter).concat(routerMap)
        resolve()
      })
    },
    setMenuTabRouters(routers: AppRouteRecordRaw[]): void {
      this.menuTabRouters = routers
    }
  },
  persist: false
})

export const usePermissionStoreWithOut = () => {
  return usePermissionStore(store)
}
