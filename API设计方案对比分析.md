# API 设计方案对比分析

## 📊 两种方案对比

### 方案A：统一接口 + scene 参数（当前方案）

```java
@GetMapping("/entity/query")
public CommonResult<?> queryEntities(
    @RequestParam("scene") EntityQueryScene scene,
    @RequestParam(value = "businessTypeCode", required = false) String businessTypeCode,
    @RequestParam(value = "modelId", required = false) Long modelId,
    // ... 其他参数
)
```

### 方案B：分开不同接口

```java
// 模式A：分类实体
@GetMapping("/entity/pattern-a/category/{categoryId}")
public CommonResult<List<EntityRespVO>> getPatternACategoryEntities(
    @PathVariable Long categoryId,
    @RequestParam(defaultValue = "1") Integer pageNo,
    @RequestParam(defaultValue = "20") Integer pageSize
)

// 模式B：模型实体
@GetMapping("/entity/pattern-b/model/{modelId}")
public CommonResult<List<EntityRespVO>> getPatternBModelEntities(
    @PathVariable Long modelId,
    @RequestParam(defaultValue = "1") Integer pageNo,
    @RequestParam(defaultValue = "20") Integer pageSize
)

// ... 其他场景的独立接口
```

---

## 🔍 详细对比

| 维度 | 方案A：统一接口 + scene | 方案B：分开不同接口 | 胜者 |
|------|----------------------|-------------------|------|
| **Swagger 文档清晰度** | ⭐⭐ 需要看表格和参数描述 | ⭐⭐⭐⭐⭐ 每个接口独立，参数清晰 | **方案B** |
| **类型安全** | ⭐⭐⭐ 编译期检查 scene 枚举 | ⭐⭐⭐⭐⭐ 路径参数类型明确 | **方案B** |
| **代码维护性** | ⭐⭐⭐⭐ 集中管理，修改一处 | ⭐⭐⭐ 分散多处，需要同步修改 | **方案A** |
| **接口数量** | ⭐⭐⭐⭐⭐ 1个接口 | ⭐⭐ 9个接口（每个scene一个） | **方案A** |
| **RESTful 设计** | ⭐⭐ 不够RESTful（用参数区分） | ⭐⭐⭐⭐⭐ 符合RESTful（资源+动作） | **方案B** |
| **前端调用便利性** | ⭐⭐⭐ 需要记住 scene 枚举值 | ⭐⭐⭐⭐⭐ 语义化路径，更直观 | **方案B** |
| **权限控制** | ⭐⭐⭐ 需要根据 scene 判断 | ⭐⭐⭐⭐⭐ 每个接口独立权限点 | **方案B** |
| **扩展性** | ⭐⭐⭐⭐ 新增 scene 只需枚举 | ⭐⭐⭐ 新增场景需要新接口 | **方案A** |
| **错误处理** | ⭐⭐⭐ 统一错误处理 | ⭐⭐⭐⭐ 可以针对不同场景定制 | **方案B** |
| **参数验证** | ⭐⭐ 运行时验证（scene.validateRequiredParams） | ⭐⭐⭐⭐⭐ 编译期验证（路径参数必填） | **方案B** |
| **代码复用** | ⭐⭐⭐⭐ 共享验证和路由逻辑 | ⭐⭐⭐ 需要提取公共逻辑 | **方案A** |
| **API 版本管理** | ⭐⭐⭐ 统一版本控制 | ⭐⭐⭐⭐⭐ 可以独立版本控制 | **方案B** |

---

## 💡 方案A的优势

### ✅ 优点

1. **代码集中管理**
   - 所有场景的逻辑集中在一个方法中
   - 修改验证逻辑、错误处理等只需改一处
   - 减少代码重复

2. **接口数量少**
   - 只有1个接口，而不是9个
   - 减少路由配置和维护成本

3. **扩展方便**
   - 新增场景只需在枚举中添加，无需新增接口
   - 统一的参数验证和错误处理逻辑

4. **统一返回格式**
   - 所有场景使用相同的返回结构
   - 前端可以统一处理

### ❌ 缺点

1. **Swagger 文档不够清晰**
   - 需要查看表格才能知道必填参数
   - 参数描述冗长，不够直观

2. **类型安全不足**
   - 所有参数都是可选的，需要运行时验证
   - 无法利用编译期类型检查

3. **不够 RESTful**
   - 使用查询参数区分场景，不符合 RESTful 设计原则
   - 路径语义不明确

4. **前端调用不够直观**
   - 需要记住 scene 枚举值
   - 容易传错参数

---

## 💡 方案B的优势

### ✅ 优点

1. **Swagger 文档清晰**
   - 每个接口独立，参数一目了然
   - 必填参数在路径中，可选参数在查询参数中
   - 前端人员无需查看表格

2. **类型安全**
   - 路径参数强制必填（编译期检查）
   - 参数类型明确，IDE 自动提示

3. **符合 RESTful 设计**
   - 资源路径语义化：`/entity/pattern-a/category/{categoryId}`
   - 更符合 RESTful 设计原则

