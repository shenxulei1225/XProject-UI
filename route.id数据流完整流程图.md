# route.id 数据流完整流程图

## 一、数据流概览

```
数据库 MenuDO 表
    ↓
后端 API: /system/auth/get-permission-info
    ↓
前端 API: getInfo()
    ↓
用户 Store: setUserInfoAction()
    ↓
缓存: CACHE_KEY.ROLE_ROUTERS (userInfo.menus)
    ↓
权限 Store: generateRoutes()
    ↓
路由生成: generateRoute(res)
    ↓
Vue Router: route.meta.id
    ↓
页面组件: classIndex.vue 获取 menuId
```

## 二、详细流程图

### 阶段 1: 后端数据源

```
┌─────────────────────────────────┐
│  数据库: system_menu 表         │
│                                 │
│  MenuDO {                       │
│    id: number        ← 菜单ID   │
│    name: string                 │
│    path: string                 │
│    component: string            │
│    parentId: number            │
│    ...                          │
│  }                              │
└────────────┬────────────────────┘
             │
             │ 后端查询菜单数据
             │ (根据用户权限过滤)
             ↓
┌─────────────────────────────────┐
│  后端 API                        │
│  GET /system/auth/get-permission-info │
│                                 │
│  返回数据结构:                  │
│  {                              │
│    user: {...},                 │
│    roles: [...],                │
│    permissions: [...],          │
│    menus: [                      │
│      {                          │
│        id: 123,     ← route.id  │
│        name: "设备管理",        │
│        path: "/dynamicBusiness/equipment", │
│        component: "dynamicBusiness/business/classIndex", │
│        parentId: 0,             │
│        ...                      │
│      },                         │
│      ...                        │
│    ]                            │
│  }                              │
└────────────┬────────────────────┘
```

### 阶段 2: 前端 API 调用

```
             │
             │ 前端调用
             ↓
┌─────────────────────────────────┐
│  前端 API: login/index.ts       │
│                                 │
│  export const getInfo = () => { │
│    return request.get({         │
│      url: '/system/auth/get-permission-info' │
│    })                           │
│  }                              │
│                                 │
│  返回: UserInfoVO {             │
│    user: {...},                 │
│    roles: [...],                │
│    permissions: [...],          │
│    menus: AppCustomRouteRecordRaw[] │
│      [                          │
│        {                        │
│          id: 123,  ← 这里！    │
│          name: "...",           │
│          path: "...",           │
│          component: "...",      │
│          ...                    │
│        }                        │
│      ]                          │
│  }                              │
└────────────┬────────────────────┘
```

### 阶段 3: 用户 Store 缓存

```
             │
             │ 登录时调用
             ↓
┌─────────────────────────────────┐
│  store/modules/user.ts          │
│                                 │
│  async setUserInfoAction() {    │
│    const userInfo = await getInfo() │
│                                 │
│    // 缓存用户信息              │
│    wsCache.set(CACHE_KEY.USER, userInfo) │
│                                 │
│    // 缓存菜单路由数据 ⭐        │
│    wsCache.set(                 │
│      CACHE_KEY.ROLE_ROUTERS,    │
│      userInfo.menus  ← 包含 id  │
│    )                            │
│  }                              │
└────────────┬────────────────────┘
```

### 阶段 4: 权限 Store 获取路由数据

```
             │
             │ 路由守卫触发
             ↓
┌─────────────────────────────────┐
│  permission.ts (路由守卫)       │
│                                 │
│  router.beforeEach(async () => { │
│    await userStore.setUserInfoAction() │
│    await permissionStore.generateRoutes() │
│  })                              │
└────────────┬────────────────────┘
             │
             ↓
┌─────────────────────────────────┐
│  store/modules/permission.ts    │
│                                 │
│  async generateRoutes() {       │
│    // 从缓存获取菜单数据        │
│    const roleRouters = wsCache.get( │
│      CACHE_KEY.ROLE_ROUTERS     │
│    )                            │
│                                 │
│    // roleRouters 就是 userInfo.menus │
│    // 类型: AppCustomRouteRecordRaw[] │
│    // 每个元素包含: { id, name, path, ... } │
│                                 │
│    const routerMap = generateRoute(roleRouters) │
│  }                              │
└────────────┬────────────────────┘
```

### 阶段 5: 路由生成 (routerHelper.ts)

```
             │
             │ generateRoute(res)
             ↓
┌─────────────────────────────────┐
│  utils/routerHelper.ts          │
│                                 │
│  export const generateRoute(    │
│    routes: AppCustomRouteRecordRaw[] │
│  ) {                            │
│    for (const route of routes) { │
│      // route 就是后端返回的菜单数据 │
│      // route.id 来自 MenuDO.id │
│                                 │
│      const meta = {             │
│        id: route.id,  ← 关键！  │
│        title: route.name,       │
│        icon: route.icon,        │
│        ...                      │
│      }                          │
│                                 │
│      const data: AppRouteRecordRaw = { │
│        path: route.path,        │
│        name: ...,               │
│        meta: meta  ← 包含 id    │
│      }                          │
│    }                            │
│  }                              │
└────────────┬────────────────────┘
```

