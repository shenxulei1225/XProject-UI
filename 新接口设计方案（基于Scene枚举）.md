# 新接口设计方案（基于 Scene 枚举）

## 📋 背景

旧接口（`getBusinessEntityTree`, `getEntitiesByCategoryCrossBusiness`）的处理逻辑有问题，导致数据查不到。需要设计新的统一接口来替代。

---

## 🎯 新接口设计目标

1. **统一接口**：使用 `GET /system/architecture/entity/query` 统一所有查询场景
2. **明确语义**：通过 `scene` 参数明确表达查询意图
3. **覆盖所有场景**：包括点击操作和拖动后的刷新操作
4. **类型安全**：使用枚举类型，编译期检查

---

## 📊 新接口设计

### 接口定义

```java
@GetMapping("/entity/query")
@Operation(
    summary = "统一实体查询接口（支持所有模式）",
    description = """
        通过 scene 参数明确表达查询意图，支持模式A/B/C/D的所有场景。
        包括点击操作和拖动后的刷新操作。
        
        **必填参数说明（根据 scene 不同而不同）：**
        
        | Scene | 必填参数 | 说明 |
        |-------|---------|------|
        | PATTERN_A_CATEGORY_ENTITIES | categoryId | 模式A：点击分类查看实体列表 |
        | PATTERN_B_CATEGORY_ENTITIES | categoryId + businessTypeCode | 模式B：点击分类查看实体汇总列表 |
        | PATTERN_B_MODEL_ENTITIES | modelId | 模式B：点击模型查看实体列表 |
        | PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS | categoryId + entitySourceBusinessType | 模式C：点击分类查看跨业务类型实体列表 |
        | PATTERN_ABC_ALL_ENTITIES | businessTypeCode | 模式A/B/C：查看全部实体列表 |
        | PATTERN_D_ENTITY_RELATIONS | entityId | 模式D：查看实体关联关系 |
        | ROOT_ENTITY_SUBTREE | rootEntityId | 通用：以根实体获取子树 |
        | MODEL_ENTITIES_TREE | modelId | 通用：获取模型实体树（需 enableTree=true） |
        | CATEGORY_MODELS_ENTITIES_TREE | categoryId | 通用：获取分类下多个模型的实体树 |
        """
)
@Parameter(name = "scene", description = "查询场景（必填）", required = true)
@Parameter(name = "businessTypeCode", description = "业务类型编码（部分场景必填）", required = false)
@Parameter(name = "modelId", description = "模型ID（部分场景必填）", required = false)
@Parameter(name = "categoryId", description = "分类ID（部分场景必填）", required = false)
@Parameter(name = "entityId", description = "实体ID（部分场景必填）", required = false)
@Parameter(name = "rootEntityId", description = "根实体ID（部分场景必填）", required = false)
@Parameter(name = "entitySourceBusinessType", description = "实体来源业务类型（模式C必填）", required = false)
@Parameter(name = "pageNo", description = "页码（LIST形态时使用，默认1）", required = false)
@Parameter(name = "pageSize", description = "每页条数（LIST形态时使用，默认20）", required = false)
@Parameter(name = "keyword", description = "搜索关键词（可选）", required = false)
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
    @RequestParam(value = "keyword", required = false) String keyword
)
```

---

## 🔄 拖动操作对新接口的影响

### 关键发现

**拖动操作对新接口设计无影响**，因为：

1. **拖动后的查询场景与点击操作完全相同**
   - 拖动后刷新实体列表，使用的查询场景与点击分类/模型/查看全部相同
   - 不需要新增 Scene

2. **智能切换策略不影响接口设计**
   - 智能切换只是前端状态管理（改变 `selectedCategoryId`）
   - 切换后调用的查询接口与点击操作完全相同
   - 接口参数和 Scene 选择逻辑不变

3. **所有拖动后的查询场景都已覆盖**
   - 查看全部：`PATTERN_ABC_ALL_ENTITIES`
   - 模式A点击分类：`PATTERN_A_CATEGORY_ENTITIES`
   - 模式B点击分类：`PATTERN_B_CATEGORY_ENTITIES`
   - 模式B点击模型：`PATTERN_B_MODEL_ENTITIES`
   - 模式C点击分类：`PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS`

---

## 📝 前端调用逻辑（新接口）

### 需要新增的 Scene 选择逻辑

在 `useEntityList.ts` 的 `loadEntityList` 方法中，需要根据参数和模式选择 Scene：

```typescript
const loadEntityList = async (
  modelId: string | number | null = null, 
  categoryId: string | number | null = null, 
  forceRefresh: boolean = false
) => {
  // 1. 根据参数和模式确定 Scene
  let scene: EntityQueryScene
  
  const isPatternA = patternStrategy.currentPattern.value === 'A'
  const isPatternB = patternStrategy.currentPattern.value === 'B'
  const isPatternC = patternStrategy.currentPattern.value === 'C'
  
  if (isPatternC) {
    // 模式C
    if (categoryId) {
      scene = EntityQueryScene.PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS
    } else {
      scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
    }
  } else if (isPatternA) {
    // 模式A
    if (categoryId) {
      scene = EntityQueryScene.PATTERN_A_CATEGORY_ENTITIES
    } else {
      scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
    }
  } else if (isPatternB) {
    // 模式B
    if (modelId) {
      scene = EntityQueryScene.PATTERN_B_MODEL_ENTITIES
    } else if (categoryId) {
      scene = EntityQueryScene.PATTERN_B_CATEGORY_ENTITIES
    } else {
      scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
    }
  } else {
    // 默认：查看全部
    scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
  }
  
  // 2. 构建请求参数
  const params: any = {
    scene,
    businessTypeCode: rightListBusinessType,
    pageNo: 1,
    pageSize: 20
  }
  
  if (modelId) {
    params.modelId = modelId
  }
  
  if (categoryId) {
    params.categoryId = categoryId
  }
  
  if (isPatternC && patternStrategy.entitySourceBusinessType.value) {
    params.entitySourceBusinessType = patternStrategy.entitySourceBusinessType.value
  }
  
  // 3. 调用新接口
  const response = await BusinessEntityApi.queryEntities(params)
  
  // 4. 处理响应数据
  const list = response.data || []
  // ... 后续处理
}
```