4. **前端调用直观**
   - 路径即语义，无需记忆枚举值
   - 例如：`GET /entity/pattern-b/model/49` 比 `GET /entity/query?scene=PATTERN_B_MODEL_ENTITIES&modelId=49` 更直观

5. **权限控制精确**
   - 每个接口可以独立配置权限
   - 例如：`@PreAuthorize("@ss.hasPermission('system:entity:query:pattern-b')")`

6. **错误处理灵活**
   - 可以为不同场景定制错误消息
   - 例如：模式A的错误消息可以更具体

### ❌ 缺点

1. **接口数量多**
   - 9个场景 = 9个接口
   - 路由配置和维护成本增加

2. **代码可能重复**
   - 需要提取公共逻辑（验证、错误处理等）
   - 如果公共逻辑复杂，可能产生重复代码

3. **扩展性稍差**
   - 新增场景需要新增接口
   - 需要同步更新路由和权限配置

---

## 🎯 推荐方案

### 推荐：**方案B（分开不同接口）**

**理由：**

1. **Swagger 文档友好度是硬性需求**
   - 前端人员需要清晰的文档，这是开发效率的关键
   - 方案A的表格和参数描述虽然能解决问题，但不如方案B直观

2. **类型安全很重要**
   - 编译期检查比运行时检查更可靠
   - 路径参数强制必填，减少错误

3. **符合 RESTful 设计原则**
   - 资源路径语义化，更易理解
   - 符合行业最佳实践

4. **前端调用更直观**
   - 路径即语义，降低学习成本
   - 减少传错参数的可能性

5. **代码重复可以通过抽象解决**
   - 使用基类或工具类提取公共逻辑
   - 使用 AOP 统一处理验证和错误

---

## 🔧 方案B的实现建议

### 1. 提取公共逻辑

```java
// 基础控制器
public abstract class BaseEntityController {
    
    // 公共验证逻辑
    protected void validatePagination(Integer pageNo, Integer pageSize) {
        if (pageNo < 1) throw new ServiceException(400, "页码必须大于0");
        if (pageSize < 1 || pageSize > 100) throw new ServiceException(400, "每页条数必须在1-100之间");
    }
    
    // 公共错误处理
    protected CommonResult<?> handleError(Exception e) {
        // 统一错误处理逻辑
    }
}
```

### 2. 使用 AOP 统一处理

```java
@Aspect
@Component
public class EntityQueryAspect {
    
    @Around("@annotation(EntityQuery)")
    public Object around(ProceedingJoinPoint joinPoint) throws Throwable {
        // 统一参数验证
        // 统一错误处理
        // 统一日志记录
        return joinPoint.proceed();
    }
}
```

### 3. 接口分组管理

```java
@RestController
@RequestMapping("/entity/pattern-a")
@Tag(name = "模式A：分类实体查询")
public class PatternAEntityController extends BaseEntityController {
    
    @GetMapping("/category/{categoryId}")
    @Operation(summary = "获取分类下的实体列表")
    public CommonResult<List<EntityRespVO>> getCategoryEntities(
        @PathVariable Long categoryId,
        @RequestParam(defaultValue = "1") Integer pageNo,
        @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        // 实现逻辑
    }
}
```

### 4. 统一返回类型

```java
// 所有接口返回相同的结构
public class CommonResult<T> {
    private Integer code;
    private String msg;
    private T data;
}
```

---

## 📝 方案B的接口设计示例

```java
// 模式A
GET /entity/pattern-a/category/{categoryId}?pageNo=1&pageSize=20

// 模式B - 分类汇总
GET /entity/pattern-b/category/{categoryId}?businessTypeCode=equipment&pageNo=1&pageSize=20

// 模式B - 模型实体
GET /entity/pattern-b/model/{modelId}?pageNo=1&pageSize=20

// 模式C
GET /entity/pattern-c/category/{categoryId}?entitySourceBusinessType=equipment&pageNo=1&pageSize=20

// 查看全部
GET /entity/all?businessTypeCode=equipment&pageNo=1&pageSize=20

// 模式D
GET /entity/pattern-d/relations/{entityId}

// 根实体子树
GET /entity/subtree/{rootEntityId}

// 模型实体树
GET /entity/tree/model/{modelId}

// 分类模型实体树
GET /entity/tree/category/{categoryId}
```

---

## 🎯 最终建议

**采用方案B（分开不同接口）**，但需要注意：

1. **提取公共逻辑**：使用基类或 AOP 避免代码重复
2. **统一返回格式**：所有接口返回相同的 `CommonResult` 结构
3. **统一错误处理**：使用 AOP 或拦截器统一处理
4. **接口分组**：使用 `@RequestMapping` 按模式分组，便于管理
5. **文档完善**：每个接口都有清晰的 Swagger 文档

**权衡：**
- 虽然接口数量增加，但代码清晰度和可维护性提升
- 虽然需要提取公共逻辑，但这是良好的设计实践
- Swagger 文档友好度和类型安全带来的收益远大于成本
