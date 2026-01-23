# 策略类与 Hook 关系说明

## 一、架构概述

项目中存在两套不同的架构模式处理机制：

### 1. **策略类（Strategy Classes）** - `UI/src/engine/strategies/`
- `PatternAStrategy.ts` - Pattern A 策略实现
- `PatternBStrategy.ts` - Pattern B 策略实现
- `PatternCStrategy.ts` - Pattern C 策略实现
- `PatternDStrategy.ts` - Pattern D 策略实现
- `StrategyResolver.ts` - 策略解析器（根据 pattern 选择策略）

**职责：**
- 实现不同架构模式的数据加载逻辑
- 提供统一的 `PatternStrategy` 接口
- 处理树数据加载、实体列表加载、拖拽操作

### 2. **Hook（Composable）** - `UI/src/hooks/web/usePatternStrategy.ts`
- `usePatternStrategy` - 模式策略 Hook

**职责：**
- 提供模式配置和判断（isPatternA/B/C/D）
- 提供模式相关的计算属性（leftTreeType, dragBehavior 等）
- 管理视图列表和激活视图
- 处理拖拽行为判断

## 二、关系分析

### 当前状态：**两套机制独立存在，未直接调用**

```
┌─────────────────────────────────────────────────────────┐
│ usePatternStrategy (Hook)                                │
│ - 提供模式配置和判断                                      │
│ - 管理视图和激活状态                                      │
│ - 处理拖拽行为判断                                        │
│                                                          │
│ 被调用：MultiTabDataManagementPage.vue                   │
└─────────────────────────────────────────────────────────┘
                    ↓ 使用
┌─────────────────────────────────────────────────────────┐
│ MultiTabDataManagementPage.vue                          │
│ - 使用 usePatternStrategy 获取模式配置                   │
│ - 使用 useCategoryTree 加载分类树                        │
│ - 使用 useEntityList 加载实体列表                        │
│ - 使用 useDragDrop 处理拖拽                              │
└─────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────┐
│ StrategyResolver + PatternXStrategy (策略类)              │
│ - PatternAStrategy: 实现 Pattern A 的数据加载逻辑         │
│ - PatternBStrategy: 实现 Pattern B 的数据加载逻辑         │
│ - PatternCStrategy: 实现 Pattern C 的数据加载逻辑         │
│ - PatternDStrategy: 实现 Pattern D 的数据加载逻辑         │
│                                                          │
│ 被调用：DataLoader → StrategyResolver                     │
└─────────────────────────────────────────────────────────┘
                    ↓ 使用
┌─────────────────────────────────────────────────────────┐
│ DataLoader                                               │
│ - 使用 StrategyResolver 根据 pattern 选择策略             │
│ - 调用策略类的 loadTreeData、loadEntityList 等方法       │
│                                                          │
│ 被调用：useDataLoader Hook                               │
└─────────────────────────────────────────────────────────┘
```

### 关键发现

1. **`usePatternStrategy` 不直接调用策略类**
   - `usePatternStrategy` 只负责提供模式配置和判断
   - 不负责数据加载

2. **策略类通过 `DataLoader` 被调用**
   - `DataLoader` 使用 `StrategyResolver` 根据 pattern 选择策略
   - `useDataLoader` Hook 使用 `DataLoader` 加载数据
   - **但当前 `MultiTabDataManagementPage` 没有使用 `useDataLoader`**

3. **当前实际使用的数据加载方式**
   - `useCategoryTree` - 加载分类树
   - `useEntityList` - 加载实体列表
   - `useDragDrop` - 处理拖拽
   - **这些 Hook 直接调用 API，不通过策略类**

## 三、调用关系图

### 实际调用链（当前）

```
MultiTabDataManagementPage.vue
  ├─ usePatternStrategy
  │   └─ 提供模式配置和判断（isPatternA/B/C/D, dragBehavior 等）
  │
  ├─ useCategoryTree
  │   └─ 直接调用 API 加载分类树（不通过策略类）
  │
  ├─ useEntityList
  │   └─ 直接调用 API 加载实体列表（不通过策略类）
  │
  └─ useDragDrop
      └─ 直接调用 API 处理拖拽（不通过策略类）
```

### 设计中的调用链（未使用）

```
useDataLoader
  └─ DataLoader
      └─ StrategyResolver.resolve(pattern)
          └─ PatternXStrategy
              ├─ loadTreeData()
              ├─ loadEntityList()
              └─ handleDrag()
```

## 四、问题分析

### 问题1：两套机制重复

- **策略类**：实现了完整的数据加载逻辑（但未被使用）
- **现有 Hook**：直接调用 API，不通过策略类

### 问题2：代码不一致

- 策略类中的逻辑可能与实际使用的 Hook 逻辑不一致
- 如果修改了模式行为，需要同时修改两处

### 问题3：策略类未被使用

- `PatternAStrategy`、`PatternBStrategy` 等类已实现但未被调用
- `StrategyResolver` 已实现但未被使用
- `DataLoader` 和 `useDataLoader` 可能也未在实际页面中使用

## 五、建议

### 方案A：统一使用策略类（推荐）

**优点：**
- 统一数据加载逻辑
- 策略类已实现，可以直接使用
- 代码更清晰，职责分离

**实施步骤：**
1. 修改 `useCategoryTree`、`useEntityList`、`useDragDrop` 使用策略类
2. 或统一使用 `useDataLoader`，它内部使用策略类
3. 移除直接调用 API 的逻辑

### 方案B：移除策略类（如果不需要）

**如果策略类确实不需要：**
1. 删除 `UI/src/engine/strategies/` 目录
2. 删除 `StrategyResolver.ts`
3. 删除 `DataLoader.ts`（如果只用于策略类）
4. 保持现有的 Hook 直接调用 API 的方式

### 方案C：保持现状（不推荐）

**如果暂时不重构：**
- 需要确保策略类和现有 Hook 的逻辑保持一致
- 需要文档说明两套机制的关系和使用场景

## 六、结论

**当前关系：**
- `usePatternStrategy` 和策略类**没有直接调用关系**
- 它们是**两套独立的机制**：
  - `usePatternStrategy`：提供模式配置和判断
  - 策略类：提供数据加载逻辑（但未被使用）

**建议：**
- 如果策略类需要保留，应该统一使用它们
- 如果不需要，可以移除以减少代码复杂度
- 需要根据实际需求决定采用哪种方案
