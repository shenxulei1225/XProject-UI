# 页面模板可视化配置界面 - API文档

## 概述

本文档描述了页面模板可视化配置界面使用的所有API接口，包括请求参数、响应格式和错误处理。

## 基础信息

- **Base URL**：`/api`
- **认证方式**：Bearer Token（JWT）
- **数据格式**：JSON
- **字符编码**：UTF-8

## 通用响应格式

所有API接口使用统一的响应格式：

```typescript
interface CommonResponse<T> {
  code: number      // 状态码，0表示成功
  data: T          // 响应数据
  msg: string      // 响应消息
}
```

### 状态码说明

| 状态码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 新增API接口（优化后）

### 业务类型检查接口

#### 检查业务类型是否存在

**接口**：`GET /system/business-type/check`

**权限**：`system:business-type:query`

**请求参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| businessType | string | 是 | 业务类型编码 |

**响应示例**：
```json
{
  "code": 0,
  "data": true,
  "msg": "操作成功"
}
```

**说明**：
- `data` 为 `true` 表示业务类型存在，`false` 表示不存在
- 如果 `businessType` 为空或null，返回 `false`

#### 获取所有业务类型列表

**接口**：`GET /system/business-type/list`

**权限**：`system:business-type:query`

**请求参数**：无

**响应示例**：
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "label": "设备",
      "value": "equipment",
      "status": 1,
      "sort": 1
    }
  ],
  "msg": "操作成功"
}
```

---

## API接口列表

### 1. 获取页面模板列表

获取所有可用的页面模板列表。

**接口**：`GET /api/templates/page-templates`

**权限**：无需特殊权限

**请求参数**：无

**响应示例**：
```json
{
  "code": 0,
  "data": [
    {
      "templateId": "template-001",
      "templateName": "多Tab数据管理页面",
      "templateVersion": "1.0.0",
      "templateType": "page",
      "pageType": "data_management",
      "pageName": "设备管理",
      "pageDescription": "适用于核心数据管理场景，支持多视图切换",
      "config": {
        "pageName": "设备管理",
        "businessType": "equipment",
        "pattern": "B",
        "views": [
          {
            "id": "view-1",
            "name": "按分类查看",
            "pattern": "B",
            "displayOrder": 1,
            "isDefault": true,
            "enabled": true,
            "fields": ["名称", "编号", "型号"]
          }
        ]
      },
      "author": "系统",
      "tags": ["核心数据", "多视图"],
      "createTime": "2026-01-18"
    }
  ],
  "msg": "操作成功"
}
```

**响应数据结构**：
```typescript
interface PageTemplate {
  templateId: string              // 模板ID
  templateName: string            // 模板名称
  templateVersion: string         // 模板版本
  templateType: 'page'           // 模板类型
  pageType: string               // 页面类型
  pageName: string               // 页面名称
  pageDescription: string        // 页面描述
  config: any                    // 模板配置
  author: string                 // 作者
  tags: string[]                 // 标签
  createTime: string             // 创建时间
}
```

**错误响应**：
```json
{
  "code": 500,
  "data": null,
  "msg": "模板加载失败"
}
```

---

### 2. 获取模板详情

根据模板ID获取模板的详细信息。

**接口**：`GET /api/templates/page-templates/{templateId}`

**权限**：无需特殊权限

**路径参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| templateId | string | 是 | 模板ID |

**响应示例**：
```json
{
  "code": 0,
  "data": {
    "templateId": "template-001",
    "templateName": "多Tab数据管理页面",
    "templateVersion": "1.0.0",
    "templateType": "page",
    "pageType": "data_management",
    "pageName": "设备管理",
    "pageDescription": "适用于核心数据管理场景，支持多视图切换",
    "config": {
      "pageName": "设备管理",
      "businessType": "equipment",
      "pattern": "B",
      "views": [
        {
          "id": "view-1",
          "name": "按分类查看",
          "pattern": "B",
          "displayOrder": 1,
          "isDefault": true,
          "enabled": true,
          "fields": ["名称", "编号", "型号"]
        },
        {
          "id": "view-2",
          "name": "按区域查看",
          "pattern": "C",
          "leftTreeBusinessType": "region",
          "displayOrder": 2,
          "isDefault": false,
          "enabled": true,
          "fields": ["名称", "编号", "位置"]
        }
      ]
    },
    "author": "系统",
    "tags": ["核心数据", "多视图"],
    "createTime": "2026-01-18"
  },
  "msg": "操作成功"
}
```

**错误响应**：
```json
{
  "code": 404,
  "data": null,
  "msg": "模板不存在"
}
```

---

### 3. 应用模板创建页面配置

应用模板创建页面配置。

**接口**：`POST /system/page-config/apply-template`

**权限**：`system:page-config:create`

**请求头**：
```
Content-Type: application/json
Authorization: Bearer {token}
```

**请求体**：
```json
{
  "menuId": 1,
  "templateId": "template-001",
  "config": {
    "pageName": "设备管理",
    "businessType": "equipment",
    "tabs": [
      {
        "id": "view-1",
        "name": "按分类查看",
        "pattern": "A",
        "leftTreeBusinessType": "",
        "displayOrder": 1
      },
      {
        "id": "view-2",
        "name": "按区域查看",
        "pattern": "C",
        "leftTreeBusinessType": "region",
        "displayOrder": 2
      }
    ],
    "fields": ["名称", "编号", "型号", "状态"]
  }
}
```

**请求参数说明**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| menuId | number | 是 | 菜单ID |
| templateId | string | 是 | 模板ID |
| config | object | 是 | 配置对象 |
| config.pageName | string | 是 | 页面名称（1-50字符） |
| config.businessType | string | 是 | 业务类型 |
| config.tabs | array | 是 | Tab配置列表（至少1个） |
| config.tabs[].id | string | 是 | Tab ID |
| config.tabs[].name | string | 是 | Tab名称（1-20字符，不能重复） |
| config.tabs[].pattern | string | 是 | 架构模式（A/B/C/D） |
| config.tabs[].leftTreeBusinessType | string | 否 | 左侧树业务类型 |
| config.tabs[].displayOrder | number | 是 | 显示顺序 |
| config.fields | array | 是 | 字段列表（至少1个） |

**响应示例**：
```json
{
  "code": 0,
  "data": {
    "pageConfigId": 123
  },
  "msg": "页面创建成功"
}
```

**响应数据结构**：
```typescript
interface ApplyTemplateResponse {
  code: number
  data: {
    pageConfigId: number  // 创建的页面配置ID
  }
  msg: string
}
```

**错误响应**：

1. **参数验证失败**（400）：
```json
{
  "code": 400,
  "data": null,
  "msg": "页面名称不能为空"
}
```

2. **业务类型不存在**（400）：
```json
{
  "code": 400,
  "data": null,
  "msg": "业务类型不存在：invalid-type"
}
```

3. **Tab名称重复**（400）：
```json
{
  "code": 400,
  "data": null,
  "msg": "Tab名称重复：按分类查看"
}
```

4. **权限不足**（403）：
```json
{
  "code": 403,
  "data": null,
  "msg": "无权限创建页面"
}
```

5. **服务器错误**（500）：
```json
{
  "code": 500,
  "data": null,
  "msg": "服务器内部错误"
}
```

---

### 4. 检查业务类型是否存在

检查指定的业务类型是否存在。

**接口**：`GET /api/system/business-type/check-exists?type={businessType}`

**权限**：无需特殊权限

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| type | string | 是 | 业务类型 |

**响应示例**：
```json
{
  "code": 0,
  "data": true,
  "msg": "操作成功"
}
```

**响应数据结构**：
```typescript
interface CheckBusinessTypeResponse {
  code: number
  data: boolean  // true表示存在，false表示不存在
  msg: string
}
```

**错误响应**：
```json
{
  "code": 400,
  "data": null,
  "msg": "业务类型参数不能为空"
}
```

---

## 数据模型

### PageTemplate（页面模板）

```typescript
interface PageTemplate {
  templateId: string              // 模板ID
  templateName: string            // 模板名称
  templateVersion: string         // 模板版本
  templateType: 'page'           // 模板类型
  pageType: string               // 页面类型
  pageName: string               // 页面名称
  pageDescription: string        // 页面描述
  config: PageTemplateConfig     // 模板配置
  author: string                 // 作者
  tags: string[]                 // 标签
  createTime: string             // 创建时间
}
```

### PageTemplateConfig（模板配置）

```typescript
interface PageTemplateConfig {
  pageName: string               // 页面名称
  businessType: string           // 业务类型
  pattern: 'A' | 'B' | 'C' | 'D' // 架构模式
  views: ViewConfig[]            // 视图配置列表
}
```

### ViewConfig（视图配置）

```typescript
interface ViewConfig {
  id: string                     // 视图ID
  name: string                   // 视图名称
  pattern: 'A' | 'B' | 'C' | 'D' // 架构模式
  leftTreeBusinessType?: string  // 左侧树业务类型
  displayOrder: number           // 显示顺序
  isDefault: boolean             // 是否默认视图
  enabled: boolean               // 是否启用
  fields: string[]               // 字段列表
}
```

### TabConfig（Tab配置）

```typescript
interface TabConfig {
  id: string                     // Tab ID
  name: string                   // Tab名称
  pattern: 'A' | 'B' | 'C' | 'D' // 架构模式
  leftTreeBusinessType?: string  // 左侧树业务类型
  displayOrder: number           // 显示顺序
}
```

## 错误处理

### 错误码说明

| 错误码 | HTTP状态码 | 说明 |
|--------|-----------|------|
| 0 | 200 | 成功 |
| 400 | 400 | 请求参数错误 |
| 401 | 401 | 未授权 |
| 403 | 403 | 无权限 |
| 404 | 404 | 资源不存在 |
| 500 | 500 | 服务器内部错误 |

### 错误响应格式

```json
{
  "code": 400,
  "data": null,
  "msg": "错误消息"
}
```

### 常见错误

1. **参数验证失败**
   - 错误码：400
   - 消息：具体的验证错误信息（如"页面名称不能为空"）

2. **业务类型不存在**
   - 错误码：400
   - 消息：`业务类型不存在：{businessType}`

3. **Tab名称重复**
   - 错误码：400
   - 消息：`Tab名称重复：{tabName}`

4. **权限不足**
   - 错误码：403
   - 消息：`无权限创建页面`

5. **模板不存在**
   - 错误码：404
   - 消息：`模板不存在`

6. **服务器错误**
   - 错误码：500
   - 消息：`服务器内部错误`

## 使用示例

### JavaScript/TypeScript示例

```typescript
import { PageTemplateApi } from '@/api/system/pageTemplate'

