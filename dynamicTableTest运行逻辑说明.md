# 零代码业务创建向导 - 运行逻辑说明文档

## 概述
这是一个5步向导流程，用于创建零代码业务管理系统。按照 `requirements.md 1.4 Usage` 流程设计。

## 完整流程概览

```
步骤1：创建业务 → 步骤2：分类详情 → 步骤3：生成界面 → 步骤4：添加对象类型 → 步骤5：管理数据
```

---

## 步骤1：创建业务 (wizardStep = 0)

### 功能说明
设置业务名称，并决定是否需要分类管理。

### 用户操作
1. 输入业务名称（如：区域管理、设备管理）
2. 选择是否需要分类：
   - **需要分类**：如"设备 > 消防设备 > 灭火器"的分层管理
   - **不需要分类**：简单的列表管理，无需分层

### 代码逻辑
- **函数**: `goToStep2()` (行833-840)
- **输入监听**: `generateCode()` (行826-830) - 根据业务名称自动生成编码
  - 通过 `chineseToCode()` 函数将中文转换为英文编码
  - 例如："区域管理" → "region"

### 条件判断
```javascript
if (businessForm.needCategory) {
  wizardStep = 1  // 进入步骤2
} else {
  createBusinessType()  // 不需要分类，直接创建业务
}
```

### 数据表单
```javascript
businessForm = {
  name: '',           // 业务名称
  code: '',           // 业务编码（自动生成）
  needCategory: true, // 是否需要分类
  categoryIsEntity: false,  // 分类是否即实体（步骤2设置）
  businessTypeId: null      // 业务类型ID（创建后返回）
}
```

---

## 步骤2：分类详情配置 (wizardStep = 1)

### 功能说明
配置分类本身是否需要记录详细信息。

### 用户操作
选择分类模式：
- **分类即实体（categoryIsEntity = true）**
  - 示例：区域管理中，"1号舱"本身需要记录面积、坐标等信息
  - 分类节点可以填写详情字段
  
- **纯分类（categoryIsEntity = false）**
  - 示例：设备分类中，"灭火器"只是分类名称
  - 分类节点只有名称，详情在设备中添加

### 代码逻辑
- **函数**: `createBusinessType()` (行843-888)
- **触发**: 点击"创建业务并生成界面"按钮

### API调用

#### 1. 检查业务类型是否已存在
```javascript
// 接口: DynamicTableApi.getBusinessTypeConfigByCode
// 方法: GET
// 参数: { businessTypeCode: string }
const existingConfig = await DynamicTableApi.getBusinessTypeConfigByCode(businessForm.code)
```

**返回**: 
- 存在：返回配置对象（包含id）
- 不存在：抛出异常

#### 2. 创建业务类型配置（如果不存在）
```javascript
// 接口: DynamicTableApi.createBusinessTypeConfig
// 方法: POST
// 参数:
{
  businessTypeCode: string,      // 业务类型编码（自动生成）
  name: string,                  // 业务名称
  storageType: 'DEDICATED_DYNAMIC',  // 存储类型：专用动态表
  dedicatedTableName: string,    // 专用表名（格式：biz_{code}_{timestamp}）
  description: string,           // 描述
  status: 1                      // 状态：启用
}

// 示例:
{
  businessTypeCode: "region",
  name: "区域管理",
  storageType: "DEDICATED_DYNAMIC",
  dedicatedTableName: "biz_region_1703123456789",
  description: "区域管理 - 动态业务",
  status: 1
}
```

**返回**: `configId` (number) - 业务类型配置ID

#### 3. 加载分类树
```javascript
// 接口: CategoryApi.getCategoryTree
// 方法: GET
// 参数: { businessTypeCode: string, status?: number }
const res = await CategoryApi.getCategoryTree(businessForm.code)
```

**返回**: 分类树数组 `Array<{id, name, parentId, children: [...]}>`

#### 4. 加载可用字段库
```javascript
// 接口: FieldApi.getFieldList
// 方法: GET
// 参数: { status: 1 }  // 只获取启用状态的字段
const res = await FieldApi.getFieldList({ status: 1 })
```

**返回**: 字段列表 `Array<{id, name, code, type, unit, ...}>`

### 执行结果
- 保存 `businessForm.businessTypeId`
- 进入步骤3：`wizardStep = 2`

---

