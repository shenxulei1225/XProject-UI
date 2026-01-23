# Scene 枚举设计与模式 A/B/C/D 完整对应关系

## 📋 所有可能的操作场景梳理

### 操作类型
- **点击操作**：点击左侧树节点，查看对应的实体列表
- **拖动操作**：拖拽实体/模型到分类，建立关联关系

### 操作场景总览表

| 操作类型 | 操作对象 | 目标位置 | 模式 | 操作类型 | 右侧实体列表变化 | API调用 |
|---------|---------|---------|------|---------|----------------|---------|
| **点击** | 分类节点 | - | A | 查看分类实体 | 显示该分类下的实体列表 | `PATTERN_A_CATEGORY_ENTITIES` |
| **点击** | 分类节点 | - | B | 查看分类实体汇总 | 显示该分类下所有模型关联的实体汇总 | `PATTERN_B_CATEGORY_ENTITIES` |
| **点击** | 模型节点 | - | B | 查看模型实体 | 显示该模型的所有实体 | `PATTERN_B_MODEL_ENTITIES` |
| **点击** | 分类节点 | - | C | 查看跨业务实体 | 显示该分类关联的实体列表（跨业务类型） | `PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS` |
| **点击** | 根节点/查看全部 | - | A/B/C | 查看全部实体 | 显示所有实体列表 | `PATTERN_ABC_ALL_ENTITIES` |
| **拖动** | 实体（表格） | 分类节点 | A | entity-category（追加） | 如果选中该分类，立即显示新关联的实体 | `batchAssociateEntityToCategories` |
| **拖动** | 实体（表格） | 分类节点 | B | model-category（追加） | 如果选中该分类，显示该分类下所有模型关联的实体汇总 | `updateBusinessModel` |
| **拖动** | 模型节点（树） | 分类节点 | B | model-category（替换/追加） | 如果选中该分类，显示该分类下所有模型关联的实体汇总 | `updateBusinessModel` |
| **拖动** | 实体（表格） | 分类节点 | C | entity-category（替换） | 如果选中该分类，立即显示新关联的实体 | `replaceEntityCategories` |
| **拖动** | 分类节点（树） | 分类节点 | 所有模式 | category-sort | 不影响实体列表（只改变分类层级） | `dragCategory` |

### 模式A：Category-Entity（分类查看模式）
**结构**：左侧分类树 + 右侧实体列表

| 点击对象 | 点击场景 | 当前行为 | 期望返回 |
|---------|---------|---------|---------|
| 分类节点 | 点击分类 | 显示该分类下的实体列表 | 实体列表（LIST） |
| 根节点/查看全部 | 点击"查看全部" | 显示所有实体列表 | 实体列表（LIST） |

**特点**：
- 实体直接关联分类（entity-category）
- 一个实体可以关联多个分类
- 右侧显示实体列表，不需要树结构

---

### 模式B：Category-Model-Entity（三层模式）
**结构**：左侧分类+模型混合树 + 右侧实体列表

| 点击对象 | 点击场景 | 当前行为 | 期望返回 |
|---------|---------|---------|---------|
| 分类节点 | 点击分类 | 显示该分类下所有模型关联的实体汇总列表 | 实体列表（LIST） |
| 模型节点 | 点击模型 | 显示该模型的实体列表 | 实体列表（LIST） |
| 根节点/查看全部 | 点击"查看全部" | 显示所有实体列表 | 实体列表（LIST） |

**特点**：
- 模型关联分类（model-category）
- 实体属于模型，不直接关联分类
- 点击分类时，汇总该分类下所有模型的实体（例如：A分类下有模型1（10个实体）+ 模型2（10个实体）→ 返回20个实体）
- 点击模型时，仅显示该模型的实体
- 右侧显示实体列表，不需要树结构

---

### 模式C：Category即Entity（分类即实体模式）
**结构**：左侧分类树（区域分类） + 右侧实体列表（设备实体，跨业务类型）

