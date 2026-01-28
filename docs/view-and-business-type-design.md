## 视图与业务类型关系的设计分析

> 目标：梳理「视图（View）」「业务类型（BusinessType）」「分类体系（Category）」「模式 A/B/C/D」之间的真实关系，并分析是否有必要、以及如何在未来让视图从业务类型中“解耦”。

---

## 1. 当前设计现状梳理

### 1.1 核心对象

- **BusinessType（业务类型）**
  - 例：`equipment`（设备）、`task`（任务）、`person`（人员）、`workOrder`（工单）等。
  - 当前承担两类责任：
    1. **实体存储路由**：路由到具体实体表或存储策略（动态表、专用表等），例如 `equipment` → `biz_equipment`。
    2. **分类体系归属**：决定调用哪一套分类树，例如：
       - `equipment` → 设备分类树
       - `task` → 任务分类树
       - `region` → 区域分类树。

- **View（视图 / TabConfig）**
  - 每个视图目前大致包含：
    - `pattern`：A / B / C / D
    - `leftTreeBusinessType`：左侧树业务类型（当前被用作“分类体系的所有者”）
    - `rightContentBusinessType`：右侧实体业务类型（实体来源业务类型）
  - 在 Template Config 中，用户可以**分别选择**左树和右侧的 `BusinessTypeCode`。

- **Scene（EntityQueryScene）**
  - 用于统一后端查询意图，例如：
    - `PATTERN_A_CATEGORY_ENTITIES`：模式 A 点击分类 → 查实体列表
    - `PATTERN_B_CATEGORY_ENTITIES`：模式 B 分类汇总
    - `PATTERN_B_MODEL_ENTITIES`：模式 B 点击模型
    - `PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS`：模式 C 分类跨业务实体列表
    - `PATTERN_ABC_ALL_ENTITIES`：查看全部
  - `UI/Scene枚举设计与模式对应关系.md` 已定义每个 Scene 的必填参数和返回形态（LIST / TREE）。

### 1.2 前端关键流转

1. **视图配置阶段**
   - 在 Template Config 中，前端通过 `BusinessTypeApi` 获取业务类型列表：
     - 用户选择：
       - 左树业务类型：`editingTab.leftTreeBusinessType`
       - 右侧实体业务类型：`editingTab.rightContentBusinessType`

2. **运行时模式策略：`usePatternStrategy`**
   - 暴露：
     - `currentLeftTreeBusinessType`：
       - 如果视图配置了 `leftTreeBusinessType`，使用该值；
       - 否则回退到当前页面的 `businessType`。
     - `dmBusinessType`：
       - 右侧实体业务类型（即 `businessTypeCode` / `rightContentBusinessType`）。

3. **左侧分类树：`useCategoryTree`**
   - 接收 `viewBusinessTypeCode`（通常等于 `currentLeftTreeBusinessType`）：
   - 调用后端：
     - `CategoryApi.getCategoryTree({ businessTypeCode: viewBusinessTypeCode })`
     - 对应接口：`GET /system/category/tree?businessTypeCode=xxx`
   - 再通过 `normalizeTreeData` 和 `filteredCategoryTree` 做结构规范化与裁剪，得到左侧实际使用的分类树。

4. **右侧实体列表：`useEntityList`**
   - 计算有效实体业务类型：

     ```ts
     const effectiveBusinessType =
       patternStrategy.dmBusinessType.value || rightContentBusinessType.value || ''
     ```

   - 选择 Scene：
     - A：`PATTERN_A_CATEGORY_ENTITIES`
     - B：`PATTERN_B_MODEL_ENTITIES` / `PATTERN_B_CATEGORY_ENTITIES`
     - C：`PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS`
   - 调用统一接口：

     ```ts
     BusinessEntityApi.queryEntities({
       scene,
       businessTypeCode: effectiveBusinessType,
       categoryId,
       modelId,
       entitySourceBusinessType, // 仅模式 C 有意义
       ...
     })
     ```

### 1.3 后端关键流转

1. **统一入口：`ArchitecturePatternController.queryEntities`**
   - 接收：`scene + businessTypeCode + categoryId + modelId + entitySourceBusinessType + pageNo/pageSize + keyword`。
   - 将请求路由到 `EntityServiceImpl.queryEntities(...)`。

