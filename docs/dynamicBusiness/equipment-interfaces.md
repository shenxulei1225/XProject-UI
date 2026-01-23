# How To 查看 /dynamicBusiness/equipment 页面正在使用的接口清单

本文件用于记录 `http://localhost:5173/dynamicBusiness/equipment`（动态业务-设备管理页）在前端运行过程中会调用到的后端接口，以及每个接口的用途与主要调用位置，方便核对是否已切换到“最新接口”。

## 前置条件

- 能正常访问页面：`/dynamicBusiness/equipment`
- 已登录且具备页面访问权限（否则部分接口不会触发）

## 接口清单（按功能分组）

## 不同模式（A/B/C/D）分别调用的接口与参数

本章节用于“抓包核对”：把页面在不同模式下**实际会发起的接口**和**前端传参规则**列清楚（左侧树与右侧列表分开描述）。

### 参数名说明（页面运行时的取值来源）

- **`effectiveBusinessType`（右侧列表用）**：`patternStrategy.dmBusinessType` 优先，否则用路由上的业务类型 `currentBusinessType`（例如 `equipment`）。
  - 影响位置：`UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`
- **`viewBusinessTypeCode`（左侧树用）**：当前视图的左侧树业务类型（允许与 `equipment` 不同，例如区域 `region`）。
  - 影响位置：`UI/src/views/dynamicBusiness/business/hooks/useCategoryTree.ts`

### 模式 A（手动分类：Category -> Entity）

- **左侧分类树**
  - 调用接口：`CategoryApi.getCategoryTree({ businessTypeCode: viewBusinessTypeCode })`
  - 参数：
    - `businessTypeCode`: 当前视图的左侧树业务类型（通常等于 `equipment`）
- **右侧实体列表/树**
  - 调用接口：`BusinessEntityApi.getBusinessEntityTree({ businessTypeCode, categoryId?, modelId? })`
  - 参数：
    - `businessTypeCode`: `effectiveBusinessType`
    - `categoryId`（可选）：选中分类时传；“查看全部”时不传/为 `null`
    - `modelId`（可选）：通常不传（模式A默认不需要按模型筛选；但代码层允许传入）

### 模式 B（极速分类：Category -> Model -> Entity）

- **左侧分类树（需要合并模型）**
  - 调用接口 1（模型列表）：`BusinessModelApi.getBusinessModelList({ businessTypeCode: viewBusinessTypeCode })`
  - 调用接口 2（分类树）：`CategoryApi.getCategoryTree({ businessTypeCode: viewBusinessTypeCode })`
  - 前端行为：先（或并行）拿到模型列表，再把“模型节点”合并进分类树展示。
  - 参数：
    - `businessTypeCode`: `viewBusinessTypeCode`（通常等于 `equipment`）
- **右侧实体列表/树**
  - 调用接口：`BusinessEntityApi.getBusinessEntityTree({ businessTypeCode, categoryId?, modelId? })`
  - 参数：
    - `businessTypeCode`: `effectiveBusinessType`
    - `categoryId`（可选）：点击分类节点时传
    - `modelId`（可选）：点击模型节点时传（通常来自 `originalModelId`）

### 模式 C（分类即实体 / 跨业务：Category(其他业务) -> Entity(当前业务)）

模式 C 的关键点：左侧树可能是**其它业务类型**（例如 `region`），但右侧实体列表依然是当前业务（例如 `equipment`）。

- **左侧分类树**
  - 调用接口：`CategoryApi.getCategoryTree({ businessTypeCode: viewBusinessTypeCode })`
  - 参数：
    - `businessTypeCode`: `viewBusinessTypeCode`（例如 `region`）
- **右侧实体列表/树（两种情况）**
  - **情况 1：已选中分类（categoryId 有值）**
    - 调用接口：`BusinessEntityApi.getEntitiesByCategoryCrossBusiness(categoryId, businessTypeCode)`
    - 参数：
      - `categoryId`: 选中的分类 ID
      - `businessTypeCode`: `effectiveBusinessType`（右侧列表业务类型，通常是 `equipment`）
  - **情况 2：“查看全部”（categoryId 为空）**
    - 调用接口：`BusinessEntityApi.getBusinessEntityTree({ businessTypeCode, modelId? })`
    - 参数：
      - `businessTypeCode`: `effectiveBusinessType`
      - `modelId`（可选）：如果页面允许按模型过滤时会传（代码层允许）