| 点击对象 | 点击场景 | 当前行为 | 期望返回 |
|---------|---------|---------|---------|
| 分类节点 | 点击分类（区域分类） | 显示该分类关联的实体列表（跨业务类型） | 实体列表（LIST） |
| 根节点/查看全部 | 点击"查看全部" | 显示所有实体列表 | 实体列表（LIST） |

**特点**：
- 分类本身就是实体（区域分类）
- 实体通过 entity-category 关联表关联到分类
- 支持跨业务类型（左侧 region，右侧 equipment）
- 右侧显示实体列表，不需要树结构

---

### 模式D：Entity-Entity（业务关联模式）
**结构**：实体关联管理（在详情页展示）

| 点击对象 | 点击场景 | 当前行为 | 期望返回 |
|---------|---------|---------|---------|
| 实体节点 | 点击实体 | 显示该实体的关联关系列表 | 关联关系列表（LIST） |

**特点**：
- 用于管理实体间的关联关系
- 不在主列表页面使用，在详情页使用

---

## 🎯 Scene 枚举设计

### Scene 枚举定义

```java
public enum EntityQueryScene {
    /**
     * 模式A：点击分类 -> 显示该分类下的实体列表
     * 要求：categoryId 必传
     * 返回：实体列表（LIST）
     */
    PATTERN_A_CATEGORY_ENTITIES("PATTERN_A_CATEGORY_ENTITIES", 
        Pattern.A, "点击分类查看实体列表", 
        RequiredParams.CATEGORY_ID, ReturnShape.LIST),
    
    /**
     * 模式B：点击分类 -> 显示该分类下所有模型关联的实体汇总列表
     * 要求：categoryId + businessTypeCode 必传
     * 返回：实体列表（LIST）
     * 说明：汇总该分类下所有模型关联的实体
     * 例如：A分类下有模型1（10个实体）+ 模型2（10个实体）→ 返回20个实体
     */
    PATTERN_B_CATEGORY_ENTITIES("PATTERN_B_CATEGORY_ENTITIES", 
        Pattern.B, "点击分类查看实体汇总列表", 
        RequiredParams.CATEGORY_ID_AND_BUSINESS_TYPE, ReturnShape.LIST),
    
    /**
     * 模式B：点击模型 -> 显示该模型的所有实体列表
     * 要求：modelId 必传
     * 返回：实体列表（LIST）
     */
    PATTERN_B_MODEL_ENTITIES("PATTERN_B_MODEL_ENTITIES", 
        Pattern.B, "点击模型查看实体列表", 
        RequiredParams.MODEL_ID, ReturnShape.LIST),
    
    /**
     * 模式C：点击分类（区域） -> 显示该分类关联的实体列表（跨业务类型）
     * 要求：categoryId + entitySourceBusinessType 必传
     * 返回：实体列表（LIST）
     */
    PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS("PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS", 
        Pattern.C, "点击分类查看跨业务类型实体列表", 
        RequiredParams.CATEGORY_ID_AND_ENTITY_SOURCE, ReturnShape.LIST),
    
    /**
     * 模式A/B/C：点击"查看全部" -> 显示所有实体列表
     * 要求：businessTypeCode 必传，modelId/categoryId 可选（用于过滤）
     * 返回：实体列表（LIST）
     */
    PATTERN_ABC_ALL_ENTITIES("PATTERN_ABC_ALL_ENTITIES", 
        Pattern.ABC, "查看全部实体列表", 
        RequiredParams.BUSINESS_TYPE_CODE, ReturnShape.LIST),
    
    /**
     * 模式D：点击实体 -> 显示该实体的关联关系列表
     * 要求：entityId 必传
     * 返回：关联关系列表（LIST）
     */
    PATTERN_D_ENTITY_RELATIONS("PATTERN_D_ENTITY_RELATIONS", 
        Pattern.D, "查看实体关联关系", 
        RequiredParams.ENTITY_ID, ReturnShape.LIST),
    
    /**
     * 通用：以 rootEntityId 为根获取子树（跨Model支持）
     * 要求：rootEntityId 必传
     * 返回：实体树（TREE）
     * 用途：设备-部件-子部件层级展示
     * 说明：设备有部件就展开显示，没有部件就并列显示
     */
    ROOT_ENTITY_SUBTREE("ROOT_ENTITY_SUBTREE", 
        Pattern.ALL, "以根实体获取子树", 
        RequiredParams.ROOT_ENTITY_ID, ReturnShape.TREE),
    
    /**
     * 通用：获取某个 model 的实体树（仅当 model.enableTree=true 时使用）
     * 要求：modelId 必传，且 model.enableTree=true
     * 返回：实体树（TREE）
     * 用途：区域树、组织架构树等
     */
    MODEL_ENTITIES_TREE("MODEL_ENTITIES_TREE", 
        Pattern.ALL, "获取模型实体树", 
        RequiredParams.MODEL_ID_AND_TREE_ENABLED, ReturnShape.TREE),
    
    /**
     * 通用：获取分类下多个模型的实体树汇总
     * 要求：categoryId 必传
     * 返回：实体树（TREE）
     * 用途：按分类汇总多个模型的实体树
     * 说明：如果实体有部件（children），就展开显示；没有部件就并列显示
     */
    CATEGORY_MODELS_ENTITIES_TREE("CATEGORY_MODELS_ENTITIES_TREE", 
        Pattern.ALL, "获取分类下多个模型的实体树", 
        RequiredParams.CATEGORY_ID, ReturnShape.TREE);
}
```

