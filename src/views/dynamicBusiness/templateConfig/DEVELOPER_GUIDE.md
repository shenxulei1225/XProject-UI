# 页面模板可视化配置界面 - 开发者文档

## 目录

- [概述](#概述)
- [架构设计](#架构设计)
- [组件说明](#组件说明)
- [Hooks说明](#hooks说明)
- [API接口](#api接口)
- [数据流](#数据流)
- [测试指南](#测试指南)
- [开发规范](#开发规范)

## 概述

页面模板可视化配置界面是一个Vue 3组件系统，用于提供可视化的页面模板配置功能。系统采用组件化设计，使用Composition API和TypeScript实现。

### 技术栈

- **框架**：Vue 3 (Composition API)
- **语言**：TypeScript
- **UI库**：Element Plus
- **测试框架**：Vitest
- **构建工具**：Vite
- **拖拽库**：SortableJS
- **工具库**：@vueuse/core

### 优化特性（v2.0）

- ✅ 类型安全的验证规则配置
- ✅ 带过期时间的缓存管理
- ✅ 数据清洗和验证
- ✅ 指数退避重试策略
- ✅ 性能监控和统计
- ✅ 完善的错误处理和日志
- ✅ 拖拽排序功能
- ✅ 优化的骨架屏加载

### 目录结构

```
templateConfig/
├── components/          # 组件目录
│   ├── TemplateSelector.vue
│   ├── TemplateCard.vue
│   ├── TemplateDetailDialog.vue
│   ├── TemplateConfigurator.vue
│   ├── ConfigForm.vue
│   ├── TabEditor.vue
│   ├── FieldSelector.vue
│   └── TemplatePreview.vue
├── hooks/               # Hooks目录
│   ├── useTemplateLoader.ts
│   ├── useConfigValidator.ts
│   ├── useTemplatePreview.ts
│   └── useConfigGenerator.ts
├── utils/               # 工具类目录（新增）
│   ├── cacheManager.ts
│   ├── dataSanitizer.ts
│   ├── errorHandler.ts
│   ├── exponentialBackoff.ts
│   └── performanceMonitor.ts
├── config/              # 配置文件目录（新增）
│   ├── validationRules.ts
│   └── errorMessages.ts
├── i18n/                # 国际化目录（新增）
│   ├── index.ts
│   └── zh-CN.ts
├── services/            # 服务目录
│   └── templateService.ts
├── __tests__/           # 测试目录
│   └── utils/           # 工具类测试（新增）
│   ├── integration.test.ts
│   ├── validation.integration.test.ts
│   ├── preview.integration.test.ts
│   ├── error-scenarios.test.ts
│   ├── performance.test.ts
│   └── e2e.test.ts
├── index.vue            # 主入口组件
├── HOW_TO_USE.md        # 用户使用指南
├── DEVELOPER_GUIDE.md   # 开发者文档
└── README.md            # 项目说明
```

## 架构设计

### 整体架构

系统采用分层架构设计：

```
┌─────────────────────────────────────┐
│         组件层 (Components)          │
│  TemplateSelector, ConfigForm, etc. │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         逻辑层 (Hooks)               │
│  useTemplateLoader, useConfigValidator│
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│         服务层 (Services)           │
│      TemplateService, API           │
└─────────────────────────────────────┘
```

### 数据流

1. **模板加载流程**：
   ```
   TemplateSelector → useTemplateLoader → API → 模板列表
   ```

2. **配置流程**：
   ```
   ConfigForm → useConfigValidator → 验证结果
   ConfigForm → useTemplatePreview → 预览数据
   ```

3. **应用流程**：
   ```
   TemplateConfigurator → useConfigGenerator → API → 保存结果
   ```

## 组件说明

### TemplateSelector

模板选择器组件，用于展示和选择页面模板。

**Props**：
- `visible: boolean` - 控制对话框显示

**Events**：
- `update:visible` - 更新显示状态
- `select` - 选择模板事件

**使用示例**：
```vue
<TemplateSelector
  v-model:visible="selectorVisible"
  @select="handleTemplateSelect"
/>
```

### TemplateConfigurator

模板配置器主组件，提供配置界面和预览功能。

**Props**：
- `template: PageTemplate` - 选中的模板
- `visible: boolean` - 控制对话框显示

**Events**：
- `update:visible` - 更新显示状态
- `apply` - 应用模板事件

**使用示例**：
```vue
<TemplateConfigurator
  v-model:visible="configuratorVisible"
  :template="selectedTemplate"
  @apply="handleApply"
/>
```

### ConfigForm

配置表单组件，用于编辑模板参数。

**Props**：
- `modelValue: ConfigFormData` - 表单数据
- `errors: Record<string, string>` - 验证错误

**Events**：
- `update:modelValue` - 更新表单数据

**使用示例**：
```vue
<ConfigForm
  v-model="formData"
  :errors="errors"
/>
```

### TemplatePreview

模板预览组件，实时显示配置效果。

**Props**：
- `preview: PreviewData` - 预览数据

**使用示例**：
```vue
<TemplatePreview :preview="preview" />
```

## Hooks说明

### useTemplateLoader

模板加载Hook，用于加载和管理页面模板。

**返回值**：
- `templates: Ref<PageTemplate[]>` - 模板列表
- `loading: Ref<boolean>` - 加载状态
- `error: Ref<Error | null>` - 错误信息
- `loadTemplates: () => Promise<void>` - 加载模板函数
- `reload: () => Promise<void>` - 重新加载函数

**使用示例**：
```typescript
const { templates, loading, error, loadTemplates } = useTemplateLoader()

onMounted(() => {
  loadTemplates()
})
```

### useConfigValidator

配置验证Hook，用于验证配置数据的合法性。

**参数**：
- `formData: Ref<ConfigFormData>` - 表单数据

**返回值**：
- `errors: Ref<Record<string, string>>` - 验证错误
- `validating: Ref<boolean>` - 验证状态
- `validate: () => Promise<boolean>` - 验证函数
- `validatePageName: () => boolean` - 验证页面名称
- `validateBusinessType: () => Promise<boolean>` - 验证业务类型
- `validateTabs: () => boolean` - 验证Tab列表
- `validateFields: () => boolean` - 验证字段列表
- `clearErrors: () => void` - 清除所有错误
- `clearError: (field: string) => void` - 清除指定字段错误

**使用示例**：
```typescript
const formData = ref<ConfigFormData>({...})
const { validate, errors } = useConfigValidator(formData)

const handleApply = async () => {
  const valid = await validate()
  if (valid) {
    // 应用模板
  }
}
```

### useTemplatePreview

模板预览Hook，用于生成和更新预览数据。

**参数**：
- `formData: Ref<ConfigFormData>` - 表单数据

**返回值**：
- `preview: Ref<PreviewData>` - 预览数据
- `updatePreview: () => void` - 立即更新预览
- `debouncedUpdate: () => void` - 防抖更新预览

**使用示例**：
```typescript
const formData = ref<ConfigFormData>({...})
const { preview } = useTemplatePreview(formData)

// 预览数据会自动响应formData的变化（300ms防抖）
```

### useConfigGenerator

配置生成Hook，用于生成PageConfig JSON。

**参数**：
- `formData: Ref<ConfigFormData>` - 表单数据
- `template: PageTemplate` - 模板对象

**返回值**：
- `generateConfig: () => PageConfig` - 生成配置函数

**使用示例**：
```typescript
const { generateConfig } = useConfigGenerator(formData, template)
const config = generateConfig()
```

## API接口

### 获取页面模板列表

**接口**：`GET /api/templates/page-templates`

**响应**：
```typescript
interface GetPageTemplatesResponse {
  code: number
  data: PageTemplate[]
  msg: string
}
```

### 获取模板详情

**接口**：`GET /api/templates/page-templates/{templateId}`

**响应**：
```typescript
interface GetTemplateDetailResponse {
  code: number
  data: PageTemplate
  msg: string
}
```

### 应用模板

**接口**：`POST /system/page-config/apply-template`

**请求**：
```typescript
interface ApplyTemplateRequest {
  menuId: number
  templateId: string
  config: {
    pageName: string
    businessType: string
    tabs: TabConfig[]
    fields: string[]
  }
}
```

**响应**：
```typescript
interface ApplyTemplateResponse {
  code: number
  data: {
    pageConfigId: number
  }
  msg: string
}
```

## 数据流

### 模板加载流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant TS as TemplateSelector
    participant TL as useTemplateLoader
    participant API as API
    
    U->>TS: 打开模板选择对话框
    TS->>TL: loadTemplates()
    TL->>API: GET /api/templates/page-templates
    API-->>TL: 返回模板列表
    TL-->>TS: 更新templates
    TS-->>U: 显示模板卡片
```

### 配置验证流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant CF as ConfigForm
    participant CV as useConfigValidator
    participant API as BusinessTypeAPI
    
    U->>CF: 填写配置
    CF->>CV: validate()
    CV->>CV: 验证页面名称
    CV->>CV: 验证Tab列表
    CV->>API: 检查业务类型
    API-->>CV: 返回检查结果
    CV-->>CF: 返回验证结果
    CF-->>U: 显示错误提示
```

### 模板应用流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant TC as TemplateConfigurator
    participant CG as useConfigGenerator
    participant API as PageConfigAPI
    
    U->>TC: 点击"应用"按钮
    TC->>CG: generateConfig()
    CG-->>TC: 返回PageConfig
    TC->>API: POST /system/page-config/apply-template
    API-->>TC: 返回结果
    TC-->>U: 显示成功提示
```

## 测试指南

### 运行测试

```bash
# 运行所有测试
npm run test

# 运行特定测试文件
npm run test preview.integration.test.ts

# 运行测试并查看覆盖率
npm run test:coverage
```

### 测试类型

1. **单元测试**：测试单个组件或Hook的功能
2. **集成测试**：测试组件之间的交互
3. **E2E测试**：测试完整的用户流程
4. **性能测试**：测试性能指标

### 测试文件说明

- `integration.test.ts` - 完整流程集成测试
- `validation.integration.test.ts` - 配置验证集成测试
- `preview.integration.test.ts` - 实时预览集成测试
- `error-scenarios.test.ts` - 错误场景测试
- `performance.test.ts` - 性能测试
- `e2e.test.ts` - E2E测试

## 开发规范

### 代码风格

1. **使用TypeScript**：所有代码使用TypeScript编写
2. **使用Composition API**：优先使用Composition API而非Options API
3. **组件命名**：使用PascalCase命名组件
4. **Hook命名**：使用camelCase命名，以`use`开头
5. **Props接口**：使用`interface`定义Props类型

### 组件开发规范

1. **单一职责**：每个组件只负责一个功能
2. **Props验证**：使用TypeScript类型定义Props
3. **事件命名**：使用kebab-case命名事件
4. **样式作用域**：使用`scoped`样式

### Hook开发规范

1. **返回值**：使用对象返回多个值
2. **响应式数据**：使用`ref`或`reactive`创建响应式数据
3. **副作用**：在`onMounted`或`watch`中处理副作用
4. **错误处理**：使用try-catch处理异步错误

### 测试规范

1. **测试覆盖率**：保持测试覆盖率在80%以上
2. **测试命名**：使用描述性的测试名称
3. **测试组织**：使用`describe`组织相关测试
4. **Mock数据**：使用Mock数据避免依赖外部服务

### 性能优化

1. **防抖**：使用防抖优化频繁更新的操作（如预览更新）
2. **缓存**：缓存模板列表避免重复加载
3. **懒加载**：按需加载组件和资源
4. **虚拟滚动**：对于长列表使用虚拟滚动

### 错误处理

1. **用户友好**：错误提示使用中文，清晰明确
2. **错误恢复**：提供重试机制
3. **错误日志**：记录错误日志便于调试
4. **边界情况**：处理null、undefined等边界情况

## 常见问题

### Q1: 如何添加新的模板类型？

A: 在`.kiro/specs/动态业务管理/多视图模板系统/模板配置数据/页面模板/`目录下添加新的JSON模板文件，系统会自动加载。

### Q2: 如何自定义验证规则？

A: 在`useConfigValidator` Hook中添加新的验证函数，并在`validate`方法中调用。

### Q3: 如何扩展预览功能？

A: 修改`useTemplatePreview` Hook的`generatePreview`方法，添加新的预览数据字段。

### Q4: 如何添加新的配置字段？

A: 在`ConfigFormData`接口中添加新字段，在`ConfigForm`组件中添加对应的表单控件，在`useConfigValidator`中添加验证逻辑。

## 贡献指南

1. **代码提交**：使用Conventional Commits规范提交代码
2. **代码审查**：所有代码变更需要经过代码审查
3. **测试要求**：新功能需要添加相应的测试用例
4. **文档更新**：更新相关文档说明新功能

## 参考资料

- [Vue 3 文档](https://vuejs.org/)
- [Element Plus 文档](https://element-plus.org/)
- [Vitest 文档](https://vitest.dev/)
- [TypeScript 文档](https://www.typescriptlang.org/)

---

**最后更新**：2026-01-18