### 模式 D（业务关联：Entity <-> Entity）

当前前端代码中，模式 D 的接口调用**没有独立的“右侧主列表”分支**（`useEntityList` 只对 `isPatternC` 做了特殊处理）。因此：

- **左侧树**：仍然按配置加载分类树（与模式 A 一致）
  - `CategoryApi.getCategoryTree({ businessTypeCode: viewBusinessTypeCode })`
- **右侧主数据加载（如果页面仍使用实体列表作为主视图）**：与模式 A/B 一致
  - `BusinessEntityApi.getBusinessEntityTree({ businessTypeCode, categoryId?, modelId? })`
- **“关联业务实体”区域（实体详情抽屉中按需触发）**：
  - `BusinessTypeRelationApi.getAllRelations()`
  - `BusinessEntityApi.getEntityRelationsBySource(entityId, businessTypeCode)` 或 `BusinessEntityApi.getEntityRelationsByTarget(entityId, businessTypeCode)`

### 1) 页面配置类（模板引擎 / 模式策略）

- **`PageConfigApi.getPageConfigByMenuId(menuId)`**
  - **用途**：根据菜单 `menuId` 从后端读取数据管理页面配置（包含模式 A/B/C/D、视图列表、左树/右表行为等），供模板引擎与 `usePatternStrategy` 决定页面架构与视图行为。
  - **主要调用位置**：
    - `UI/src/engine/TemplateEngine.ts`
    - `UI/src/hooks/web/usePatternStrategy.ts`（间接，通过 `getDataManagementConfigByMenuId`）

### 2) 分类树相关（左侧分类树 / 分类管理）

- **`CategoryApi.getCategoryTree({ businessTypeCode })`**
  - **用途**：按业务类型（如 `equipment`）加载分类树，给左侧分类树以及实体编辑抽屉里的“分类选择”使用。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useCategoryTree.ts`
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`

- **`CategoryApi.deleteCategory({ id, businessTypeCode, cascade })`**
  - **用途**：删除分类，可选级联删除子分类与解除模型关联；删除后刷新分类树。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useCategoryTree.ts`

- **`CategoryApi.getCategoryPath(categoryId, businessTypeCode)`**（来自 `@/api/categories` 模块）
  - **用途**：实体详情抽屉中获取分类路径（用于展示“分类路径 > 模型名”）。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

### 3) 业务实体相关（右侧实体列表/树 + 新增/编辑/详情 + 关联查询）

> 主要来自：`@/api/businessEntities`

- **`BusinessEntityApi.getBusinessEntityTree({ businessTypeCode, modelId?, categoryId? })`**
  - **用途**：加载右侧实体树/列表；支持按模型、分类过滤。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`

- **`BusinessEntityApi.getEntitiesByCategoryCrossBusiness(categoryId, businessTypeCode)`**
  - **用途**（模式 C）：当左侧树展示其它业务（如区域）时，按分类跨业务拉取与当前业务（设备）相关的实体数据。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`

- **`BusinessEntityApi.getBusinessEntityList(params)`**
  - **用途 1**：为 `ENTITY_REF / ENTITY_REF_MULTI` 字段加载可选实体列表（下拉选择项）。
  - **用途 2**：批量加载引用实体名称（把 ID 显示成可读名称）。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`

- **`BusinessEntityApi.getBusinessEntity({ id, businessTypeCode })`**
  - **用途**：加载实体详情（详情抽屉、编辑抽屉）。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

- **`BusinessEntityApi.createBusinessEntity(data)`**
  - **用途**：新增实体提交。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`

- **`BusinessEntityApi.updateBusinessEntity(data)`**
  - **用途**：编辑实体提交。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`

- **`BusinessEntityApi.deleteBusinessEntity(id, businessTypeCode, hardDeleteFlag)`**
  - **用途**：删除实体并刷新列表。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`

- **`BusinessEntityApi.getEntityRelationsBySource(entityId, businessTypeCode)`**
  - **用途**：实体详情中，当当前业务为“源业务”时，查询该实体作为源端的关联关系列表。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

- **`BusinessEntityApi.getEntityRelationsByTarget(entityId, businessTypeCode)`**
  - **用途**：实体详情中，当当前业务不在源端时，查询该实体作为目标端的关联关系列表。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

### 4) 业务模型 / 模板 / 字段配置（设备类型、字段、模型管理）

#### 4.1 业务模型（`@/api/businessModels`）

- **`BusinessModelApi.getBusinessModelList({ businessTypeCode })`**
  - **用途**：左侧树模式 B（分类+模型）加载模型列表，合并到分类树展示。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useCategoryTree.ts`