### 必填参数枚举

```java
public enum RequiredParams {
    CATEGORY_ID("categoryId"),
    MODEL_ID("modelId"),
    CATEGORY_ID_AND_BUSINESS_TYPE("categoryId, businessTypeCode"),
    CATEGORY_ID_AND_ENTITY_SOURCE("categoryId, entitySourceBusinessType"),
    BUSINESS_TYPE_CODE("businessTypeCode"),
    ENTITY_ID("entityId"),
    ROOT_ENTITY_ID("rootEntityId"),
    MODEL_ID_AND_TREE_ENABLED("modelId (且 enableTree=true)");
}
```

### 返回形态枚举

```java
public enum ReturnShape {
    LIST("列表"),
    TREE("树形结构");
}
```

**说明**：
- **LIST**：返回扁平列表，用于模式A/B/C/D的常规查询
- **TREE**：返回树形结构，用于层级展示（设备-部件、区域树、组织架构树等）
- **前端展示**：
  - LIST → 列表展示
  - TREE → 树形展示（有children展开，无children并列）

---

## 🔄 拖动操作对接口设计的影响

### 结论：无影响 ✅

**分析**：
1. **拖动操作本身是写操作**，不调用查询接口
2. **拖动后的刷新**只是重新调用已有的查询接口，使用现有的 Scene
3. **所有拖动后的查询场景都已覆盖**，不需要新增 Scene
4. **智能切换策略**是前端状态管理，不影响接口设计

**详细分析**：参见 `UI/拖动操作对接口设计的影响分析.md`

---

## 🆕 新接口设计方案

### 背景

旧接口（`getBusinessEntityTree`, `getEntitiesByCategoryCrossBusiness`）的处理逻辑有问题，导致数据查不到。需要设计新的统一接口来替代。

### 新接口设计

**接口**：`GET /system/architecture/entity/query`

**特点**：
- 通过 `scene` 参数明确表达查询意图
- 统一所有查询场景（点击操作 + 拖动后的刷新）
- 类型安全，使用枚举类型
- 易于扩展

**详细设计**：参见 `UI/新接口设计方案（基于Scene枚举）.md`

### 前端需要新增的逻辑

在 `useEntityList.ts` 的 `loadEntityList` 方法中，需要根据参数和模式选择 Scene：

```typescript
// 根据参数和模式确定 Scene
let scene: EntityQueryScene

if (isPatternC) {
  scene = categoryId 
    ? EntityQueryScene.PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS
    : EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
} else if (isPatternA) {
  scene = categoryId 
    ? EntityQueryScene.PATTERN_A_CATEGORY_ENTITIES
    : EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
} else if (isPatternB) {
  if (modelId) {
    scene = EntityQueryScene.PATTERN_B_MODEL_ENTITIES
  } else if (categoryId) {
    scene = EntityQueryScene.PATTERN_B_CATEGORY_ENTITIES
  } else {
    scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
  }
}

// 调用新接口
const response = await BusinessEntityApi.queryEntities({
  scene,
  businessTypeCode,
  modelId,
  categoryId,
  entitySourceBusinessType
})
```

