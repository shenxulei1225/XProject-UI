# 页面模板引擎

页面模板引擎用于解析页面模板 JSON 配置，动态生成页面组件和数据加载逻辑。

## 目录结构

```
engine/
├── ConfigParser.ts          # 配置解析器
├── TemplateEngine.ts        # 模板引擎核心
├── types.ts                 # 类型定义
├── index.ts                 # 导出文件
├── __tests__/              # 测试文件
│   ├── ConfigParser.test.ts
│   └── TemplateEngine.test.ts
└── README.md               # 本文件
```

## 核心组件

### ConfigParser（配置解析器）

负责解析 PageConfig JSON，提取页面元数据。

#### 主要方法

- `parse(pageConfig)` - 解析页面配置
- `parseViews(views)` - 解析视图配置
- `parseLayout(layout)` - 解析布局配置
- `parseSections(sections)` - 解析区域配置
- `validate(config)` - 验证配置有效性
- `getDefaultView(config)` - 获取默认视图
- `getViewById(config, viewId)` - 根据ID获取视图
- `getSectionById(config, sectionId)` - 根据ID获取区域

### TemplateEngine（模板引擎）

负责加载、解析和验证页面配置，提供页面组件路径。

#### 主要方法

- `parseConfig(menuId)` - 完整的配置加载和解析流程
- `getComponentPath(config)` - 获取页面组件路径
- `loadPageConfig(menuId)` - 从后端API加载页面配置
- `validateConfig(config)` - 验证配置有效性
- `getDefaultView(config)` - 获取默认视图
- `getViewById(config, viewId)` - 根据ID获取视图
- `getSectionById(config, sectionId)` - 根据ID获取区域

## 使用示例

### 基本用法

```typescript
import { ConfigParser } from '@/engine'
import type { PageConfig } from '@/engine'

// 创建解析器实例
const parser = new ConfigParser()

// 解析页面配置
const pageConfig: PageConfig = {
  pageType: 'multi-tab-data-management',
  config: {
    pageName: '设备管理',
    views: [
      {
        id: 'equipment-view',
        name: '设备视图',
        pattern: 'B',
        leftTreeBusinessType: 'equipment'
      },
      {
        id: 'region-view',
        name: '区域视图',
        pattern: 'C',
        leftTreeBusinessType: 'region'
      }
    ],
    defaultView: 'equipment-view'
  }
}

// 解析配置
const parsedConfig = parser.parse(pageConfig)

// 验证配置
parser.validate(parsedConfig)

// 获取默认视图
const defaultView = parser.getDefaultView(parsedConfig)
console.log('默认视图:', defaultView)

// 根据ID获取视图
const regionView = parser.getViewById(parsedConfig, 'region-view')
console.log('区域视图:', regionView)
```

### 解析多Tab页面配置

```typescript
const multiTabConfig: PageConfig = {
  pageType: 'multi-tab-data-management',
  config: {
    pageName: '设备管理',
    views: [
      {
        id: 'equipment-view',
        name: '设备视图',
        pattern: 'B',
        leftTreeBusinessType: 'equipment'
      },
      {
        id: 'region-view',
        name: '区域视图',
        pattern: 'C',
        leftTreeBusinessType: 'region'
      }
    ],
    defaultView: 'equipment-view',
    layout: {
      type: 'left-tree-right-list',
      leftWidth: '300px',
      rightWidth: 'auto'
    }
  }
}

const parsed = parser.parse(multiTabConfig)

console.log('页面类型:', parsed.pageType)
console.log('页面名称:', parsed.pageName)
console.log('视图列表:', parsed.views)
console.log('布局配置:', parsed.layout)
```

### 解析单模式页面配置

```typescript
const singlePatternConfig: PageConfig = {
  pageType: 'single-pattern-page',
  config: {
    pageName: '人员管理',
    views: [
      {
        id: 'personnel-view',
        name: '人员视图',
        pattern: 'A',
        leftTreeBusinessType: 'personnel'
      }
    ]
  }
}

const parsed = parser.parse(singlePatternConfig)
```