2. **模式 A：`PATTERN_A_CATEGORY_ENTITIES`（当前实现）**
   - 行为：
     - 要求 `categoryId`、`businessTypeCode` 必填；
     - 调用 `EntityCategoryRelationService.getCategoryEntityIds(categoryId)` 获取**当前分类**关联的实体 ID；
     - 使用 `entityService.get(id, businessTypeCode)` 按业务类型路由到对应存储策略，加载实体详情；
     - 返回实体列表（LIST）。
   - 当前版本只看“当前分类”，后续可扩展为“当前分类 + 子分类”。

3. **模式 B：`PATTERN_B_CATEGORY_ENTITIES / PATTERN_B_MODEL_ENTITIES`**
   - 分类视角：
     - 模型通过 `model-category` 与分类关联；
     - 将该分类下**所有关联模型**的实体进行汇总。
   - 模型视角：
     - 根据 `modelId + businessTypeCode` 查某一模型下的实体树。
   - 实体始终来自 `businessTypeCode` 对应的实体存储策略。

4. **模式 C：`PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS`**
   - 使用 `categoryId + entitySourceBusinessType`：
     - 递归获取“分类 + 子分类”ID 列表；
     - 汇总这些分类关联的所有实体 ID；
     - 调用 `entityService.getEntityTree(entitySourceBusinessType, null)` 获取指定业务类型下的完整实体树；
     - 通过 `filterEntitiesByIds` 在树上过滤出关联实体，保持树形结构。
   - 语义上允许“跨业务维度看实体”，但当前实体来源仍然是单一 `entitySourceBusinessType`。

---

## 2. 概念层面的“理想模型”

### 2.1 三个清晰的层次

从概念上，理想的抽象可以拆成三个层次：

1. **实体类型（Entity Type）**
   - 例：设备、任务、人员、工单等；
   - 决定实体数据的存储表和字段结构；
   - 对应当前代码中的 `rightContentBusinessType` / `dmBusinessType`。

2. **分类维度 / 分类体系（Classification Dimension / Category System）**
   - 设备分类、任务分类、区域分类、工艺单元分类等；
   - 本质上都是“给实体打标签的一棵树形维度”，只是业务含义不同；
   - 对应当前的 `leftTreeBusinessType`（命名上仍是“业务类型”，语义上更接近“分类系统/维度”）。

3. **视图（View）**
   - 组合某个维度、某种实体类型和一种模式，从而形成一个“观察角度”：

     ```ts
   interface ViewConfig {
       id: string
       name: string
       pattern: 'A' | 'B' | 'C' | 'D'
       categoryTypeCode: string          // 现在的 leftTreeBusinessType，对应某一类分类体系（设备分类/任务分类/区域分类等）
       entityBusinessTypeCode: string    // 现在的 rightContentBusinessType，对应实体来源业务类型
       // 将来可以扩展：
       // entityTypes: string[]           // 多实体类型视图
   }
     ```

   - “任务视图”“设备视图”“区域视图”本质上只是具体的 ViewConfig 实例，而不是“某个 BusinessType 的附属物”。

### 2.2 模式 A / B / C 在理想模型中的语义

- **模式 A（Category–Entity）**
  - 语义：用某个分类维度查看该维度下的实体列表。
  - 维度：`categoryTypeCode`（设备分类、任务分类、区域分类……）。
  - 实体类型：`entityBusinessTypeCode`（设备、任务等）。
  - 推荐约束：
    - 单一视图内只看一种实体类型（单一 `entityBusinessTypeCode`）；
    - 分类维度可自由选择：设备视图可以用“区域分类”维度，只要该维度与设备有业务含义。

- **模式 B（Category–Model–Entity）**
  - 语义：用“分类维度 + 模型”查看实体；
  - 分类维度同上（`categoryTypeCode`）；
  - 模式 B 特有的是：实体通过模型间接归类，分类挂模型，模型挂实体。

- **模式 C（Category = Entity）**
  - 语义：分类本身就是实体（例如区域分类本身是一个 `region` 实体），然后再挂其他实体（设备、任务等）。
  - 仍可理解为：
    - 维度：`categoryTypeCode`（区域体系）；
    - 实体类型：`entityBusinessTypeCode`（设备/任务等）。