- **`BusinessModelApi.getBusinessModelsBatch([ids])`**
  - **用途**：批量获取模型简要信息（主要是模型名称等），用于实体树增强显示。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`

- **`BusinessModelApi.getModelFieldsBatch([modelIds])`**
  - **用途**：批量获取多个模型的字段配置，建立 `fieldMap`，支撑自定义字段/引用字段展示。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`

- **`BusinessModelApi.getBusinessModel(modelId)`**
  - **用途**：获取模型详情（模型名称、绑定分类等），用于实体详情展示与实体编辑自动带出分类。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

- **`BusinessModelApi.getModelFields(modelId)`**
  - **用途**：加载模型字段列表，用于动态渲染实体表单字段、详情字段、关联实体字段。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

- **`assignFieldsToModel(modelId, fieldAssignments)`**
  - **用途**：模型管理中给模型绑定字段（影响实体表单/详情展示）。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/ModelManageDrawer.vue`

- **`getModelFields(modelId)`**（同模块导出）
  - **用途**：模型管理中读取模型当前绑定字段列表。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/ModelManageDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/DeviceTypeSelectDialog.vue`

#### 4.2 模板/模型树（`@/api/template` -> `TemplateModelApi`）

- **`TemplateModelApi.listModelsByBusinessType(businessTypeCode)`**
  - **用途**：实体抽屉中加载“模板+模型树”用于选模型；部分引用字段场景需要按业务编码查模型以定位 `modelId`。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/hooks/useEntityList.ts`（动态 import 使用）

#### 4.3 字段池（`@/api/fields` -> `FieldApi`）

- **`FieldApi.*`（字段池维护相关）**
  - **用途**：模型管理抽屉里维护字段池（新增/编辑字段、字段分组等），并配合“字段绑定”影响模型字段配置。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/ModelManageDrawer.vue`
    - `UI/src/views/dynamicBusiness/business/FieldDialog.vue`

### 5) 业务关系（实体详情的“关联业务实体”Tab）

> 主要来自：`@/api/system/businessType` -> `BusinessTypeRelationApi`

- **`BusinessTypeRelationApi.getAllRelations()`**
  - **用途**：加载所有业务类型关系，用于组装实体详情中的“关联业务实体”Tab。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

- **`BusinessTypeRelationApi.getRelationsByTargetCode(targetBusinessTypeCode)`**
  - **用途**：当当前业务处于“目标侧”时，按目标业务类型获取关联关系，用于过滤与当前业务相关的关系，再做实体关联查询。
  - **主要调用位置**：
    - `UI/src/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue`

## 期望结果

- 你可以在本文件中按功能找到页面会调用的所有接口，并据此对照后端“最新接口”逐个核对/替换。

## 常见问题排查

- **页面没触发某些接口**：实体详情抽屉、模型管理抽屉、ENTITY_REF 字段下拉等属于“按需触发”，未点击对应入口时不会调用。
- **接口数量与抓包不一致**：同一接口可能因缓存/锁机制被跳过，或因视图/模式不同而走不同分支（例如模式 C 会走跨业务接口）。

## 前端函数 -> 后端接口 对照表（URL / 方法 / Controller）

本表用于你在后端快速定位“前端实际打的是哪条 URL、对应哪个 Controller 方法”，从而判断是否已对齐最新接口。

### 分类（Category）

- **前端**：`CategoryApi.getCategoryTree(params)`
  - **前端 URL**：`GET /system/category/tree`
  - **参数**：`businessTypeCode`（必填）、`status`（可选）
  - **后端**：`CategoryController.getCategoryTree(String businessTypeCode, Integer status)`

- **前端**：`CategoryApi.createCategory(data)`
  - **前端 URL**：`POST /system/category/create`
  - **后端**：`CategoryController.createCategory(CategoryCreateReqVO reqVO)`