---

## 🔗 Scene 与模式完整对应表

| Scene | 模式 | 点击对象 | 必填参数 | 返回形态 | 权限点 |
|-------|------|---------|---------|---------|--------|
| `PATTERN_A_CATEGORY_ENTITIES` | A | 分类节点 | categoryId | LIST | `system:entity:query:pattern-a` |
| `PATTERN_B_CATEGORY_ENTITIES` | B | 分类节点 | categoryId + businessTypeCode | LIST | `system:entity:query:pattern-b` |
| `PATTERN_B_MODEL_ENTITIES` | B | 模型节点 | modelId | LIST | `system:entity:query:pattern-b` |
| `PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS` | C | 分类节点 | categoryId + entitySourceBusinessType | LIST | `system:entity:query:pattern-c` |
| `PATTERN_ABC_ALL_ENTITIES` | A/B/C | 查看全部 | businessTypeCode | LIST | `system:entity:query:all` |
| `PATTERN_D_ENTITY_RELATIONS` | D | 实体节点 | entityId | LIST | `system:entity:query:pattern-d` |
| `ROOT_ENTITY_SUBTREE` | 通用 | 根实体 | rootEntityId | TREE | `system:entity:query:subtree` |
| `MODEL_ENTITIES_TREE` | 通用 | Model（enableTree=true） | modelId | TREE | `system:entity:query:tree` |
| `CATEGORY_MODELS_ENTITIES_TREE` | 通用 | 分类 | categoryId | TREE | `system:entity:query:category-tree` |

---

## ✅ 接口设计

### 新接口：`GET /system/architecture/entity/query`