## 步骤3：生成界面 (wizardStep = 2)

### 功能说明
展示左树右表的管理界面，用于管理分类树和实体数据。

### 界面布局

#### 左侧：分类树
- 显示分类/区域树形结构
- 支持展开/收起
- 每个节点有操作菜单（编辑、添加子节点、复制、移动、删除）

#### 右侧：内容区域
根据 `categoryIsEntity` 模式显示不同内容：

**模式1：分类即实体（categoryIsEntity = true）**
- 点击树节点 → 显示该节点的详情编辑表单
- 可以编辑分类的名称、描述和自定义字段

**模式2：纯分类（categoryIsEntity = false）**
- 点击树节点 → 显示该分类下的实体列表（设备列表）
- 可以添加、编辑、删除实体

### 主要操作

#### A. 添加分类/区域
**函数**: `showAddCategoryDialog()` (行933-944)

**流程**:
1. 保存父节点ID（`pendingCategoryParentId`）
2. 加载已有模型列表（`loadExistingModels()`）
3. 跳转到步骤4：`wizardStep = 3`（选择Model）

**说明**: 根据 requirements.md 1.4 流程，每次添加分类都需要先选择Model，因为不同分类节点可以使用不同的Model。

#### B. 编辑分类
**函数**: `showEditCategoryDialog()` (行947-956)

**操作**:
- 打开编辑对话框
- 加载已有数据到表单
- 支持修改名称、描述、自定义字段

#### C. 删除分类
**函数**: `deleteCategory()` (行1013-1040)

**API调用**:
```javascript
// 接口: CategoryApi.deleteCategory
// 方法: DELETE
// 参数: { id: number, businessTypeCode: string, cascade: boolean }
await CategoryApi.deleteCategory(category.id, businessForm.code, true)
```

**参数说明**:
- `id`: 分类ID
- `businessTypeCode`: 业务类型编码
- `cascade`: 是否级联删除（true = 删除子节点）

#### D. 移动分类
**函数**: `confirmMoveCategory()` (行1070-1092)

**API调用**:
```javascript
// 接口: CategoryApi.updateCategory
// 方法: PUT
// 参数:
{
  id: number,
  businessTypeCode: string,
  parentId: number | 0,  // 0 表示移动到顶级
  status: 1
}
```

#### E. 复制分类
**函数**: `copyCategory()` (行1043-1060)

**API调用**:
```javascript
// 接口: CategoryApi.createCategory
// 方法: POST
// 参数: 同创建分类（name 追加 " (副本)"）
```

#### F. 保存分类（创建或更新）
**函数**: `saveCategory()` (行959-1010)

**API调用 - 创建分类**:
```javascript
// 接口: CategoryApi.createCategory
// 方法: POST
// 参数:
{
  name: string,                    // 分类名称
  businessTypeCode: string,        // 业务类型编码
  parentId?: number,               // 父分类ID（可选，null为顶级）
  description?: string,            // 描述
  isEntity: boolean,               // 是否分类即实体
  entityModelId?: number,          // 关联的模型ID（如果isEntity=true）
  customFields?: string,           // 自定义字段（JSON字符串）
  status: 1                        // 状态：启用
}
```

**API调用 - 更新分类**:
```javascript
// 接口: CategoryApi.updateCategory
// 方法: PUT
// 参数:
{
  id: number,
  name?: string,
  description?: string,
  businessTypeCode: string,
  customFields?: string,           // JSON字符串
  status: 1
}
```

**执行后**:
- 重新加载分类树：`loadCategoryTree()`

---

## 步骤4：选择管理对象类型 (wizardStep = 3)

### 功能说明
选择或创建Model（模型），用于定义管理对象的字段结构。

### 界面内容

#### 1. 已有类型列表
显示该业务类型下已存在的Model（系统内置或已创建的）

#### 2. 创建新类型
- **模板选择**：设备、区域、任务（如果未创建过）
- **自定义模型**：完全自定义的模型

### 主要操作

#### A. 加载已有模型列表
**函数**: `loadExistingModels()` (行905-924)

**API调用**:
```javascript
// 接口: BusinessModelApi.getBusinessModelList
// 方法: GET
// 参数: { businessTypeCode: string }
const modelList = await BusinessModelApi.getBusinessModelList({ 
  businessTypeCode: businessForm.code 
})
```