// 获取模板列表
const templates = await PageTemplateApi.getPageTemplates()
console.log(templates.data)

// 获取模板详情
const template = await PageTemplateApi.getTemplateDetail('template-001')
console.log(template.data)

// 应用模板
const result = await PageTemplateApi.applyTemplate({
  menuId: 1,
  templateId: 'template-001',
  config: {
    pageName: '设备管理',
    businessType: 'equipment',
    tabs: [
      {
        id: 'view-1',
        name: '按分类查看',
        pattern: 'A',
        displayOrder: 1
      }
    ],
    fields: ['名称', '编号']
  }
})
console.log(result.data.pageConfigId)
```

### 错误处理示例

```typescript
try {
  const result = await PageTemplateApi.applyTemplate(config)
  console.log('创建成功：', result.data.pageConfigId)
} catch (error: any) {
  if (error.response) {
    const { code, msg } = error.response.data
    switch (code) {
      case 400:
        console.error('参数错误：', msg)
        break
      case 403:
        console.error('权限不足：', msg)
        break
      case 500:
        console.error('服务器错误：', msg)
        break
      default:
        console.error('未知错误：', msg)
    }
  } else {
    console.error('网络错误：', error.message)
  }
}
```

## 性能要求

| 接口 | 目标响应时间 |
|------|------------|
| GET /api/templates/page-templates | < 1s |
| GET /api/templates/page-templates/{templateId} | < 500ms |
| POST /system/page-config/apply-template | < 3s |
| GET /api/system/business-type/check-exists | < 200ms |

## 版本信息

- **API版本**：v1.0.0
- **文档版本**：1.0.0
- **最后更新**：2026-01-18

## 更新日志

### v1.0.0 (2026-01-18)
- 初始版本发布
- 支持模板列表获取
- 支持模板详情获取
- 支持模板应用
- 支持业务类型检查

---

**需要帮助？** 如有问题，请联系后端开发团队或查看开发者文档。

