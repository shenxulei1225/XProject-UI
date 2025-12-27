# 应急模块操作指引功能说明

## 功能概述

应急模块操作指引功能基于 `driver.js` 实现，为用户提供交互式的操作引导，帮助用户快速了解页面功能和按钮位置。

## 文件结构

```
emergencyManage/
├── config/
│   └── guideConfig.ts          # 指引配置文件，定义各页面的指引步骤
├── components/
│   └── GuideButton.vue          # 操作指引按钮组件
└── README_GUIDE.md              # 本说明文档
```

## 使用方法

### 1. 在页面中添加指引按钮

在需要添加操作指引的页面中，引入 `GuideButton` 组件：

```vue
<template>
  <div>
    <!-- 页面内容 -->
    
    <!-- 操作指引按钮 -->
    <GuideButton page-key="planManage" />
  </div>
</template>

<script lang="ts" setup>
import GuideButton from '../components/GuideButton.vue'
// ... 其他导入
</script>
```

### 2. 配置指引步骤

在 `config/guideConfig.ts` 中为页面添加指引配置：

```typescript
// 1. 定义指引步骤
export const yourPageGuideSteps: GuideStep[] = [
  {
    element: '.your-element-selector',
    popover: {
      title: '标题',
      description: '描述内容',
      side: 'right' // 'top' | 'right' | 'bottom' | 'left'
    }
  }
]

// 2. 在 getGuideConfig 函数中添加页面配置
export const getGuideConfig = (pageKey: string): Config => {
  let steps: GuideStep[] = []
  
  switch (pageKey) {
    case 'yourPageKey':
      steps = yourPageGuideSteps
      break
    // ... 其他页面
  }
  
  return {
    showProgress: true,
    nextBtnText: '下一步',
    prevBtnText: '上一步',
    doneBtnText: '完成',
    steps: steps.map(step => ({
      element: step.element,
      popover: {
        title: step.popover.title,
        description: step.popover.description,
        side: step.popover.side || 'bottom'
      }
    }))
  }
}
```

### 3. 组件属性说明

`GuideButton` 组件支持以下属性：

- `pageKey` (string, 必需): 页面标识，用于区分不同页面的指引配置
- `autoStart` (boolean, 可选): 是否自动开始指引（首次访问时），默认为 `false`

示例：

```vue
<!-- 手动触发 -->
<GuideButton page-key="planManage" />

<!-- 首次访问自动开始 -->
<GuideButton page-key="planManage" :auto-start="true" />
```

## 已配置的页面

目前已经为以下页面配置了操作指引：

1. **预案管理页面** (`planManage`)
   - 预案类型树
   - 搜索功能
   - 新增预案按钮
   - 预案列表

2. **预案表单页面** (`planForm`)
   - 步骤导航
   - 预案信息表单
   - 操作按钮

3. **应急列表页面** (`emergencyList`)
   - 搜索功能
   - 应急事件列表

4. **配置表单管理页面** (`configFormManage`)
   - 搜索功能
   - 新增表单按钮
   - 表单列表

## 本地存储

指引功能使用 `localStorage` 记录用户是否已完成指引：

- 存储键名: `emergency_guide_completed`
- 存储格式: JSON 数组，包含已完成的页面标识

用户完成指引后，下次访问同一页面时不会自动弹出指引（除非清除本地存储）。

## 自定义配置

### 修改指引样式

`driver.js` 的样式可以通过全局 CSS 覆盖：

```scss
// 自定义指引样式
.driver-popover {
  // 自定义样式
}
```

### 清除指引记录

如果需要清除所有指引完成记录，可以调用：

```typescript
import { clearGuideCompleted } from '@/views/emergencyManage/config/guideConfig'

clearGuideCompleted()
```

## 注意事项

1. **元素选择器**: 确保 CSS 选择器能正确找到目标元素，建议使用类名或 ID
2. **元素加载时机**: 如果页面元素是异步加载的，可能需要延迟触发指引
3. **Drawer/Dialog**: 在 Drawer 或 Dialog 中使用时，确保在组件显示后再触发指引
4. **响应式布局**: 确保指引在不同屏幕尺寸下都能正常显示

## 扩展功能

### 添加更多页面指引

1. 在 `guideConfig.ts` 中定义新的指引步骤配置
2. 在 `getGuideConfig` 函数中添加对应的 case
3. 在目标页面中引入并使用 `GuideButton` 组件

### 添加条件判断

可以在 `GuideButton` 组件中添加条件判断，例如根据用户角色显示不同的指引：

```vue
<GuideButton 
  v-if="userRole === 'newUser'" 
  page-key="planManage" 
  :auto-start="true" 
/>
```

## 技术栈

- **driver.js**: 用户引导库
- **Vue 3**: 前端框架
- **Element Plus**: UI 组件库
- **TypeScript**: 类型支持

## 参考文档

- [driver.js 官方文档](https://driverjs.com/)
- [Element Plus 文档](https://element-plus.org/)