```java
@GetMapping("/entity/query")
@Operation(
    summary = "统一实体查询接口（支持所有模式）",
    description = """
        通过 scene 参数明确表达查询意图，支持模式A/B/C/D的所有场景。
        
        **必填参数说明（根据 scene 不同而不同）：**
        
        | Scene | 必填参数 | 说明 |
        |-------|---------|------|
        | PATTERN_A_CATEGORY_ENTITIES | categoryId | 模式A：点击分类查看实体列表 |
        | PATTERN_B_CATEGORY_ENTITIES | categoryId, businessTypeCode | 模式B：点击分类查看实体汇总列表 |
        | PATTERN_B_MODEL_ENTITIES | modelId | 模式B：点击模型查看实体列表 |
        | PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS | categoryId, entitySourceBusinessType | 模式C：点击分类查看跨业务类型实体列表 |
        | PATTERN_ABC_ALL_ENTITIES | businessTypeCode | 模式A/B/C：查看全部实体列表 |
        | PATTERN_D_ENTITY_RELATIONS | entityId | 模式D：查看实体关联关系 |
        | ROOT_ENTITY_SUBTREE | rootEntityId | 通用：以根实体获取子树 |
        | MODEL_ENTITIES_TREE | modelId | 通用：获取模型实体树（需 enableTree=true） |
        | CATEGORY_MODELS_ENTITIES_TREE | categoryId | 通用：获取分类下多个模型的实体树 |
        
        **返回形态：**
        - LIST 场景：返回扁平列表（模式A/B/C/D）
        - TREE 场景：返回树形结构（通用场景）
        
        **示例：**
        - 模式B点击模型：`?scene=PATTERN_B_MODEL_ENTITIES&modelId=49`
        - 模式A点击分类：`?scene=PATTERN_A_CATEGORY_ENTITIES&categoryId=89`
        """
)
@Parameter(
    name = "scene", 
    description = """
        查询场景（必填）。可选值：
        - PATTERN_A_CATEGORY_ENTITIES：模式A分类实体
        - PATTERN_B_CATEGORY_ENTITIES：模式B分类实体汇总
        - PATTERN_B_MODEL_ENTITIES：模式B模型实体
        - PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS：模式C跨业务实体
        - PATTERN_ABC_ALL_ENTITIES：查看全部实体
        - PATTERN_D_ENTITY_RELATIONS：模式D实体关联
        - ROOT_ENTITY_SUBTREE：根实体子树
        - MODEL_ENTITIES_TREE：模型实体树
        - CATEGORY_MODELS_ENTITIES_TREE：分类模型实体树
        """, 
    required = true, 
    example = "PATTERN_B_MODEL_ENTITIES"
)
@Parameter(
    name = "businessTypeCode", 
    description = """
        业务类型编码。
        **必填场景：** PATTERN_B_CATEGORY_ENTITIES, PATTERN_ABC_ALL_ENTITIES
        **示例：** equipment, region
        """, 
    required = false, 
    example = "equipment"
)
@Parameter(
    name = "modelId", 
    description = """
        模型ID。
        **必填场景：** PATTERN_B_MODEL_ENTITIES, MODEL_ENTITIES_TREE
        **示例：** 49
        """, 
    required = false, 
    example = "49"
)
@Parameter(
    name = "categoryId", 
    description = """
        分类ID。
        **必填场景：** PATTERN_A_CATEGORY_ENTITIES, PATTERN_B_CATEGORY_ENTITIES, 
        PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS, CATEGORY_MODELS_ENTITIES_TREE
        **示例：** 89
        """, 
    required = false, 
    example = "89"
)
@Parameter(
    name = "entityId", 
    description = """
        实体ID。
        **必填场景：** PATTERN_D_ENTITY_RELATIONS
        **示例：** 33
        """, 
    required = false, 
    example = "33"
)
@Parameter(
    name = "rootEntityId", 
    description = """
        根实体ID。
        **必填场景：** ROOT_ENTITY_SUBTREE
        **示例：** 1
        """, 
    required = false, 
    example = "1"
)
@Parameter(
    name = "entitySourceBusinessType", 
    description = """
        实体来源业务类型（模式C使用）。
        **必填场景：** PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS
        **示例：** equipment
        """, 
    required = false, 
    example = "equipment"
)
@Parameter(name = "pageNo", description = "页码（LIST形态时使用）", 
    required = false, example = "1")
@Parameter(name = "pageSize", description = "每页条数（LIST形态时使用）", 
    required = false, example = "20")
@Parameter(name = "keyword", description = "搜索关键词", 
    required = false, example = "摄像机")
@PreAuthorize("@ss.hasPermission('system:entity:query')")
public CommonResult<?> queryEntities(
        @RequestParam("scene") EntityQueryScene scene,
        @RequestParam(value = "businessTypeCode", required = false) String businessTypeCode,
        @RequestParam(value = "modelId", required = false) Long modelId,
        @RequestParam(value = "categoryId", required = false) Long categoryId,
        @RequestParam(value = "entityId", required = false) Long entityId,
        @RequestParam(value = "rootEntityId", required = false) Long rootEntityId,
        @RequestParam(value = "entitySourceBusinessType", required = false) String entitySourceBusinessType,
        @RequestParam(value = "pageNo", defaultValue = "1") Integer pageNo,
        @RequestParam(value = "pageSize", defaultValue = "20") Integer pageSize,
        @RequestParam(value = "keyword", required = false) String keyword) {
    
    // 1. 验证必填参数
    scene.validateRequiredParams(businessTypeCode, modelId, categoryId, entityId, 
        rootEntityId, entitySourceBusinessType);
    
    // 2. 根据 scene 路由到对应的处理逻辑
    // 注意：根据 scene 的 ReturnShape 返回不同形态
    // - LIST：返回扁平列表
    // - TREE：返回树形结构
    switch (scene) {
        case PATTERN_A_CATEGORY_ENTITIES:
            return handlePatternACategoryEntities(categoryId, pageNo, pageSize, keyword);
        case PATTERN_B_CATEGORY_ENTITIES:
            return handlePatternBCategoryEntities(categoryId, businessTypeCode, pageNo, pageSize, keyword);
        case PATTERN_B_MODEL_ENTITIES:
            return handlePatternBModelEntities(modelId, pageNo, pageSize, keyword);
        case PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS:
            return handlePatternCCategoryEntitiesCrossBusiness(categoryId, 
                entitySourceBusinessType, pageNo, pageSize, keyword);
        case PATTERN_ABC_ALL_ENTITIES:
            return handlePatternABCAllEntities(businessTypeCode, modelId, categoryId, 
                pageNo, pageSize, keyword);
        case PATTERN_D_ENTITY_RELATIONS:
            return handlePatternDEntityRelations(entityId);
        case ROOT_ENTITY_SUBTREE:
            return handleRootEntitySubtree(rootEntityId);
        case MODEL_ENTITIES_TREE:
            return handleModelEntitiesTree(modelId);
        case CATEGORY_MODELS_ENTITIES_TREE:
            return handleCategoryModelsEntitiesTree(categoryId, businessTypeCode);
        default:
            throw new ServiceException(400, "不支持的查询场景: " + scene);
    }
}
```