- **前端**：`CategoryApi.updateCategory(data)`
  - **前端 URL**：`PUT /system/category/update`
  - **后端**：`CategoryController.updateCategory(CategoryUpdateReqVO reqVO)`

- **前端**：`CategoryApi.deleteCategory(params)`
  - **前端 URL**：`DELETE /system/category/delete`
  - **参数**：`id`（必填）、`cascade`（可选，默认 false）、`businessTypeCode`（必填）
  - **后端**：`CategoryController.deleteCategory(Long id, boolean cascade, String businessTypeCode)`

- **前端**：`CategoryApi.getCategoryById(params)`
  - **前端 URL**：`GET /system/category/get`
  - **参数**：`id`、`businessTypeCode`
  - **后端**：`CategoryController.getCategory(Long id, String businessTypeCode)`

> 说明：实体详情里显示“分类路径”时，后端使用 `GET /system/category/get-path`（见 `CategoryController.getPath(Long id, String businessTypeCode)`）。

### 实体（Entity）- CRUD / 列表

> 前端模块：`UI/src/api/businessEntities/index.js`  
> 后端 Controller：`EntityController`（`@RequestMapping("/system/business/entities")`）

- **前端**：`BusinessEntityApi.createBusinessEntity(data)`
  - **前端 URL**：`POST /system/business/entities/create`
  - **后端**：`EntityController.create(EntityCreateReqVO reqVO)`

- **前端**：`BusinessEntityApi.updateBusinessEntity(data)`
  - **前端 URL**：`PUT /system/business/entities/update`
  - **后端**：`EntityController.update(EntityUpdateReqVO reqVO)`

- **前端**：`BusinessEntityApi.deleteBusinessEntity(id, businessTypeCode, forceDelete)`
  - **前端 URL**：`DELETE /system/business/entities/delete`
  - **参数**：`id`（必填）、`businessTypeCode`（必填）、`forceDelete`（可选，默认 false）
  - **后端**：`EntityController.delete(Long id, String businessTypeCode, Boolean forceDelete)`

- **前端**：`BusinessEntityApi.getBusinessEntity(params)`
  - **前端 URL**：`GET /system/business/entities/get`
  - **参数**：`id`（必填）、`businessTypeCode`（必填）
  - **后端**：`EntityController.get(Long id, String businessTypeCode)`

- **前端**：`BusinessEntityApi.getBusinessEntityList(params)`
  - **前端 URL**：`GET /system/business/entities/list`
  - **参数**：`businessTypeCode`（必填）、`modelId`（可选）、`status`（可选）
  - **后端**：`EntityController.list(String businessTypeCode, Long modelId, Integer status)`

### 架构模式接口（Architecture / 模式相关查询）

> 前端模块：`UI/src/api/businessEntities/index.js`  
> 后端 Controller：`ArchitecturePatternController`（`@RequestMapping("/system/architecture")`）

- **前端**：`BusinessEntityApi.getBusinessEntityTree(params)`
  - **前端 URL**：`GET /system/architecture/entity/tree`
  - **参数**：`businessTypeCode`（可选）、`modelId`（可选）、`categoryId`（可选）
  - **后端**：`ArchitecturePatternController.getEntityTree(String businessTypeCode, Long modelId, Long categoryId)`

- **前端**：`BusinessEntityApi.getEntitiesByCategoryCrossBusiness(categoryId, entitySourceBusinessType)`
  - **前端 URL**：`GET /system/architecture/entity/by-category-cross-business`
  - **参数**：`categoryId`（必填）、`entitySourceBusinessType`（必填，例如 equipment）
  - **后端**：`ArchitecturePatternController.getEntitiesByCategoryCrossBusiness(Long categoryId, String entitySourceBusinessType)`

### 模型（Model）与模型字段分配（ModelFieldAssignment）

> 前端模块：`UI/src/api/businessModels/index.js`、`UI/src/api/template/index.ts`  
> 后端 Controller：
> - `ModelController`（`@RequestMapping("/system/business/models")`）
> - `ModelFieldAssignmentController`（同样是 `@RequestMapping("/system/business/models")`）

- **前端**：`BusinessModelApi.getBusinessModelList(params)` / `TemplateModelApi.listModels(params)`
  - **前端 URL**：`GET /system/business/models/list`
  - **参数**：`businessTypeCode`（可选）、`categoryId`（可选）
  - **后端**：`ModelController.listModels(String businessTypeCode, Long categoryId)`