**返回**: Model列表 `Array<{id, name, description, ...}>`

#### B. 选择已有模型
**函数**: `selectExistingModel()` (行1143-1150)

**流程**:
1. 设置 `currentModel = model`
2. 加载模型字段：`loadModelFields()`
3. 弹出添加分类对话框：`showCategoryDialogAfterModelSelect()`

#### C. 选择模板（设备/区域/任务）
**函数**: `selectTemplate()` (行1167-1217)

**流程**:
1. 查询是否已存在同名Model
   ```javascript
   const modelList = await BusinessModelApi.getBusinessModelList({ 
     businessTypeCode: businessForm.code 
   })
   const existingModel = modelList?.find(m => m.name === modelName)
   ```

2. **如果已存在**：
   - 直接使用：`currentModel = existingModel`
   - 不重复创建

3. **如果不存在**：
   ```javascript
   // 接口: BusinessModelApi.createBusinessModel
   // 方法: POST
   // 参数:
   {
     name: string,              // 模型名称（如："设备"、"区域"）
     businessTypeCode: string,  // 业务类型编码
     description: string,       // 描述（如："基于设备模板创建"）
     status: 1                  // 状态：启用
   }
   ```
   **返回**: `modelId` (number)

4. 加载模型字段：`loadModelFields()`
5. 弹出添加分类对话框：`showCategoryDialogAfterModelSelect()`

#### D. 创建自定义模型
**函数**: `showCustomModelDialog()` (行1220-1226) → `createCustomModel()` (行1291-1333)

**流程**:
1. 打开自定义模型对话框
2. 加载可用字段：`loadAvailableFields()`
3. 在对话框中：
   - 输入模型名称和描述
   - 从字段库选择字段（支持拖拽排序）
   - 可以创建新字段

4. 创建模型：
   ```javascript
   // 接口: BusinessModelApi.createBusinessModel
   // 方法: POST
   // 参数:
   {
     name: string,
     businessTypeCode: string,
     description: string,
     status: 1
   }
   ```

5. 分配字段到模型：
   ```javascript
   // 接口: BusinessModelApi.assignFieldsToModel
   // 方法: POST
   // 参数:
   {
     modelId: number,
     fieldAssignments: Array<{
       fieldId: number,
       required: boolean
     }>
   }
   ```

6. 加载模型字段：`loadModelFields()`
7. 弹出添加分类对话框：`showCategoryDialogAfterModelSelect()`

#### E. 加载模型字段
**函数**: `loadModelFields()` (行1336-1345)

**API调用**:
```javascript
// 接口: BusinessModelApi.getModelFields
// 方法: GET
// 参数: modelId (通过URL参数传递)
const res = await BusinessModelApi.getModelFields(currentModel.value.id)
```

**返回**: 字段分配列表 `Array<{field: {id, name, type, unit, ...}, required: boolean}>`

#### F. 创建字段（在自定义模型对话框中）
**函数**: `createField()` (行1377-1422)

**API调用**:
```javascript
// 接口: FieldApi.createField
// 方法: POST
// 参数:
{
  name: string,          // 字段名称（如："面积"）
  code: string,          // 字段编码（如："area"）
  type: string,          // 字段类型：TEXT | NUMBER | DATE | BOOLEAN | ENUM | TEXTAREA
  unit?: string,         // 单位（NUMBER类型，如："㎡"、"kg"）
  options?: string,      // 选项列表（ENUM类型，JSON字符串：[{label, value}, ...]）
  status: 1              // 状态：启用
}
```

**字段类型说明**:
- `TEXT`: 文本
- `NUMBER`: 数字（可设置单位）
- `DATE`: 日期
- `BOOLEAN`: 布尔值（开关）
- `ENUM`: 枚举/下拉（需要配置选项列表）
- `TEXTAREA`: 多行文本

**返回**: `fieldId` (number)

**执行后**:
- 重新加载字段库：`loadAvailableFields()`
- 自动选中新创建的字段：`selectedFieldIds.push(fieldId)`

---

## 步骤5：管理业务数据 (wizardStep = 4)

### 功能说明
管理业务实体数据（设备、区域等），包括添加、查看、编辑、删除。

### 主要操作

#### A. 添加实体
**函数**: `showAddEntityDialog()` (行1425-1438) → `createEntity()` (行1441-1468)

