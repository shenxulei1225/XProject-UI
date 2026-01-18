# 页面模板可视化配置界面

## 概述

本模块提供可视化的页面模板配置界面，让用户能够通过图形化界面选择、预览和应用页面模板。

## 已完成功能（任务 2.1）

### ✅ 2.1.1 TemplateCard 组件

**位置**: `components/TemplateCard.vue`

**功能**:
- 显示模板卡片 UI（名称、图标、描述、标签）
- 悬停效果和选中效果
- 点击选择和查看详情功能

**使用示例**:
```vue
<TemplateCard
  :template="template"
  :selected="false"
  @select="handleSelect"
  @view-detail="handleViewDetail"
/>
```

### ✅ 2.1.2 TemplateSelector 组件

**位置**: `components/TemplateSelector.vue`

**功能**:
- 模板选择对话框
- 网格布局展示所有模板
- 集成模板加载和详情查看

**使用示例**:
```vue
<TemplateSelector
  v-model:visible="visible"
  @select="handleTemplateSelect"
/>
```

### ✅ 2.1.3 TemplateDetailDialog 组件

**位置**: `components/TemplateDetailDialog.vue`

**功能**:
- 显示模板详细信息
- 展示 Tab 结构和字段列表
- "使用此模板"按钮

**使用示例**:
```vue
<TemplateDetailDialog
  v-model:visible="visible"
  :template="template"
  @use-template="handleUseTemplate"
/>
```

### ✅ 2.1.4 useTemplateLoader Hook

**位置**: `hooks/useTemplateLoader.ts`

**功能**:
- 从 API 加载模板列表
- 模板缓存机制
- 错误处理和加载状态管理

**使用示例**:
```typescript
import { useTemplateLoader } from './hooks/useTemplateLoader'

const { templates, loading, error, loadTemplates, getTemplateById } = useTemplateLoader()

// 手动加载模板
await loadTemplates()

// 根据 ID 获取模板
const template = getTemplateById('template-001')
```

## API 接口

### PageTemplateApi

**位置**: `@/api/system/pageTemplate`

**方法**:
- `getPageTemplates()`: 获取所有页面模板
- `getTemplateDetail(templateId)`: 获取模板详情
- `applyTemplate(data)`: 应用模板创建页面配置

## 类型定义

### PageTemplate

```typescript
interface PageTemplate {
  templateId: string          // 模板 ID
  templateName: string        // 模板名称
  templateVersion: string     // 模板版本
  templateType: 'page'        // 模板类型
  pageType: string            // 页面类型
  pageName: string            // 页面名称
  pageDescription: string     // 页面描述
  config: any                 // 配置内容
  author: string              // 作者
  tags: string[]              // 标签
  createTime: string          // 创建时间
}
```

### TabConfig

```typescript
interface TabConfig {
  id: string                  // Tab ID
  name: string                // Tab 名称
  pattern: 'A' | 'B' | 'C' | 'D'  // 架构模式
  leftTreeBusinessType?: string   // 左侧树业务类型
  displayOrder: number        // 显示顺序
}
```

## 测试

所有组件和 Hook 都包含完整的单元测试：

- `components/__tests__/TemplateCard.test.ts`
- `components/__tests__/TemplateDetailDialog.test.ts`
- `components/__tests__/TemplateSelector.test.ts`
- `hooks/__tests__/useTemplateLoader.test.ts`

**运行测试**:
```bash
npx vitest run src/views/dynamicBusiness/templateConfig
```

## 待实现功能

### 任务 2.2 - 模板配置功能
- ConfigForm 组件
- TabEditor 组件
- FieldSelector 组件
- useConfigValidator Hook

### 任务 2.3 - 模板预览功能
- TemplatePreview 组件
- useTemplatePreview Hook

### 任务 2.4 - 模板应用功能
- TemplateConfigurator 组件
- useConfigGenerator Hook

## 目录结构

```
templateConfig/
├── components/
│   ├── __tests__/
│   │   ├── TemplateCard.test.ts
│   │   ├── TemplateDetailDialog.test.ts
│   │   └── TemplateSelector.test.ts
│   ├── TemplateCard.vue
│   ├── TemplateDetailDialog.vue
│   └── TemplateSelector.vue
├── hooks/
│   ├── __tests__/
│   │   └── useTemplateLoader.test.ts
│   └── useTemplateLoader.ts
├── index.vue
└── README.md
```

## 注意事项

1. **模板缓存**: useTemplateLoader 使用 Map 缓存模板数据，避免重复加载
2. **错误处理**: 所有 API 调用都包含错误处理和用户友好的提示
3. **响应式设计**: 组件支持不同屏幕尺寸的自适应布局
4. **中文优先**: 所有用户界面文本和提示信息使用中文

## 相关文档

- 需求文档: `.kiro/specs/动态业务管理/页面模板可视化配置界面/requirements.md`
- 设计文档: `.kiro/specs/动态业务管理/页面模板可视化配置界面/design.md`
- 任务清单: `.kiro/specs/动态业务管理/页面模板可视化配置界面/tasks.md`