- **前端**：`TemplateModelApi.listModelsByBusinessType(businessTypeCode)`（实体抽屉模型树会调用）
  - **前端 URL**：`GET /system/business/models/list-by-business-type`
  - **参数**：`businessTypeCode`（必填）
  - **后端**：`ModelController.listModelsByBusinessType(String businessTypeCode)`

- **前端**：`BusinessModelApi.getBusinessModel(id)` / `TemplateModelApi.getModel(id)`
  - **前端 URL**：`GET /system/business/models/get`
  - **参数**：`id`（必填）
  - **后端**：`ModelController.getModel(Long id)`

- **前端**：`BusinessModelApi.getModelFields(modelId)` / `getModelFields(modelId)`
  - **前端 URL**：`GET /system/business/models/fields`
  - **参数**：`modelId`（必填）
  - **后端**：`ModelFieldAssignmentController.getModelFields(Long modelId)`

- **前端**：`BusinessModelApi.assignFieldsToModel(data)` / `assignFieldsToModel(data)`
  - **前端 URL**：`POST /system/business/models/fields/batch-assign`
  - **后端**：`ModelFieldAssignmentController.assignFields(ModelFieldAssignmentReqVO reqVO)`

### 实体关联（Entity Relations）

> 前端模块：`UI/src/api/businessEntities/index.js`  
> 后端 Controller：`EntityRelationController`（`@RequestMapping("/system/business/entity-relations")`）

- **前端**：`BusinessEntityApi.getEntityRelationsBySource(sourceEntityId, businessTypeCode)`
  - **前端 URL**：`GET /system/business/entity-relations/list-by-source`
  - **参数**：`sourceEntityId`（必填）、`businessTypeCode`（必填）
  - **后端**：`EntityRelationController.listBySourceEntity(Long sourceEntityId, String businessTypeCode)`

- **前端**：`BusinessEntityApi.getEntityRelationsByTarget(targetEntityId, businessTypeCode)`
  - **前端 URL**：`GET /system/business/entity-relations/list-by-target`
  - **参数**：`targetEntityId`（必填）、`businessTypeCode`（必填）
  - **后端**：`EntityRelationController.listByTargetEntity(Long targetEntityId, String businessTypeCode)`

- **前端**：`BusinessEntityApi.getRelatedEntities(params)`
  - **前端 URL**：`GET /system/business/entity-relations/related-entities`
  - **参数**（任选一组）：
    - 源查：`sourceEntityId` + `sourceBusinessTypeCode`
    - 目标查：`targetEntityId` + `targetBusinessTypeCode`
    - 可选：`relationType`
  - **后端**：`EntityRelationController.getRelatedEntities(...)`

### 业务类型关系（BusinessType Relations）

> 前端模块：`UI/src/api/system/businessType/index.ts`  
> 后端 Controller：`BusinessTypeRelationController`（`@RequestMapping("/system/business-type-relation")`）

- **前端**：`BusinessTypeRelationApi.getAllRelations()`
  - **前端 URL**：`GET /system/business-type-relation/list`
  - **后端**：`BusinessTypeRelationController.getAllRelations()`

- **前端**：`BusinessTypeRelationApi.getRelationsBySourceCode(sourceCode)`
  - **前端 URL**：`GET /system/business-type-relation/list-by-source`
  - **参数**：`sourceBusinessTypeCode`
  - **后端**：`BusinessTypeRelationController.getRelationsBySourceCode(String sourceBusinessTypeCode)`

- **前端**：`BusinessTypeRelationApi.getRelationsByTargetCode(targetCode)`
  - **前端 URL**：`GET /system/business-type-relation/list-by-target`
  - **参数**：`targetBusinessTypeCode`
  - **后端**：`BusinessTypeRelationController.getRelationsByTargetCode(String targetBusinessTypeCode)`

### 页面配置（PageConfig）

> 前端模块：`UI/src/api/system/pageConfig/index.ts`  
> 后端 Controller：`PageConfigController`（`@RequestMapping("/system/page-config")`）

- **前端**：`PageConfigApi.getPageConfigByMenuId(menuId)`
  - **前端 URL**：`GET /system/page-config/get-by-menu`
  - **参数**：`menuId`
  - **后端**：`PageConfigController.getPageConfigByMenuId(Long menuId)`