### 阶段 6: Vue Router 注册

```
             │
             │ router.addRoute()
             ↓
┌─────────────────────────────────┐
│  Vue Router                     │
│                                 │
│  route: {                      │
│    path: "/dynamicBusiness/equipment", │
│    name: "...",                │
│    meta: {                      │
│      id: 123,  ← 最终位置！    │
│      title: "设备管理",         │
│      ...                        │
│    }                            │
│  }                              │
└────────────┬────────────────────┘
```

### 阶段 7: 页面组件获取

```
             │
             │ route.meta.id
             ↓
┌─────────────────────────────────┐
│  views/dynamicBusiness/business/ │
│  classIndex.vue                  │
│                                 │
│  const route = useRoute()       │
│  const metaId = route.meta.id   │
│  const menuId = ref(metaId ? Number(metaId) : 0) │
│                                 │
│  // 如果 metaId 存在，直接使用  │
│  // 如果不存在，使用备用方案     │
│  // (从业务列表或页面配置查找)  │
└─────────────────────────────────┘
```

## 三、关键数据结构

### 1. 后端返回的菜单数据结构 (AppCustomRouteRecordRaw)

```typescript
interface AppCustomRouteRecordRaw {
  id: number              // ⭐ 菜单ID，来自 MenuDO.id
  name: string
  path: string
  component: string
  componentName?: string
  parentId: number
  icon?: string
  visible: boolean
  keepAlive: boolean
  alwaysShow?: boolean
  children?: AppCustomRouteRecordRaw[]
}
```

### 2. 前端路由数据结构 (AppRouteRecordRaw)

```typescript
interface AppRouteRecordRaw {
  path: string
  name: string
  component: Component
  meta: {
    id: number              // ⭐ 从 route.id 复制而来
    title: string
    icon?: string
    hidden: boolean
    // ...
  }
  children?: AppRouteRecordRaw[]
}
```

## 四、数据流关键点

### ✅ 保证 route.id 存在的关键点

1. **后端必须返回 id**
   - 后端 API `/system/auth/get-permission-info` 必须返回 `menus` 数组
   - 每个菜单对象必须包含 `id` 字段（对应 MenuDO.id）

2. **缓存必须包含 id**
   - `userStore.setUserInfoAction()` 将 `userInfo.menus` 缓存到 `CACHE_KEY.ROLE_ROUTERS`
   - 缓存的数据结构必须保持 `id` 字段

3. **路由生成必须保留 id**
   - `generateRoute()` 函数必须将 `route.id` 赋值给 `meta.id`
   - 所有路由分支（正常路由、顶级非目录路由、外链路由）都必须保留 `meta.id`

4. **Vue Router 必须注册**
   - `router.addRoute()` 会将路由添加到 Vue Router
   - `route.meta.id` 会被保留在路由对象中

### ⚠️ 可能导致 route.id 丢失的情况

1. **后端未返回 id**
   - 后端 API 返回的菜单数据中 `id` 字段为 `null` 或 `undefined`
   - 解决方案：检查后端 MenuDO 表数据，确保所有菜单都有 id

2. **缓存数据损坏**
   - 缓存中的 `ROLE_ROUTERS` 数据不完整
   - 解决方案：清除缓存，重新登录

3. **路由生成时丢失**
   - `generateRoute()` 函数在某些分支中未保留 `meta.id`
   - 解决方案：已修复所有分支，确保都保留 `meta.id`

## 五、验证方法

### 1. 检查后端数据

```typescript
// 在浏览器控制台执行
const userInfo = await fetch('/system/auth/get-permission-info').then(r => r.json())
console.log('菜单数据:', userInfo.menus)
console.log('第一个菜单的 id:', userInfo.menus[0]?.id)
```

### 2. 检查缓存数据

```typescript
// 在浏览器控制台执行
import { useCache } from '@/hooks/web/useCache'
const { wsCache } = useCache()
const roleRouters = wsCache.get('ROLE_ROUTERS')
console.log('缓存的菜单数据:', roleRouters)
console.log('第一个菜单的 id:', roleRouters[0]?.id)
```

### 3. 检查路由对象

```typescript
// 在 classIndex.vue 中添加
console.log('route.meta.id:', route.meta.id)
console.log('完整的 route:', route)
```

## 六、总结

**route.id 的完整来源路径：**

```
数据库 MenuDO.id
    ↓
后端 API 返回 menus[].id
    ↓
前端 getInfo() 返回 userInfo.menus[].id
    ↓
用户 Store 缓存 ROLE_ROUTERS (包含 id)
    ↓
权限 Store generateRoutes() 获取 roleRouters (包含 id)
    ↓
routerHelper.generateRoute() 将 route.id → meta.id
    ↓
Vue Router 注册路由，route.meta.id 可用
    ↓
页面组件通过 route.meta.id 获取 menuId
```

**关键保证点：**
- ✅ 后端必须返回 id（数据库 MenuDO.id）
- ✅ 缓存必须包含 id（userInfo.menus[].id）
- ✅ 路由生成必须保留 id（meta.id = route.id）
- ✅ 所有路由分支都必须保留 id（已修复）