---

## 🔒 权限控制设计

### 权限点设计

```java
// 按模式分权限
system:entity:query:pattern-a  // 模式A查询
system:entity:query:pattern-b  // 模式B查询
system:entity:query:pattern-c  // 模式C查询
system:entity:query:pattern-d  // 模式D查询

// 通用权限
system:entity:query:all        // 查看全部
system:entity:query:subtree    // 子树查询
system:entity:query:tree        // 树查询
system:entity:query:category-tree  // 分类树查询
```

### 权限验证逻辑

```java
@PreAuthorize("@ss.hasPermission('system:entity:query')")
// 在方法内部，根据 scene 进一步验证具体权限
if (scene.getPattern() == Pattern.A && 
    !SecurityFrameworkUtils.hasPermission("system:entity:query:pattern-a")) {
    throw new ServiceException(403, "无权限执行模式A查询");
}
```

---

## 📝 前端调用示例

### 点击操作示例

#### 模式A：点击分类
```typescript
// 点击分类节点
const response = await BusinessEntityApi.queryEntities({
  scene: 'PATTERN_A_CATEGORY_ENTITIES',
  categoryId: 89,
  pageNo: 1,
  pageSize: 20
})
```

### 模式B：点击模型
```typescript
// 点击模型节点
const response = await BusinessEntityApi.queryEntities({
  scene: 'PATTERN_B_MODEL_ENTITIES',
  modelId: 49,
  pageNo: 1,
  pageSize: 20
})
```

### 模式C：点击分类（跨业务类型）
```typescript
// 点击分类节点（区域分类）
const response = await BusinessEntityApi.queryEntities({
  scene: 'PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS',
  categoryId: 64,
  entitySourceBusinessType: 'equipment',
  pageNo: 1,
  pageSize: 20
})
```

### 查看全部
```typescript
// 点击"查看全部"
const response = await BusinessEntityApi.queryEntities({
  scene: 'PATTERN_ABC_ALL_ENTITIES',
  businessTypeCode: 'equipment',
  pageNo: 1,
  pageSize: 20
})
```

---

### 拖动操作交互效果说明

#### 关键概念区分

**拖动后马上看到的** vs **再选中是另外一个概念**：

1. **拖动后马上看到的**：拖动操作完成后，右侧实体列表立即显示的内容
2. **再选中**：用户手动点击分类节点后看到的内容

这两个概念需要明确区分，因为拖动后的显示逻辑会影响用户体验。

---

#### 场景1：未分类状态下拖动实体到分类

**操作流程**：
1. 初始状态：显示未分类实体（`selectedCategoryId === null`，`showUncategorized === true`）
2. 拖动实体A到分类X
3. **拖动后马上看到的**：实体A从列表中消失，其余未分类实体还在 ✅

**原因**：
- `loadEntityList(null, null)` 加载所有实体
- `filterUncategorized` 过滤掉有分类绑定的实体
- 实体A已有分类绑定，被过滤掉

**再选中分类X**：显示分类X的实体（包括实体A）

---

#### 场景2：查看全部状态下拖动实体到分类