---

## 🔄 拖动后的接口调用映射

### 模式A：实体拖拽到分类

| 拖动后状态 | `loadEntityList` 参数 | Scene | 新接口调用 |
|-----------|---------------------|-------|-----------|
| 查看全部 | `loadEntityList(null, null)` | `PATTERN_ABC_ALL_ENTITIES` | `queryEntities({ scene: 'PATTERN_ABC_ALL_ENTITIES', businessTypeCode })` |
| 自动切换到分类X | `loadEntityList(null, X)` | `PATTERN_A_CATEGORY_ENTITIES` | `queryEntities({ scene: 'PATTERN_A_CATEGORY_ENTITIES', categoryId: X, businessTypeCode })` |

### 模式B：模型/实体拖拽到分类

| 拖动后状态 | `loadEntityList` 参数 | Scene | 新接口调用 |
|-----------|---------------------|-------|-----------|
| 查看全部 | `loadEntityList(null, null)` | `PATTERN_ABC_ALL_ENTITIES` | `queryEntities({ scene: 'PATTERN_ABC_ALL_ENTITIES', businessTypeCode })` |
| 自动切换到分类X | `loadEntityList(null, X)` | `PATTERN_B_CATEGORY_ENTITIES` | `queryEntities({ scene: 'PATTERN_B_CATEGORY_ENTITIES', categoryId: X, businessTypeCode })` |
| 已选中模型M | `loadEntityList(M, X)` | `PATTERN_B_MODEL_ENTITIES` | `queryEntities({ scene: 'PATTERN_B_MODEL_ENTITIES', modelId: M, businessTypeCode })` |

### 模式C：实体拖拽到分类

| 拖动后状态 | `loadEntityList` 参数 | Scene | 新接口调用 |
|-----------|---------------------|-------|-----------|
| 查看全部 | `loadEntityList(null, null)` | `PATTERN_ABC_ALL_ENTITIES` | `queryEntities({ scene: 'PATTERN_ABC_ALL_ENTITIES', businessTypeCode })` |
| 自动切换到分类X | `loadEntityList(null, X)` | `PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS` | `queryEntities({ scene: 'PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS', categoryId: X, entitySourceBusinessType })` |

---

## ✅ 新接口设计的优势

### 1. 解决旧接口的问题

**旧接口的问题**：
- `getBusinessEntityTree` 在某些场景下返回空数据（如 `modelId=49` 的情况）
- `getEntitiesByCategoryCrossBusiness` 只支持模式C
- 接口语义不明确，参数组合复杂

**新接口的优势**：
- 通过 `scene` 明确表达查询意图
- 每个 Scene 有明确的必填参数
- 后端可以根据 Scene 选择正确的查询逻辑

### 2. 统一所有查询场景

- ✅ 点击操作：所有点击场景都有对应的 Scene
- ✅ 拖动后的刷新：拖动后的查询场景与点击操作相同
- ✅ 查看全部：统一的 Scene `PATTERN_ABC_ALL_ENTITIES`

### 3. 类型安全

- ✅ 使用枚举类型，编译期检查
- ✅ 必填参数验证，运行时检查
- ✅ 减少参数错误导致的查询失败

### 4. 易于扩展

- ✅ 新增场景只需新增 Scene 枚举
- ✅ 不需要修改接口签名
- ✅ 前端可以根据 Scene 自动选择参数

---

## 📋 实施步骤

### 步骤1：后端实现新接口

1. 实现 `EntityQueryScene` 枚举
2. 实现 `GET /system/architecture/entity/query` 接口
3. 根据 Scene 路由到对应的查询逻辑
4. 实现参数验证逻辑

### 步骤2：前端迁移到新接口

1. 在 `useEntityList.ts` 中新增 Scene 选择逻辑
2. 修改 `loadEntityList` 方法，调用新接口
3. 保持向后兼容，支持旧接口（可选）

### 步骤3：测试验证

1. 测试所有点击操作场景
2. 测试所有拖动后的刷新场景
3. 验证智能切换策略
4. 验证参数验证逻辑

---

## 🎯 总结

1. **新接口设计**：基于 Scene 枚举的统一接口 `GET /system/architecture/entity/query`
2. **拖动操作无影响**：拖动后的查询场景与点击操作相同，不需要新增 Scene
3. **需要新增逻辑**：前端需要新增 Scene 选择逻辑，根据参数和模式选择正确的 Scene
4. **优势**：解决旧接口的问题，统一所有查询场景，类型安全，易于扩展