---

## 3. 现实实现 vs 理想模型的差距

### 3.1 已经在靠近理想模型的部分

- 左树业务类型与右侧业务类型已经**可以分开配置**：
  - 左树：`leftTreeBusinessType` → 实际上在扮演“分类维度”的角色；
  - 右侧：`rightContentBusinessType` → 实体业务类型。
- Scene 已经把交互语义独立出来，不再通过“业务类型”推断意图：
  - A：分类 → 实体列表；
  - B：分类/模型 → 实体汇总；
  - C：分类 → 跨业务实体列表。
- 前后端最新逻辑中：
  - 实体关联与查询都统一按“右侧实体业务类型（`businessTypeCode`）”路由到对应存储策略；
  - `entitySourceBusinessType` 在绝大多数场景下已退化为 `businessTypeCode` 的别名（仅模式 C 仍保留显式语义）。

### 3.2 仍然绑定在“业务类型”上的部分

- **命名层面**
  - `leftTreeBusinessType` 从字面看仍然是“业务类型”，没有体现出“这是分类体系/维度”的真实角色。

- **数据模型层面**
  - 分类体系目前仍然按 `businessTypeCode` 划分：
    - 即“设备分类 = equipment 的分类”、“任务分类 = task 的分类”；
  - 这在快速搭建阶段很方便，但会限制以后抽象出“通用维度”（例如一个“区域分类”可以服务多个实体类型）。

---

## 4. 是否要让视图“脱离业务类型范畴”的利弊分析

### 4.1 潜在好处

1. **概念更清晰**
   - 视图 = 维度 + 对象 + 模式；
   - BusinessType 仍作为通用的“业务语境”标识，但在视图/模式设计层面，我们显式区分：
     - **分类类型（categoryTypeCode）**：哪一种分类体系/维度；
     - **实体业务类型（entityBusinessTypeCode / entityBusinessTypeCodes）**：当前视图关注的实体来源业务类型集合；
   - 这样可以在保持 `businessTypeCode` 通用性的前提下，让“视图如何看数据”这件事更加清晰。

2. **视图可重用**
   - 能自然支持多种组合：
     - “按区域看设备视图”（区域分类 + 设备实体）；
     - “按区域看任务视图”（区域分类 + 任务实体）；
     - “按工艺单元看设备视图”等。
   - 它们都是“维度 + 实体类型”的不同排列组合，而不是“BusinessType 派生的不同页面”。

3. **长远支持多实体类型视图**
   - 将来做“一个区域里同时看设备 + 任务”的视图时，可以让 `entityBusinessTypeCodes: string[]` 支持多个业务类型，再通过 UI 层（多 Tab / 卡片视图）来消化多业务复杂度；
   - 不会被“一个视图 = 一个 BusinessType”的旧模型限制。

### 4.2 风险与成本

1. **模型与命名层面的改动**
   - 例如：`leftTreeBusinessType` → `classificationSystemCode`（或类似更语义化的命名）；
   - 分类表与 BusinessType 的关系也需要抽象出“维度”的概念（至少在语义上）。

2. **配置心智的迁移成本**
   - 旧观念：
     - “这个视图就是设备业务的视图（`businessType=equipment`）”；
   - 新观念：
     - “这个视图使用设备分类维度 + 设备实体类型”；
   - 对已有实现者和配置者需要一个心智迁移过程。

3. **当前阶段需求匹配度**
   - 如果近期还没有“多实体类型视图”的硬需求，提前大规模改造会显得“概念超前于需求”，带来复杂度但短期收益有限。

---

## 5. 建议：短期策略与中期演进方向

### 5.1 短期（不立刻大改结构的前提下）

在不动大骨架的情况下，先在文档和新代码中固化当前被证明正确的“真实定义”：

- **模式 A / B / C 的统一定义**

  > 模式 A / B / C 都以「右侧选中的 `businessTypeCode`」为唯一实体来源。  
  > 无论左侧点的是分类还是模型，筛选和拖动操作的对象始终是这一种实体类型。  
  > 拖动操作也只会建立“右侧实体（或其模型）与左侧分类体系”的关联关系。