**操作流程**：
1. 点击"查看全部"（`selectedCategoryId === null`）
2. 拖动实体A到分类X
3. **拖动后马上看到的**：
   - **方案A（当前实现）**：显示所有实体（包括实体A，因为实体A现在有分类了）
   - **方案B（推荐）**：自动切换到分类X，显示分类X的实体（包括实体A）✅

**推荐方案B的原因**：
- 用户立即看到拖动效果（实体A出现在分类X中）
- 符合"拖动到哪，看到哪"的直觉

**再选中分类X**：显示分类X的实体（包括实体A）

---

#### 场景3：已选中分类状态下拖动实体到其他分类

**操作流程**：
1. 选中分类Y（`selectedCategoryId === Y`）
2. 拖动实体A到分类X
3. **拖动后马上看到的**：
   - **方案A（当前实现）**：保持显示分类Y的实体（实体A已不在）✅
   - **方案B**：自动切换到分类X，显示分类X的实体

**推荐方案A的原因**：
- 不打断用户的操作流程
- 如果用户想继续拖动其他实体到分类Y，不需要重新点击分类Y
- 用户可以继续在当前分类下操作

**再选中分类X**：显示分类X的实体（包括实体A）

---

#### 推荐交互策略

**智能切换策略**（推荐）：

```typescript
// 拖动完成后
if (selectedCategoryId.value === null) {
  // 如果当前是"查看全部"状态，自动切换到目标分类
  // 用户立即看到拖动效果
  selectedCategoryId.value = targetCategoryId
  await loadEntityList(selectedModelId.value, targetCategoryId)
} else {
  // 如果已选中某个分类，保持当前状态不变
  // 不打断用户的操作流程
  await loadEntityList(selectedModelId.value, selectedCategoryId.value)
}
```

**交互效果总结**：

| 当前状态 | 拖动操作 | 拖动后马上看到的 | 说明 |
|---------|---------|-----------------|------|
| **未分类过滤**（`showUncategorized === true`） | 拖动实体到分类X | 被拖动的实体消失，其余未分类实体还在 | ✅ 符合期望 |
| **查看全部**（`selectedCategoryId === null`） | 拖动实体到分类X | 自动切换到分类X，显示分类X的实体 | ✅ 立即看到效果 |
| **已选中分类Y**（`selectedCategoryId === Y`） | 拖动实体到分类X | 保持显示分类Y的实体（实体A已不在） | ✅ 不打断操作 |

---

### 拖动操作示例

#### 模式A：实体拖拽到分类
```typescript
// 从右侧表格拖拽实体到左侧分类节点
// 1. 开始拖拽
handleEntityDragStart(entity)

// 2. 放置到分类节点
await handleCategoryTreeDrop(event, categoryNode, 'inner')

// 内部调用：
await EntityCategoryRelationApi.batchAssociateEntityToCategories(
  entityId,
  [categoryId],
  businessTypeCode
)

// 3. 刷新数据
await onCategoryRefresh()  // 刷新分类树
await loadModelList()       // 刷新模型列表
await loadEntityList(null, categoryId)  // 刷新实体列表
```

#### 模式B：模型节点拖拽到分类
```typescript
// 从左侧树拖拽模型节点到分类节点
// 1. 开始拖拽
handleTreeNodeDragStart(event, modelNode)

// 2. 放置到分类节点
await handleCategoryTreeDrop(event, categoryNode, 'inner')

// 内部调用：
await BusinessModelApi.updateBusinessModel({
  id: modelId,
  categoryIds: newCategoryIds,  // 替换或追加
  replaceCategories: true/false
})

// 3. 刷新数据
await loadModelList()       // 刷新模型列表
await onCategoryRefresh()   // 刷新分类树
await loadEntityList(modelId, categoryId)  // 刷新实体列表
```