### 解析混合模式页面配置（大屏/驾驶舱）

```typescript
const dashboardConfig: PageConfig = {
  pageType: 'mixed-pattern-dashboard',
  config: {
    pageName: '设备驾驶舱',
    sections: [
      {
        sectionId: 'stat-1',
        sectionName: '设备总数',
        sectionType: 'stat-card',
        position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 },
        config: { title: '设备总数', value: 1000 }
      },
      {
        sectionId: 'chart-1',
        sectionName: '设备分布',
        sectionType: 'chart',
        position: { row: 0, col: 1, rowSpan: 2, colSpan: 2 },
        config: { chartType: 'pie' }
      }
    ],
    layout: {
      type: 'grid'
    }
  }
}

const parsed = parser.parse(dashboardConfig)

console.log('区域列表:', parsed.sections)

// 根据ID获取区域
const statSection = parser.getSectionById(parsed, 'stat-1')
console.log('统计卡片区域:', statSection)
```

### 错误处理

```typescript
try {
  const parsed = parser.parse(pageConfig)
  parser.validate(parsed)
} catch (error) {
  console.error('配置解析失败:', error.message)
  // 显示错误提示给用户
}
```

## 配置验证规则

ConfigParser 会验证以下规则：

1. **页面类型验证**
   - pageType 必须是 `multi-tab-data-management`、`single-pattern-page` 或 `mixed-pattern-dashboard` 之一

2. **多Tab页面验证**
   - 多Tab页面必须至少包含1个视图
   - 每个视图必须有 pattern 字段
   - pattern 必须是 A、B、C、D 之一
   - 如果指定了 defaultViewId，必须存在于视图列表中

3. **混合模式页面验证**
   - 混合模式页面必须至少包含1个区域
   - 区域类型必须是 `stat-card`、`chart`、`list`、`tree`、`map` 之一
   - 区域必须有位置配置
   - 位置配置的 row、col、rowSpan、colSpan 必须有效

## 类型定义

### PageType

```typescript
type PageType = 'multi-tab-data-management' | 'single-pattern-page' | 'mixed-pattern-dashboard'
```

### LayoutType

```typescript
type LayoutType = 'left-tree-right-list' | 'left-tree-right-panel' | 'grid'
```

### SectionType

```typescript
type SectionType = 'stat-card' | 'chart' | 'list' | 'tree' | 'map'
```

### PageConfig

```typescript
interface PageConfig {
  pageType: PageType
  config: {
    pageName?: string
    views?: ViewConfig[]
    defaultView?: string
    layout?: LayoutConfig
    sections?: SectionConfig[]
    [key: string]: any
  }
}
```

### ParsedPageConfig

```typescript
interface ParsedPageConfig {
  pageType: PageType
  pageName: string
  views: ParsedViewConfig[]
  defaultViewId?: string
  layout: LayoutConfig
  sections: ParsedSectionConfig[]
}
```

## 测试

运行测试：

```bash
cd UI
npx vitest run src/engine/__tests__/ConfigParser.test.ts
```

查看测试覆盖率：

```bash
npx vitest run src/engine/__tests__/ConfigParser.test.ts --coverage
```

## 相关文档

- [需求文档](.kiro/specs/动态业务管理/页面模板引擎/requirements.md)
- [设计文档](.kiro/specs/动态业务管理/页面模板引擎/design.md)
- [任务清单](.kiro/specs/动态业务管理/页面模板引擎/tasks.md)

## 下一步

- [ ] 实现 TemplateEngine 类（任务 1.2.1）
- [ ] 实现 ComponentFactory 类（任务 1.3.1）
- [ ] 实现 DataLoader 类（任务 2.3.1）
- [ ] 实现 StrategyResolver 类（任务 2.1.1）