**前置条件检查**:
```javascript
if (!currentModel.value) {
  // 首次添加，需要先选择Model
  await loadExistingModels()
  wizardStep.value = 3  // 跳转到步骤4选择Model
  return
}
```

**API调用**:
```javascript
// 接口: DynamicTableApi.insertDynamicTableData
// 方法: POST
// 参数:
{
  modelId: number,
  data: {
    name: string,                    // 实体名称
    [fieldId]: any,                  // 自定义字段（key为字段ID，value为字段值）
    ...
  }
}

// 示例:
{
  modelId: 123,
  data: {
    name: "1号灭火器",
    45: "100",         // 字段ID=45的值（如：面积）
    46: "正常",        // 字段ID=46的值（如：状态）
    ...
  }
}
```

**返回**: 成功提示

**执行后**:
- 重新加载实体列表：`loadEntityList()`

#### B. 加载实体列表
**函数**: `loadEntityList()` (行1471-1480)

**触发时机**:
- 点击分类节点（纯分类模式）
- 添加/删除实体后
- 手动刷新

**API调用**:
```javascript
// 接口: DynamicTableApi.listDynamicTableData
// 方法: GET
// 参数: { modelId: number, pageNo: number, pageSize: number }
const res = await DynamicTableApi.listDynamicTableData(currentModel.value.id, 1, 50)
```

**返回**:
```javascript
{
  list: Array<{
    id: number,
    name: string,
    customFields: {
      [fieldId]: any  // 字段ID -> 字段值
    }
  }>,
  total: number
}
```

#### C. 删除实体
**函数**: `deleteEntity()` (行1483-1494)

**API调用**:
```javascript
// 接口: DynamicTableApi.deleteDynamicTableData
// 方法: DELETE
// 参数: { modelId: number, recordId: number }
await DynamicTableApi.deleteDynamicTableData(currentModel.value.id, id)
```

**执行后**:
- 重新加载实体列表：`loadEntityList()`

---

## 完整流程图