- **在 scene 文档中增加术语解释**
  - `leftTreeBusinessType`：
    - 在语义上视为“分类体系所属业务”，即 **分类维度 / Category System 的归属**；
  - `rightContentBusinessType` / `businessTypeCode`：
    - 明确为“实体业务类型”，即 **实体来源的 `BusinessType`**。

- **在新代码注释与内部文档中，优先使用“维度/视角”语言描述左树**
  - 例如：
    - “左侧树业务类型（实际对应一个分类体系/维度）”；
    - “viewBusinessTypeCode 用于分类树的业务空间，而非实体来源”。

### 5.2 中期（视图模型与 BusinessType 解耦时的可选路径）

如果未来要做结构化演进，可以考虑：

1. 在 ViewConfig 中显式引入：

   ```ts
   categoryTypeCode          // 替代 leftTreeBusinessType，更明确表达“分类类型/分类体系”
   entityBusinessTypeCode    // 替代 rightContentBusinessType（视图层的实体业务类型语义）
   entityBusinessTypeCodes?: string[] // 预留：多实体业务类型视图
   ```

2. 在后端分类模型中引入“维度 Code”：
   - 从 `businessTypeCode` 逐步迁移到更抽象的“维度编码”；
   - 对外提供：
     - `getCategoryTreeByDimension(dimensionCode)`；
   - 对内兼容一段时间的：
     - `getCategoryTree(businessTypeCode)`。

3. Scene 不必改名，只需微调参数解释：
   - `categoryId`：来自某个分类维度（`categoryTypeCode`）；
   - `businessTypeCode`：仍作为通用“业务上下文”，当前场景下通常用于路由实体业务类型；
   - `entitySourceBusinessType`：在模式 C 中可视为对 `businessTypeCode` 的细化语义（实体来源业务类型），中长期可以在 Scene/文档层统一为“实体业务类型”概念。

---

## 6. 结论（作为后续改造讨论的基础）

- **从概念设计上**：
  - 视图更合理的定义是：「从某个分类维度，去观察某种实体类型（或多种），并以某个模式呈现」；
  - 视图本身不必也不应该和某一个业务类型（BusinessType）强绑定。

- **从当前实现上**：
  - 左树业务类型与右侧实体业务类型已经可分离配置；
  - 前后端最新逻辑也已统一以“右侧实体业务类型（通过 `businessTypeCode` 传递）”为唯一实体来源，左树只决定分类体系；
  - `categoryTypeCode` 作为**前端显式可见的概念**，用于表示“左侧树使用哪一种分类类型/分类体系”，有助于前端理解“视图是从哪个维度看数据”；
  - `businessTypeCode` 在接口和存储层保持为**通用业务上下文标识**：前端只需理解为“当前所处的业务类型（设备/任务/人员…）”，后端在服务/策略层内部再根据场景将其细化为实体业务类型等更具体角色；
  - `entityBusinessTypeCode(s)`、`entitySourceBusinessType` 更偏向后端/架构层语义：主要用于实体存储路由和多业务视图设计，在当前阶段不强制暴露给前端，只在内部文档与模式设计中使用，未来可根据需要进一步统一为单一“实体业务类型”概念。

- **从演进节奏上**：
  - 短期可以通过文档与注释先固化“维度 + 实体 + 模式”的 mental model，而不急于重构所有类型和表结构；
  - 中期如有“多实体类型视图”“高度复用分类维度”等需求，再按本分析中提出的路径逐步实现“视图与 BusinessType 解耦”的结构化改造。

本分析文档可作为后续讨论“是否以及何时改造视图模型”的基础参考。未来如有新的模式或场景（例如 E/F 模式或多业务汇总视图），可以在本文件基础上补充对应的设计分析。 

---

## 附录：多业务实体视图的展示策略设想

> 目标：在保留“视图可以面向多种实体业务类型”的能力前提下，通过 UI 层的设计（Tab / 卡片）消化多业务带来的字段和交互复杂度。

### A. 多业务实体视图的配置模型（预留）

