# 移除 BR-VAL-003 限制 - 支持跨 Model 的 parentId 关联

## 📋 需求变更说明

根据需求文档 `specs/002-增加基础服务/需求分析/总体需求分析.md`：

> **实体层级支持**：实体需要支持层级关系，用于表示实体之间的组成关系（如某个设备由很多部件组成），可以用层级来更好的体现这种关系
> 
> **实体分层展示**：除了分类树层级展示，还需要支持实体分层展示，用于展示实体的层级结构（如设备-部件-子部件的层级关系）

**业务场景**：
- 设备（Model A）可以包含部件（Model B）
- 部件（Model B）可以包含子部件（Model C）
- 需要支持跨 Model 的 parentId 关联

## 🚨 当前问题

代码中仍然保留了旧的限制：

**BR-VAL-003: parent_id 必须指向同 Model 的 Entity（系统强制）**

这个限制阻止了跨 Model 的 parentId 关联，导致：
1. 无法创建设备-部件的层级关系
2. 树形API查询时，跨Model的实体无法正确构建树形结构

## 🔧 需要修改的文件

### 1. 核心验证逻辑

**文件**: `Tunnel/yudao-module-system/yudao-module-system-server/src/main/java/cn/iocoder/yudao/module/system/service/entity/validation/EntityValidationServiceImpl.java`

**位置**: 第 246-257 行

**当前代码**:
```java
// 2. 验证 BR-VAL-003：parent_id 必须指向同 Model 的 Entity
if (!modelId.equals(parentEntity.getModelId())) {
    ModelDO currentModel = modelMapper.selectById(modelId);
    ModelDO parentModel = modelMapper.selectById(parentEntity.getModelId());
    String currentModelCode = currentModel != null ? currentModel.getCode() : String.valueOf(modelId);
    String parentModelCode = parentModel != null ? parentModel.getCode() : String.valueOf(parentEntity.getModelId());
    
    log.warn("parent_id 引用无效：必须指向同 Model 的 Entity, currentModelId={}, parentModelId={}", 
            modelId, parentEntity.getModelId());
    throw InvalidParentRefException.differentModel(entityId, modelId, parentId, 
            currentModelCode, parentModelCode);
}
```

**修改方案**: **删除或注释掉这段验证代码**

### 2. 注释和文档更新

**文件**: `Tunnel/yudao-module-system/yudao-module-system-server/src/main/java/cn/iocoder/yudao/module/system/service/entity/validation/EntityValidationServiceImpl.java`

**位置**: 第 35 行（类注释）

**当前代码**:
```java
 *   <li>BR-VAL-003: parent_id 必须指向同 Model 的 Entity（系统强制）</li>
```

**修改方案**: **删除或更新为允许跨Model**

### 3. AbstractEntityStorageStrategy 注释

**文件**: `Tunnel/yudao-module-system/yudao-module-system-server/src/main/java/cn/iocoder/yudao/module/system/service/entity/strategy/AbstractEntityStorageStrategy.java`

**位置**: 第 317 行

**修改方案**: **删除或更新注释**

### 4. 错误消息国际化

**文件**: `Tunnel/yudao-module-system/yudao-module-system-api/src/main/resources/i18n/messages_zh_CN.properties`

**位置**: 第 77 行

**当前代码**:
```
error.system.1002041003=parent_id 引用无效：必须指向同 Model 的 Entity，当前 Model：{0}，目标 Model：{1}
```

**修改方案**: **可以保留（向后兼容），但不再使用**

### 5. 测试用例

**文件**: 
- `Tunnel/yudao-module-system/yudao-module-system-server/src/test/java/cn/iocoder/yudao/module/system/service/entity/validation/EntityValidationServicePropertyTest.java`
- `Tunnel/yudao-module-system/yudao-module-system-server/src/test/java/cn/iocoder/yudao/module/system/service/entity/validation/EntityValidationServiceDynamicTableTest.java`

**修改方案**: **更新测试用例，允许跨Model的parentId**

### 6. 树形API逻辑修复

**文件**: 
- `Tunnel/yudao-module-system/yudao-module-system-server/src/main/java/cn/iocoder/yudao/module/system/service/entity/strategy/GenericEntityStorageStrategy.java`
- `Tunnel/yudao-module-system/yudao-module-system-server/src/main/java/cn/iocoder/yudao/module/system/service/entity/strategy/DynamicTableStorageStrategy.java`

**修改方案**: **修复树形构建逻辑，支持跨Model的parentId**

## ✅ 修复步骤

### 步骤1: 移除验证逻辑

在 `EntityValidationServiceImpl.java` 中删除或注释掉 BR-VAL-003 的验证：

```java
// 2. 验证 BR-VAL-003：parent_id 必须指向同 Model 的 Entity
// 【已移除】允许跨Model的parentId关联，支持设备-部件等场景
// if (!modelId.equals(parentEntity.getModelId())) {
//     ...
// }
```

### 步骤2: 修复树形API逻辑

在 `GenericEntityStorageStrategy.buildEntityTree()` 和 `DynamicTableStorageStrategy.buildTree()` 中：

**当前逻辑**（只从 parentId=null/0 开始）：
```java
tree = buildEntityTree(allEntities, null);
```

**修复逻辑**（当父节点不在集合中时，提升为根节点）：
```java
private List<EntityRespVO> buildEntityTree(List<EntityDO> allEntities, Long parentId) {
    // 收集所有实体的ID集合
    Set<Long> entityIds = allEntities.stream()
        .map(EntityDO::getId)
        .collect(Collectors.toSet());
    
    return allEntities.stream()
        .filter(entity -> {
            Long entityParentId = entity.getParentId();
            if (parentId == null) {
                // 根节点：parentId为null/0，或者父节点不在集合中（跨Model场景，提升为根）
                return entityParentId == null || entityParentId == 0 
                    || !entityIds.contains(entityParentId);
            }
            return parentId.equals(entityParentId);
        })
        .map(entity -> {
            EntityRespVO respVO = EntityConvert.INSTANCE.convert(entity);
            List<EntityRespVO> children = buildEntityTree(allEntities, entity.getId());
            respVO.setChildren(children);
            return respVO;
        })
        .toList();
}
```

### 步骤3: 更新注释和文档

更新所有相关注释，说明：
- parentId 可以指向不同 Model 的 Entity
- 用于支持设备-部件等跨Model层级关系
- 树形构建时，跨Model的父节点不在集合中时，子节点会被提升为根节点

## 🎯 预期效果

修复后：
1. ✅ 允许创建跨Model的parentId关联（设备-部件）
2. ✅ 树形API能正确返回跨Model的实体树
3. ✅ 实体 id=33 (modelId=49, parentId=1) 能正确显示在树中（即使父节点 modelId=44 不在查询结果中）