```
┌─────────────────────────────────────────────────────────────────┐
│ 步骤1：创建业务                                                  │
│ ├─ 输入业务名称 → 自动生成编码                                  │
│ └─ 选择是否需要分类                                             │
│     ├─ 需要分类 → 进入步骤2                                     │
│     └─ 不需要分类 → 直接创建业务                                │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 步骤2：分类详情配置                                              │
│ └─ 选择分类模式                                                 │
│     ├─ 分类即实体（区域管理场景）                               │
│     └─ 纯分类（设备管理场景）                                   │
│                                                                 │
│ API调用：                                                       │
│ 1. getBusinessTypeConfigByCode() - 检查业务是否存在            │
│ 2. createBusinessTypeConfig() - 创建业务配置                   │
│ 3. getCategoryTree() - 加载分类树                              │
│ 4. getFieldList() - 加载字段库                                 │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 步骤3：生成界面（左树右表）                                      │
│                                                                 │
│ 左侧：分类树                                                    │
│ ├─ 添加分类 → 跳转到步骤4选择Model                             │
│ ├─ 编辑分类 → updateCategory()                                 │
│ ├─ 删除分类 → deleteCategory()                                 │
│ ├─ 移动分类 → updateCategory()                                 │
│ └─ 复制分类 → createCategory()                                 │
│                                                                 │
│ 右侧：内容区域                                                  │
│ ├─ 分类即实体模式：显示节点详情表单                            │
│ └─ 纯分类模式：显示实体列表                                    │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 步骤4：选择管理对象类型                                          │
│                                                                 │
│ 选项1：选择已有模型                                             │
│ └─ getBusinessModelList() → selectExistingModel()              │
│                                                                 │
│ 选项2：选择模板（设备/区域/任务）                               │
│ ├─ getBusinessModelList() - 检查是否存在                       │
│ ├─ 存在 → 直接使用                                             │
│ └─ 不存在 → createBusinessModel()                              │
│                                                                 │
│ 选项3：创建自定义模型                                           │
│ ├─ createBusinessModel() - 创建模型                            │
│ ├─ assignFieldsToModel() - 分配字段                            │
│ └─ 可在创建过程中创建新字段：createField()                     │
│                                                                 │
│ 选择后：                                                        │
│ ├─ getModelFields() - 加载模型字段                             │
│ └─ showCategoryDialogAfterModelSelect() - 弹出添加分类对话框   │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 返回步骤3：添加分类对话框                                        │
│ └─ createCategory() - 创建分类                                 │
│     ├─ 关联entityModelId（如果isEntity=true）                  │
│     └─ 保存customFields（自定义字段值）                        │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 步骤5：管理业务数据                                              │
│                                                                 │
│ 操作：                                                          │
│ ├─ insertDynamicTableData() - 添加实体                         │
│ ├─ listDynamicTableData() - 查询实体列表                       │
│ └─ deleteDynamicTableData() - 删除实体                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## 关键数据结构

### businessForm
```typescript
{
  name: string              // 业务名称
  code: string              // 业务编码（自动生成）
  needCategory: boolean     // 是否需要分类
  categoryIsEntity: boolean // 分类是否即实体
  businessTypeId: number    // 业务类型配置ID
}
```

### categoryForm
```typescript
{
  id: number | null                    // 分类ID（编辑时）
  name: string                         // 分类名称
  parentId: number | null              // 父分类ID
  description: string                  // 描述
  customFields: Record<number, any>    // 自定义字段值（key为字段ID）
}
```

### currentModel
```typescript
{
  id: number      // 模型ID
  name: string    // 模型名称
}
```

### modelFields
```typescript
Array<{
  field: {
    id: number
    name: string
    code: string
    type: string      // TEXT | NUMBER | DATE | BOOLEAN | ENUM | TEXTAREA
    unit?: string     // 单位（NUMBER类型）
    options?: string  // 选项（ENUM类型，JSON字符串）
  }
  required: boolean   // 是否必填
}>
```

---

## API接口汇总

### 动态表API (DynamicTableApi)
| 接口 | 方法 | 说明 |
|------|------|------|
| `getBusinessTypeConfigByCode(code)` | GET | 根据编码获取业务类型配置 |
| `createBusinessTypeConfig(data)` | POST | 创建业务类型配置 |
| `insertDynamicTableData(modelId, data)` | POST | 插入实体数据 |
| `listDynamicTableData(modelId, pageNo, pageSize)` | GET | 查询实体列表 |
| `deleteDynamicTableData(modelId, recordId)` | DELETE | 删除实体数据 |

### 分类API (CategoryApi)
| 接口 | 方法 | 说明 |
|------|------|------|
| `getCategoryTree(businessTypeCode, status?)` | GET | 获取分类树 |
| `createCategory(data)` | POST | 创建分类 |
| `updateCategory(data)` | PUT | 更新分类 |
| `deleteCategory(id, businessTypeCode, cascade)` | DELETE | 删除分类 |

### 模型API (BusinessModelApi)
| 接口 | 方法 | 说明 |
|------|------|------|
| `getBusinessModelList(params)` | GET | 获取模型列表 |
| `createBusinessModel(data)` | POST | 创建模型 |
| `assignFieldsToModel(data)` | POST | 分配字段到模型 |
| `getModelFields(modelId)` | GET | 获取模型字段列表 |

### 字段API (FieldApi)
| 接口 | 方法 | 说明 |
|------|------|------|
| `getFieldList(params)` | GET | 获取字段列表 |
| `createField(data)` | POST | 创建字段 |

---

## 注意事项

1. **Model选择时机**：
   - 每次添加分类/区域时，都需要先选择Model
   - 首次添加实体时，也需要先选择Model

2. **分类即实体 vs 纯分类**：
   - 分类即实体：分类节点本身就是数据实体，可以填写详情字段
   - 纯分类：分类只用于组织，实体数据单独添加

3. **字段存储**：
   - 自定义字段值存储在 `customFields` 对象中
   - key为字段ID，value为字段值
   - 提交时转换为JSON字符串

4. **业务类型编码**：
   - 自动根据业务名称生成
   - 使用 `chineseToCode()` 函数转换
   - 如果已存在同名业务，会复用现有配置

5. **错误处理**：
   - 所有API调用都包含try-catch错误处理
   - 错误信息记录到操作日志中
   - 使用 `ElMessage` 显示用户提示

---

## 操作日志

所有关键操作都会记录到 `operationLogs` 中，包括：
- 业务创建成功/失败
- 分类创建/更新/删除
- 模型创建/选择
- 字段创建
- 实体创建/删除

每条日志包含：
- `message`: 操作描述
- `success`: 是否成功
- `time`: 操作时间