- 在 ViewConfig 中为未来预留多业务实体能力：

  ```ts
  interface ViewConfig {
    // 单业务实体类型（历史字段）
    entityBusinessTypeCode?: string

    // 多业务实体类型（预留字段）
    entityBusinessTypeCodes?: string[]
  }
  ```

- 当前约定：
  - 运行时视图**最多只启用 1 个实体业务类型**：
    - 优先使用 `entityBusinessTypeCodes?.[0]`；
    - 退回到 `entityBusinessTypeCode`；
  - 配置界面可暂时限制只能选择 0 或 1 个实体类型，为未来多业务能力做结构预留，而不立刻开放混业务列表。

### B. 多业务展示策略 1：视图内多业务子 Tab

**适用场景**：希望在**同一分类维度**下查看多种业务实体，但每种实体仍然保留自己的一套列表字段和操作。

- 视图配置示例：

  ```ts
  {
    categoryTypeCode: 'region',
    entityBusinessTypeCodes: ['equipment', 'task'],
    pattern: 'A' // 或 B/C
  }
  ```

- 展示方式：
  - 左侧：一棵区域分类树（由 `categoryTypeCode = region` 决定）；
  - 右侧：一个 Tab 区域，每个 Tab 对应一个实体业务类型：
    - Tab1：设备视图（equipment）
      - 列：设备名称、型号/模型、状态、位置等；
      - 操作：设备详情、定位、关联等。
    - Tab2：任务视图（task）
      - 列：任务标题、状态、负责人、截止时间等；
      - 操作：任务详情、流转等。

- 查询策略（未来演进方向）：
  - 每个 Tab 内仍按“单业务实体类型 + 模式 Scene”调用 `queryEntities`；
  - Tab 之间互不影响，只共用同一棵分类树和视图模式配置。

**优点：**

- 每个 Tab 内保持“单业务列表”的清晰字段模型；
- 多业务视角被折叠在同一视图下，通过 Tab 切换实现“同一分类维度，多种业务观察角度”；
- 与现有实现兼容性好，改造路径明确。

### C. 多业务展示策略 2：统一卡片流视图

**适用场景**：需要一个“大盘式”的总览视图，例如“某区域下所有重要对象（设备 + 任务 + 告警）的一览”。

- 视图配置示例（同上）：

  ```ts
  {
    categoryTypeCode: 'region',
    entityBusinessTypeCodes: ['equipment', 'task'],
    pattern: 'C' // 或 A/B
  }
  ```

- 展示方式：
  - 左侧：区域分类树；
  - 右侧：统一的“卡片流”而不是表格：
    - 每张卡片展示少量公共字段：
      - 名称（或标题）
      - 业务类型标签（设备/任务）
      - 所属模型/类型名
      - 状态/优先级
      - 所在位置/区域
    - 点击卡片进入详情（由业务类型路由到对应详情页或抽屉）。

- 查询与聚合（未来演进方向）：
  - 前端可以按 `entityBusinessTypeCodes` 循环调用 `queryEntities`，然后在内存中归一化为统一的“轻量实体视图模型”再做卡片渲染；
  - 也可以在后端新增“多业务查询场景”，一次性返回统一的轻量卡片数据。

**优点：**

- 混合多业务类型时，不需要在一个表格里塞进所有字段；
- 统一的卡片结构只展示公共属性，降低视觉和交互复杂度；
- 细节字段和操作延迟到详情视图中处理。

### D. 短期策略与未来扩展的关系

- **短期（当前阶段）**
  - 视图仍然**只启用 1 个实体业务类型**，`entityBusinessTypeCodes` 仅作为预留字段；
  - A/B/C 模式依然按现有单业务逻辑工作；
  - 文档中明确两种多业务展示策略作为“设计预案”，不在当前版本内强制实现。

- **未来需要多业务视图时**
  - 可以在不改变视图持久化结构的前提下：
    - 在配置界面开放多选 `entityBusinessTypeCodes`；
    - 在 UI 层按上面 A/B 两种策略实现“多业务 Tab”或“卡片大盘”；
    - 如有性能或接口设计需求，再逐步扩展后端 Scene 和查询接口。

通过这种方式，可以在**不牺牲当前单业务视图简单性的前提下，为未来的多业务实体视图预留清晰可行的演进路径**。 