#### 模式B：实体拖拽到分类（通过modelId）
```typescript
// 从右侧表格拖拽实体到左侧分类节点（模式B）
// 1. 开始拖拽
handleEntityDragStart(entity)

// 2. 放置到分类节点
await handleCategoryTreeDrop(event, categoryNode, 'inner')

// 内部调用（通过实体的modelId关联模型到分类）：
await BusinessModelApi.updateBusinessModel({
  id: entity.modelId,
  categoryIds: [...currentCategoryIds, targetCategoryId],
  replaceCategories: false  // 追加模式
})

// 3. 刷新数据
await loadModelList()       // 刷新模型列表
await onCategoryRefresh()   // 刷新分类树
await loadEntityList(entity.modelId, categoryId)  // 刷新实体列表
```

#### 模式C：实体拖拽到分类（替换模式）
```typescript
// 从右侧表格拖拽实体到左侧分类节点（模式C）
// 1. 开始拖拽
handleEntityDragStart(entity)

// 2. 放置到分类节点
await handleCategoryTreeDrop(event, categoryNode, 'inner')

// 内部调用（替换模式，一拖一）：
await EntityCategoryRelationApi.replaceEntityCategories(
  entityId,
  [categoryId],
  entitySourceBusinessType
)

// 3. 刷新数据
await onCategoryRefresh()   // 刷新分类树
await loadModelList()       // 刷新模型列表
await loadEntityList(null, categoryId)  // 刷新实体列表
```

#### 分类节点拖拽排序
```typescript
// 从左侧树拖拽分类节点到另一个分类节点
// 1. 开始拖拽
handleCategoryNodeDragStart(event, categoryNode)

// 2. 放置到目标分类节点
await handleCategoryTreeDrop(event, targetCategoryNode, 'inner' | 'before' | 'after')

// 内部调用：
await dragCategory({
  dragId: draggedCategoryId,
  targetId: targetCategoryId,
  targetParentId: targetParentId,
  position: 'INNER' | 'BEFORE' | 'AFTER',
  businessTypeCode
})

// 3. 刷新数据
await onCategoryRefresh()  // 只刷新分类树，不影响实体列表
```

---

## 📚 Swagger 文档优化

### 问题
前端人员在 Swagger 中无法直观看到不同 scene 下哪些参数是必填的。

### 解决方案

**方案1：在 `@Operation` 的 `description` 中提供详细表格**（已采用）
- 在接口描述中列出所有 scene 的必填参数表格
- 使用 Markdown 表格格式，Swagger UI 会自动渲染
- 优点：信息集中，一目了然
- 缺点：需要手动维护表格

**方案2：在 `@Parameter` 的 `description` 中说明必填场景**（已采用）
- 每个参数的描述中都明确列出哪些 scene 下该参数是必填的
- 使用 **必填场景：** 标记
- 优点：参数级别说明，更精确
- 缺点：信息分散，需要查看多个参数

**方案3：使用 OpenAPI 3.0 的 `oneOf` 特性**（可选，更复杂）
```java
// 需要定义多个 Schema，每个 scene 对应一个 Schema
@Schema(oneOf = {
    PatternACategoryEntitiesRequest.class,
    PatternBModelEntitiesRequest.class,
    // ...
})
```
- 优点：类型安全，Swagger 可以自动生成不同场景的请求示例
- 缺点：需要定义多个请求类，代码复杂度增加

**方案4：为每个 scene 创建独立端点**（不推荐）
- 每个 scene 一个独立的 API 端点
- 优点：Swagger 文档最清晰
- 缺点：端点数量暴增，不符合 RESTful 设计原则

### 推荐方案
**采用方案1 + 方案2 的组合**：
- `@Operation` 的 `description` 提供总览表格
- `@Parameter` 的 `description` 提供详细说明
- 前端人员可以通过表格快速查找，也可以通过参数描述确认细节

---

## ✅ 优势总结

1. **明确语义**：scene 强制表达意图，不再靠参数推断
2. **返回形态清晰**：LIST 和 TREE 分开，职责明确
3. **完整覆盖**：所有模式的所有点击场景都有对应 scene
4. **权限可控**：按 scene 精确控制权限
5. **可扩展**：新增场景只需新增 scene 枚举
6. **类型安全**：枚举类型，编译期检查
7. **向后兼容**：保留旧接口，标记 deprecated，逐步迁移
8. **文档友好**：Swagger 文档清晰展示不同 scene 的必填参数
