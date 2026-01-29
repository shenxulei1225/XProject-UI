<template>
  <div class="dynamic-business-wizard">
    <!-- 向导头部 -->
    <el-card class="mb-4">
      <template #header>
        <div class="card-header">
          <span>🚀 零代码业务创建向导</span>
          <el-tag type="info">按照 requirements.md 1.4 Usage 流程</el-tag>
        </div>
      </template>
      
      <el-steps :active="wizardStep" finish-status="success" class="mb-4">
        <el-step title="创建业务" description="设置业务名称和分类需求" />
        <el-step title="分类详情" description="配置分类是否需要详细信息" />
        <el-step title="生成界面" description="创建分类树结构" />
        <el-step title="添加对象" description="选择管理对象类型" />
        <el-step title="管理数据" description="添加和管理业务数据" />
      </el-steps>
    </el-card>

    <!-- 步骤1：创建业务 -->
    <el-card v-if="wizardStep === 0" class="wizard-step">
      <template #header>
        <span>步骤 1：创建业务</span>
      </template>
      
      <el-form :model="businessForm" label-width="100px">
        <el-form-item label="业务名称" required>
          <el-input 
            v-model="businessForm.name" 
            placeholder="例如：区域管理"
            style="width: 300px"
            @input="generateCode"
          />
        </el-form-item>

        <el-form-item label=" ">
          <div class="option-label">管理对象是否需要分类？</div>
          <div class="radio-options">
            <div class="radio-option" :class="{ active: businessForm.needCategory }" @click="businessForm.needCategory = true">
              <el-radio v-model="businessForm.needCategory" :value="true">需要（推荐）</el-radio>
              <div class="option-desc">示例：设备按"消防设备 > 灭火器"分层管理</div>
            </div>
            <div class="radio-option" :class="{ active: !businessForm.needCategory }" @click="businessForm.needCategory = false">
              <el-radio v-model="businessForm.needCategory" :value="false">不需要</el-radio>
              <div class="option-desc">示例：简单的任务列表，无需分层</div>
            </div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="goToStep2" :disabled="!businessForm.name">
            下一步
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 步骤2：分类是否需要详细信息 -->
    <el-card v-if="wizardStep === 1" class="wizard-step">
      <template #header>
        <span>步骤 2：分类详情配置</span>
      </template>
      
      <el-form :model="businessForm" label-width="100px">
        <el-form-item label=" ">
          <div class="option-label">您的分类本身是否需要记录详细信息？</div>
          <div class="radio-options">
            <div class="radio-option" :class="{ active: businessForm.categoryIsEntity }" @click="businessForm.categoryIsEntity = true">
              <el-radio v-model="businessForm.categoryIsEntity" :value="true">需要（分类即实体）</el-radio>
              <div class="option-desc">示例：区域管理中，"1号舱"本身需要记录面积、坐标等</div>
              <div class="option-desc">→ 分类节点可以填写详情字段</div>
            </div>
            <div class="radio-option" :class="{ active: !businessForm.categoryIsEntity }" @click="businessForm.categoryIsEntity = false">
              <el-radio v-model="businessForm.categoryIsEntity" :value="false">不需要（纯分类）</el-radio>
              <div class="option-desc">示例：设备分类中，"灭火器"只是分类名称，具体设备详情另外添加</div>
              <div class="option-desc">→ 分类节点只有名称，详情在设备中添加</div>
            </div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button @click="wizardStep = 0">上一步</el-button>
          <el-button type="primary" @click="createBusinessType" :loading="loading.createBusiness">
            创建业务并生成界面
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 步骤3：生成界面（左树右表） -->
    <el-card v-if="wizardStep === 2" class="wizard-step">
      <template #header>
        <div class="step-header">
          <span>步骤 3：管理界面 - {{ businessForm.name }}</span>
          <el-button v-if="!currentModel" type="primary" size="small" @click="goToModelSelection">
            选择{{ businessForm.categoryIsEntity ? '区域' : '设备' }}类型
          </el-button>
        </div>
      </template>
      
      <div class="management-layout">
        <!-- 左侧：分类树 -->
        <div class="left-panel">
          <div class="panel-header">
            <span>{{ businessForm.categoryIsEntity ? '区域树' : '分类树' }}</span>
            <el-button type="primary" size="small" text @click="showAddCategoryDialog(null)">
              <el-icon><Plus /></el-icon> 添加{{ businessForm.categoryIsEntity ? '区域' : '分类' }}
            </el-button>
          </div>
          
          <el-tree
            v-if="categoryTree.length > 0"
            :data="categoryTree"
            :props="{ label: 'name', children: 'children' }"
            default-expand-all
            node-key="id"
            highlight-current
            @node-click="onCategoryClick"
          >
            <template #default="{ node, data }">
              <span class="tree-node">
                <span>{{ businessForm.categoryIsEntity ? '📍' : '📁' }} {{ node.label }}</span>
                <el-dropdown trigger="click" @command="(cmd) => handleTreeNodeCommand(cmd, data)" @click.stop>
                  <span class="tree-node-menu" @click.stop>
                    <el-icon><MoreFilled /></el-icon>
                  </span>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="edit">
                        <el-icon><Edit /></el-icon> 编辑
                      </el-dropdown-item>
                      <el-dropdown-item command="addChild">
                        <el-icon><Plus /></el-icon> 添加子{{ businessForm.categoryIsEntity ? '区域' : '分类' }}
                      </el-dropdown-item>
                      <el-dropdown-item command="copy">
                        <el-icon><CopyDocument /></el-icon> 复制
                      </el-dropdown-item>
                      <el-dropdown-item command="move">
                        <el-icon><Rank /></el-icon> 移动到...
                      </el-dropdown-item>
                      <el-dropdown-item divided command="delete" style="color: #f56c6c">
                        <el-icon><Delete /></el-icon> 删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </span>
            </template>
          </el-tree>
          
          <!-- 空状态 -->
          <div v-else class="empty-tree-state">
            <div class="empty-icon">{{ businessForm.categoryIsEntity ? '📍' : '📁' }}</div>
            <div class="empty-text">暂无{{ businessForm.categoryIsEntity ? '区域' : '分类' }}数据</div>
            <div class="empty-hint">点击上方按钮添加第一个{{ businessForm.categoryIsEntity ? '区域' : '分类' }}</div>
          </div>
        </div>
        
        <!-- 右侧：实体列表或详情 -->
        <div class="right-panel">
          <template v-if="businessForm.categoryIsEntity">
            <!-- 分类即实体模式 -->
            <template v-if="selectedCategory">
              <!-- 显示选中区域的详情编辑 -->
              <div class="panel-header">
                <span>区域详情 - {{ selectedCategory.name }}</span>
                <div>
                  <el-button type="primary" size="small" text @click="showEditCategoryDialog(selectedCategory)">编辑</el-button>
                  <el-button type="danger" size="small" text @click="deleteCategory(selectedCategory)">删除</el-button>
                </div>
              </div>
              <el-form label-width="100px" class="detail-form">
                <el-form-item label="名称">
                  <el-input :value="selectedCategory.name" disabled />
                </el-form-item>
                <el-form-item label="描述">
                  <el-input v-model="selectedCategory.description" type="textarea" />
                </el-form-item>
                <!-- 动态字段 -->
                <el-form-item v-for="field in modelFields" :key="field.field.id" :label="field.field.name">
                  <el-input v-model="categoryFieldValues[field.field.id]" :placeholder="field.field.type" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="saveCategoryDetail">保存</el-button>
                </el-form-item>
              </el-form>
            </template>
            <template v-else>
              <!-- 空状态：欢迎引导 -->
              <div class="welcome-panel">
                <div class="welcome-icon">📍</div>
                <div class="welcome-title">欢迎使用{{ businessForm.name }}</div>
                <div class="welcome-subtitle">开始管理您的区域</div>
                <div class="welcome-hint">点击左侧「+ 添加区域」创建第一个区域</div>
                <el-divider />
                <div class="welcome-tips">
                  <div class="tip-title">💡 使用提示：</div>
                  <ul class="tip-list">
                    <li>首次添加时，系统会引导您选择或创建区域类型（Model）</li>
                    <li>区域类型定义了区域需要记录哪些信息（如面积、坐标等）</li>
                    <li>支持多级区域结构，如：管廊 > 1号舱 > 设备间A</li>
                    <li>点击区域节点可查看和编辑该区域的详细信息</li>
                  </ul>
                </div>
              </div>
            </template>
          </template>
          
          <template v-else>
            <!-- 纯分类模式：显示实体列表 -->
            <div class="panel-header">
              <span>{{ selectedCategory ? selectedCategory.name + ' - ' : '' }}设备列表</span>
              <el-button type="primary" size="small" @click="showAddEntityDialog">
                <el-icon><Plus /></el-icon> 添加设备
              </el-button>
            </div>
            
            <template v-if="entityList.length > 0">
              <el-table :data="entityList" border size="small">
                <el-table-column prop="id" label="ID" width="80" />
                <el-table-column prop="name" label="名称" />
                <el-table-column v-for="field in modelFields" :key="field.field.id" :label="field.field.name">
                  <template #default="{ row }">
                    {{ row.customFields?.[field.field.id] || '-' }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120">
                  <template #default="{ row }">
                    <el-button type="primary" size="small" text>编辑</el-button>
                    <el-button type="danger" size="small" text @click="deleteEntity(row.id)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </template>
            
            <template v-else>
              <!-- 空状态：欢迎引导 -->
              <div class="welcome-panel">
                <div class="welcome-icon">📦</div>
                <div class="welcome-title">{{ selectedCategory ? '该分类下暂无设备' : '开始管理您的设备' }}</div>
                <div class="welcome-hint">
                  {{ selectedCategory ? '点击右上角「+ 添加设备」添加第一个设备' : '您可以：' }}
                </div>
                <template v-if="!selectedCategory">
                  <ul class="welcome-actions">
                    <li>点击左侧「+ 添加分类」先创建设备分类</li>
                    <li>点击右上角「+ 添加设备」直接添加设备</li>
                  </ul>
                </template>
                <el-divider />
                <div class="welcome-tips">
                  <div class="tip-title">💡 使用提示：</div>
                  <ul class="tip-list">
                    <li>分类用于组织和筛选设备，如：消防设备 > 灭火器 > 干粉灭火器</li>
                    <li>首次添加设备时，系统会引导您选择或创建设备类型（Model）</li>
                    <li>设备类型定义了设备需要记录哪些信息（如型号、位置等）</li>
                  </ul>
                </div>
              </div>
            </template>
          </template>
        </div>
      </div>
    </el-card>

    <!-- 步骤4：添加管理对象类型 -->
    <el-card v-if="wizardStep === 3" class="wizard-step">
      <template #header>
        <span>步骤 4：选择{{ businessForm.categoryIsEntity ? '区域' : '设备' }}类型</span>
      </template>
      
      <div class="object-type-selector">
        <!-- 已有类型 -->
        <div v-if="existingModels.length > 0" class="type-section">
          <h4>── 已有类型（系统内置或已创建的 Model）──</h4>
          <div class="type-cards">
            <div 
              v-for="model in existingModels" 
              :key="model.id" 
              class="type-card existing"
              @click="selectExistingModel(model)"
            >
              <span class="type-icon">📋</span>
              <span class="type-name">{{ model.name }}</span>
            </div>
          </div>
        </div>
        
        <!-- 创建新类型（过滤掉已存在的模板） -->
        <div class="type-section">
          <h4>── 创建新类型 ──</h4>
          <div class="type-cards">
            <template v-for="template in availableTemplates" :key="template.type">
              <div class="type-card" @click="selectTemplate(template.type)">
                <span class="type-icon">{{ template.icon }}</span>
                <span class="type-name">{{ template.name }}</span>
              </div>
            </template>
            <div class="type-card custom" @click="showCustomModelDialog">
              <span class="type-icon">✏️</span>
              <span class="type-name">自定义</span>
            </div>
          </div>
        </div>
        
        <div class="mt-4">
          <el-button @click="wizardStep = 2">返回管理界面</el-button>
        </div>
      </div>
    </el-card>

    <!-- 步骤5：管理数据（完整功能） -->
    <el-card v-if="wizardStep === 4" class="wizard-step">
      <template #header>
        <div class="step-header">
          <span>步骤 5：管理业务数据</span>
          <el-button type="primary" size="small" @click="wizardStep = 2">返回管理界面</el-button>
        </div>
      </template>
      
      <el-alert type="success" :closable="false" class="mb-4">
        业务配置完成！当前模型：{{ currentModel?.name }}，包含 {{ modelFields.length }} 个字段
      </el-alert>
      
      <!-- 数据管理表格 -->
      <div class="data-management">
        <div class="toolbar">
          <el-button type="primary" @click="showAddEntityDialog">添加数据</el-button>
          <el-button @click="loadEntityList">刷新列表</el-button>
        </div>
        
        <el-table :data="entityList" border>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="name" label="名称" />
          <el-table-column v-for="field in modelFields" :key="field.field.id" :label="field.field.name">
            <template #default="{ row }">
              {{ row.customFields?.[field.field.id] || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150">
            <template #default="{ row }">
              <el-button type="primary" size="small" text>编辑</el-button>
              <el-button type="danger" size="small" text @click="deleteEntity(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 添加分类对话框 -->
    <el-dialog v-model="categoryDialogVisible" :title="categoryDialogMode === 'add' ? '添加' + (businessForm.categoryIsEntity ? '区域' : '分类') : '编辑' + (businessForm.categoryIsEntity ? '区域' : '分类')" width="600px" destroy-on-close>
      <el-form :model="categoryForm" label-width="100px" @submit.prevent>
        <el-form-item :label="(businessForm.categoryIsEntity ? '区域' : '分类') + '名称'" required>
          <el-input v-model="categoryForm.name" :placeholder="'请输入' + (businessForm.categoryIsEntity ? '区域' : '分类') + '名称'" />
        </el-form-item>
        <el-form-item v-if="categoryDialogMode === 'add'" :label="'父' + (businessForm.categoryIsEntity ? '区域' : '分类')">
          <el-tree-select
            v-model="categoryForm.parentId"
            :data="categoryTreeForSelect"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            :placeholder="'选择父' + (businessForm.categoryIsEntity ? '区域' : '分类') + '（可选）'"
            clearable
            check-strictly
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="categoryForm.description" type="textarea" :rows="2" />
        </el-form-item>
        
        <!-- 模型字段（当选择了模型时显示） -->
        <template v-if="currentModel && modelFields.length > 0">
          <el-divider content-position="left">
            <span style="font-size: 12px; color: #909399;">{{ currentModel.name }} 字段</span>
          </el-divider>
          <el-form-item 
            v-for="fieldAssignment in modelFields" 
            :key="fieldAssignment.field.id" 
            :label="fieldAssignment.field.name"
            :required="fieldAssignment.required"
          >
            <!-- 根据字段类型显示不同的输入控件 -->
            <template v-if="fieldAssignment.field.type === 'TEXT'">
              <el-input 
                v-model="categoryForm.customFields[fieldAssignment.field.id]" 
                :placeholder="'请输入' + fieldAssignment.field.name"
              />
            </template>
            <template v-else-if="fieldAssignment.field.type === 'NUMBER'">
              <el-input-number 
                v-model="categoryForm.customFields[fieldAssignment.field.id]" 
                :placeholder="'请输入' + fieldAssignment.field.name"
                style="width: 100%"
                controls-position="right"
              />
              <span v-if="fieldAssignment.field.unit" class="field-unit">{{ fieldAssignment.field.unit }}</span>
            </template>
            <template v-else-if="fieldAssignment.field.type === 'DATE'">
              <el-date-picker 
                v-model="categoryForm.customFields[fieldAssignment.field.id]" 
                type="date"
                :placeholder="'选择' + fieldAssignment.field.name"
                style="width: 100%"
              />
            </template>
            <template v-else-if="fieldAssignment.field.type === 'BOOLEAN'">
              <el-switch 
                v-model="categoryForm.customFields[fieldAssignment.field.id]"
              />
            </template>
            <template v-else-if="fieldAssignment.field.type === 'TEXTAREA'">
              <el-input 
                v-model="categoryForm.customFields[fieldAssignment.field.id]" 
                type="textarea"
                :rows="3"
                :placeholder="'请输入' + fieldAssignment.field.name"
              />
            </template>
            <template v-else>
              <el-input 
                v-model="categoryForm.customFields[fieldAssignment.field.id]" 
                :placeholder="'请输入' + fieldAssignment.field.name"
              />
            </template>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button native-type="button" @click="categoryDialogVisible = false">取消</el-button>
        <el-button type="primary" native-type="button" @click="saveCategory" :loading="loading.createCategory">确定</el-button>
      </template>
    </el-dialog>

    <!-- 移动分类对话框 -->
    <el-dialog v-model="moveCategoryDialogVisible" title="移动到..." width="400px" destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="目标位置">
          <el-tree-select
            v-model="moveCategoryTargetId"
            :data="categoryTreeForMove"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            placeholder="选择目标位置（空为顶级）"
            clearable
            check-strictly
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="moveCategoryDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMoveCategory" :loading="loading.moveCategory">确定</el-button>
      </template>
    </el-dialog>

    <!-- 自定义模型对话框 -->
    <el-dialog v-model="modelDialogVisible" title="创建自定义模型" width="800px" destroy-on-close>
      <el-form :model="modelForm" label-width="100px">
        <el-form-item label="模型名称" required>
          <el-input v-model="modelForm.name" placeholder="例如：灭火器" style="width: 300px" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="modelForm.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      
      <el-divider>配置字段</el-divider>
      
      <div class="field-editor">
        <!-- 左侧：字段库 -->
        <div class="field-library">
          <div class="library-header">
            <span>字段库</span>
            <el-button type="primary" text size="small" @click="showAddFieldDialog">
              <el-icon><Plus /></el-icon> 新建
            </el-button>
          </div>
          <div class="library-list">
            <div
              v-for="field in unselectedFields"
              :key="field.id"
              class="field-item"
              draggable="true"
              @dragstart="onFieldDragStart($event, field)"
              @click="addFieldToModel(field)"
            >
              <span class="field-type-icon">{{ getFieldTypeIcon(field.type) }}</span>
              <span class="field-name">{{ field.name }}</span>
              <el-icon class="add-icon"><Plus /></el-icon>
            </div>
            <el-empty v-if="unselectedFields.length === 0" description="暂无可用字段" :image-size="60" />
          </div>
        </div>

        <!-- 中间：箭头指示 -->
        <div class="arrow-indicator">
          <el-icon><ArrowRight /></el-icon>
        </div>

        <!-- 右侧：已选字段（支持排序） -->
        <div 
          class="selected-fields"
          @dragover.prevent
          @drop="onFieldDrop"
        >
          <div class="selected-header">
            <span>已选字段</span>
            <span class="field-count">{{ selectedFields.length }} 个</span>
          </div>
          <div class="selected-list">
            <div
              v-for="(field, index) in selectedFields"
              :key="field.id"
              class="selected-field-item"
              draggable="true"
              @dragstart="onSortDragStart($event, index)"
              @dragover.prevent
              @drop.stop="onSortDrop($event, index)"
            >
              <el-icon class="drag-handle"><Rank /></el-icon>
              <span class="field-type-icon">{{ getFieldTypeIcon(field.type) }}</span>
              <span class="field-name">{{ field.name }}</span>
              <el-icon class="remove-icon" @click="removeFieldFromModel(field)"><Close /></el-icon>
            </div>
            <div v-if="selectedFields.length === 0" class="drop-hint">
              拖拽或点击左侧字段添加到此处
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="modelDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="createCustomModel" :loading="loading.createModel">创建模型</el-button>
      </template>
    </el-dialog>

    <!-- 添加字段对话框 -->
    <el-dialog v-model="fieldDialogVisible" title="创建字段" width="600px" destroy-on-close>
      <el-form :model="fieldForm" label-width="100px" @submit.prevent>
        <el-form-item label="字段名称" required>
          <el-input v-model="fieldForm.name" placeholder="例如：面积" />
        </el-form-item>
        <el-form-item label="字段编码" required>
          <el-input v-model="fieldForm.code" placeholder="例如：area" />
        </el-form-item>
        <el-form-item label="字段类型" required>
          <el-select v-model="fieldForm.type" style="width: 100%" @change="handleFieldTypeChange">
            <el-option label="文本 (TEXT)" value="TEXT" />
            <el-option label="数字 (NUMBER)" value="NUMBER" />
            <el-option label="日期 (DATE)" value="DATE" />
            <el-option label="布尔 (BOOLEAN)" value="BOOLEAN" />
            <el-option label="枚举/下拉 (ENUM)" value="ENUM" />
            <el-option label="多行文本 (TEXTAREA)" value="TEXTAREA" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="fieldForm.type === 'NUMBER'" label="单位">
          <el-input v-model="fieldForm.unit" placeholder="例如：㎡、kg" />
        </el-form-item>
        <!-- ENUM 类型的选项配置 -->
        <el-form-item v-if="fieldForm.type === 'ENUM'" label="选项列表" required>
          <div class="options-container">
            <div v-for="(option, index) in fieldForm.options" :key="index" class="option-row">
              <el-input 
                v-model="option.label" 
                placeholder="显示名称" 
                style="width: 45%"
              />
              <el-input 
                v-model="option.value" 
                placeholder="存储值" 
                style="width: 45%; margin-left: 8px"
              />
              <el-button 
                type="danger" 
                :icon="Delete" 
                circle 
                size="small"
                style="margin-left: 8px"
                @click="removeFieldOption(index)"
              />
            </div>
            <el-button type="primary" :icon="Plus" @click="addFieldOption" style="margin-top: 8px">
              添加选项
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button native-type="button" @click="fieldDialogVisible = false">取消</el-button>
        <el-button type="primary" native-type="button" @click="createField" :loading="loading.createField">创建</el-button>
      </template>
    </el-dialog>

    <!-- 添加实体对话框 -->
    <el-dialog v-model="entityDialogVisible" title="添加管理对象" width="600px" destroy-on-close>
      <el-form :model="entityForm" label-width="100px">
        <el-form-item label="名称" required>
          <el-input v-model="entityForm.name" placeholder="请输入名称" />
        </el-form-item>
        <el-form-item v-for="field in modelFields" :key="field.field.id" :label="field.field.name">
          <el-input 
            v-model="entityForm.customFields[field.field.id]" 
            :placeholder="`请输入${field.field.name}`"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="entityDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="createEntity" :loading="loading.createEntity">创建</el-button>
      </template>
    </el-dialog>

    <!-- 操作日志 -->
    <el-card v-if="operationLogs.length > 0" class="mt-4">
      <template #header>
        <span>📋 操作日志</span>
      </template>
      <el-timeline>
        <el-timeline-item 
          v-for="(log, index) in operationLogs" 
          :key="index"
          :type="log.success ? 'success' : 'danger'"
          :timestamp="log.time"
        >
          {{ log.message }}
        </el-timeline-item>
      </el-timeline>
    </el-card>
  </div>
</template>


<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, MoreFilled, Edit, Delete, CopyDocument, Rank, ArrowRight, Close } from '@element-plus/icons-vue'
import * as DynamicTableApi from '@/api/system/dynamicTable'
import * as BusinessModelApi from '@/api/businessModels'
import * as FieldApi from '@/api/fields'
import * as CategoryApi from '@/api/categories'

defineOptions({ name: 'DynamicBusinessWizard' })

// 向导步骤
const wizardStep = ref(0)

// 加载状态
const loading = reactive({
  createBusiness: false,
  createCategory: false,
  createModel: false,
  createField: false,
  createEntity: false,
  moveCategory: false,
  deleteCategory: false
})

// 步骤1-2：业务配置
const businessForm = reactive({
  name: '',
  code: '',
  needCategory: true,
  categoryIsEntity: false,
  businessTypeId: null as number | null
})

// 分类相关
const categoryTree = ref<any[]>([])
const selectedCategory = ref<any>(null)
const categoryDialogVisible = ref(false)
const categoryDialogMode = ref<'add' | 'edit'>('add')
const categoryForm = reactive({
  id: null as number | null,
  name: '',
  parentId: null as number | null,
  description: '',
  customFields: {} as Record<number, any>
})
const categoryFieldValues = reactive<Record<number, string>>({})

// 移动分类相关
const moveCategoryDialogVisible = ref(false)
const moveCategoryTargetId = ref<number | null>(null)
const movingCategory = ref<any>(null)

// 模型相关
const existingModels = ref<any[]>([])
const currentModel = ref<any>(null)
const modelDialogVisible = ref(false)
const modelForm = reactive({
  name: '',
  description: ''
})
const modelFields = ref<any[]>([])

// 字段相关
const availableFields = ref<any[]>([])
const selectedFieldIds = ref<number[]>([])

// 基础字段不需要写入 models/fields/batch-assign
const isBaseField = (fieldItem: any) => {
  if (!fieldItem) return false
  const source = String(fieldItem.fieldSource ?? fieldItem.source ?? '').toUpperCase()
  const editable = fieldItem.editable as boolean | undefined
  const deletable = (fieldItem.removable ?? fieldItem.deletable) as boolean | undefined
  if (source === 'BASE' || source === 'SYSTEM' || source === 'BUILTIN') return true
  if (editable === false) return true
  if (deletable === false) return true
  return false
}
const fieldDialogVisible = ref(false)
const fieldForm = reactive({
  name: '',
  code: '',
  type: 'TEXT',
  unit: '',
  options: [] as { label: string; value: string }[]
})

// 实体相关
const entityList = ref<any[]>([])
const entityDialogVisible = ref(false)
const entityForm = reactive({
  name: '',
  customFields: {} as Record<number, string>
})

// 操作日志
const operationLogs = ref<{ message: string; success: boolean; time: string }[]>([])

// 模板定义
const templates = [
  { type: 'equipment', name: '设备', icon: '📦' },
  { type: 'region', name: '区域', icon: '📍' },
  { type: 'task', name: '任务', icon: '📋' }
]

// 计算属性
const flatCategoryList = computed(() => {
  const result: any[] = []
  const flatten = (nodes: any[]) => {
    for (const node of nodes) {
      result.push(node)
      if (node.children?.length) {
        flatten(node.children)
      }
    }
  }
  flatten(categoryTree.value)
  return result
})

// 过滤掉已存在的模板
const availableTemplates = computed(() => {
  const existingNames = new Set(existingModels.value.map(m => m.name))
  return templates.filter(t => !existingNames.has(t.name))
})

// 已选字段（保持顺序）
const selectedFields = computed(() => {
  return selectedFieldIds.value
    .map(id => availableFields.value.find(f => f.id === id))
    .filter((f): f is any => f !== undefined)
})

// 未选字段
const unselectedFields = computed(() => {
  const selectedSet = new Set(selectedFieldIds.value)
  return availableFields.value.filter(f => !selectedSet.has(f.id))
})

// 用于树选择器的分类数据（添加子分类时使用）
const categoryTreeForSelect = computed(() => {
  return categoryTree.value
})

// 用于移动分类的树数据（排除当前节点及其子节点）
const categoryTreeForMove = computed(() => {
  if (!movingCategory.value) return categoryTree.value
  
  const excludeIds = new Set<number>()
  const collectIds = (node: any) => {
    excludeIds.add(node.id)
    if (node.children?.length) {
      node.children.forEach(collectIds)
    }
  }
  collectIds(movingCategory.value)
  
  const filterTree = (nodes: any[]): any[] => {
    return nodes
      .filter(node => !excludeIds.has(node.id))
      .map(node => ({
        ...node,
        children: node.children?.length ? filterTree(node.children) : []
      }))
  }
  
  return filterTree(categoryTree.value)
})


// 添加日志
const addLog = (message: string, success: boolean) => {
  operationLogs.value.unshift({
    message,
    success,
    time: new Date().toLocaleTimeString()
  })
}

// 中文转拼音简码（简单实现）
const chineseToCode = (chinese: string): string => {
  const map: Record<string, string> = {
    '区域': 'region',
    '设备': 'equipment', 
    '任务': 'task',
    '人员': 'person',
    '物资': 'material',
    '巡检': 'inspection',
    '维修': 'maintenance',
    '告警': 'alarm',
    '消防': 'fire',
    '安全': 'safety'
  }
  // 先尝试直接匹配
  if (map[chinese]) return map[chinese]
  // 尝试部分匹配
  for (const [key, value] of Object.entries(map)) {
    if (chinese.includes(key)) return value
  }
  // 默认使用时间戳
  return 'biz_' + Date.now()
}

// 根据名称自动生成编码
const generateCode = () => {
  if (businessForm.name) {
    businessForm.code = chineseToCode(businessForm.name)
  }
}

// 步骤1 -> 步骤2
const goToStep2 = () => {
  if (businessForm.needCategory) {
    wizardStep.value = 1
  } else {
    // 不需要分类，直接创建业务
    createBusinessType()
  }
}

// 创建业务类型
const createBusinessType = async () => {
  loading.createBusiness = true
  try {
    // 先检查业务类型是否已存在
    let existingConfig = null
    try {
      existingConfig = await DynamicTableApi.getBusinessTypeConfigByCode(businessForm.code)
    } catch (e) {
      // 不存在，继续创建
    }
    
    if (existingConfig) {
      // 业务类型已存在，直接使用
      businessForm.businessTypeId = existingConfig.id
      addLog(`业务类型 "${businessForm.code}" 已存在，继续使用现有配置`, true)
      ElMessage.info('业务类型已存在，继续使用现有配置')
    } else {
      // 生成专用表名
      const tableName = 'biz_' + businessForm.code + '_' + Date.now()
      
      const configId = await DynamicTableApi.createBusinessTypeConfig({
        businessTypeCode: businessForm.code,
        name: businessForm.name,
        storageType: 'DEDICATED',
        dedicatedTableName: tableName,
        description: businessForm.name + ' - 动态业务',
        status: 1
      })
      
      businessForm.businessTypeId = configId
      addLog(`业务类型 "${businessForm.name}" 创建成功`, true)
      ElMessage.success('业务创建成功')
    }
    
    // 加载分类树和字段库
    await loadCategoryTree()
    await loadAvailableFields()
    
    wizardStep.value = 2
  } catch (error: any) {
    addLog(`创建业务类型失败: ${error.message || error}`, false)
    ElMessage.error('创建失败: ' + (error.message || error))
  } finally {
    loading.createBusiness = false
  }
}

// 加载分类树
const loadCategoryTree = async () => {
  try {
    const res = await CategoryApi.getCategoryTree(businessForm.code)
    categoryTree.value = res || []
  } catch (error) {
    console.error('加载分类树失败:', error)
    categoryTree.value = []
  }
}

// 待添加分类的父节点ID（用于 Model 选择后创建分类）
const pendingCategoryParentId = ref<number | null>(null)

// 加载已有模型列表
const loadExistingModels = async () => {
  if (!businessForm.code) return
  try {
    const modelList = await BusinessModelApi.getBusinessModelList({ 
      businessTypeCode: businessForm.code 
    })
    // 将已有模型添加到 existingModels 列表中（去重）
    if (modelList && modelList.length > 0) {
      const existingIds = new Set(existingModels.value.map(m => m.id))
      for (const model of modelList) {
        if (!existingIds.has(model.id)) {
          existingModels.value.push({ id: model.id, name: model.name })
        }
      }
    }
    addLog(`加载已有模型 ${existingModels.value.length} 个`, true)
  } catch (error) {
    console.error('加载已有模型失败:', error)
  }
}

// 进入模型选择页面
const goToModelSelection = async () => {
  await loadExistingModels()
  wizardStep.value = 3
}

// 显示添加分类对话框
const showAddCategoryDialog = async (parentId: number | null = null) => {
  // 根据 requirements.md 1.4 流程：每次添加分类/区域时都需要先选择 Model
  // 因为不同的分类节点可以使用不同的 Model（如：管廊段、防火区、舱室等）
  // 先保存 parentId，然后跳转到 Model 选择步骤
  pendingCategoryParentId.value = parentId
  
  // 加载已有模型，确保在模型选择页面显示所有已创建的模型
  await loadExistingModels()
  
  wizardStep.value = 3
  addLog(`添加${businessForm.categoryIsEntity ? '区域' : '分类'}，请先选择${businessForm.categoryIsEntity ? '区域' : '对象'}类型`, true)
}

// 显示编辑分类对话框
const showEditCategoryDialog = (category: any) => {
  categoryDialogMode.value = 'edit'
  categoryForm.id = category.id
  categoryForm.name = category.name
  categoryForm.parentId = category.parentId
  categoryForm.description = category.description || ''
  // 加载已有的自定义字段值
  categoryForm.customFields = category.customFields || {}
  categoryDialogVisible.value = true
}

// 保存分类（创建或更新）
const saveCategory = async () => {
  console.log('[saveCategory] 开始保存分类', { mode: categoryDialogMode.value, form: categoryForm })
  if (!categoryForm.name) {
    ElMessage.warning('请输入名称')
    return
  }
  loading.createCategory = true
  try {
    if (categoryDialogMode.value === 'add') {
      console.log('[saveCategory] 创建分类...')
      await CategoryApi.createCategory({
        name: categoryForm.name,
        businessTypeCode: businessForm.code,
        parentId: categoryForm.parentId || undefined,
        description: categoryForm.description,
        isEntity: businessForm.categoryIsEntity,
        entityModelId: currentModel.value?.id,
        customFields: Object.keys(categoryForm.customFields).length > 0 
          ? JSON.stringify(categoryForm.customFields) 
          : undefined,
        status: 1
      })
      addLog(`${businessForm.categoryIsEntity ? '区域' : '分类'} "${categoryForm.name}" 创建成功`, true)
      ElMessage.success('创建成功')
    } else {
      console.log('[saveCategory] 更新分类...')
      await CategoryApi.updateCategory({
        id: categoryForm.id!,
        name: categoryForm.name,
        description: categoryForm.description,
        businessTypeCode: businessForm.code,
        customFields: Object.keys(categoryForm.customFields).length > 0 
          ? JSON.stringify(categoryForm.customFields) 
          : undefined,
        status: 1
      })
      console.log('[saveCategory] 更新成功')
      addLog(`${businessForm.categoryIsEntity ? '区域' : '分类'} "${categoryForm.name}" 更新成功`, true)
      ElMessage.success('更新成功')
    }
    categoryDialogVisible.value = false
    console.log('[saveCategory] 重新加载分类树...')
    await loadCategoryTree()
    console.log('[saveCategory] 完成')
  } catch (error: any) {
    console.error('[saveCategory] 保存失败:', error)
    addLog(`保存失败: ${error.message || error}`, false)
    ElMessage.error('保存失败')
  } finally {
    loading.createCategory = false
  }
}

// 删除分类
const deleteCategory = async (category: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除"${category.name}"吗？${category.children?.length ? '该节点下的子节点也会被删除。' : ''}`,
      '删除确认',
      { type: 'warning' }
    )
    
    loading.deleteCategory = true
    await CategoryApi.deleteCategory(category.id, businessForm.code, true)
    addLog(`${businessForm.categoryIsEntity ? '区域' : '分类'} "${category.name}" 删除成功`, true)
    ElMessage.success('删除成功')
    
    // 如果删除的是当前选中的节点，清空选中状态
    if (selectedCategory.value?.id === category.id) {
      selectedCategory.value = null
    }
    
    await loadCategoryTree()
  } catch (error: any) {
    if (error !== 'cancel') {
      addLog(`删除失败: ${error.message || error}`, false)
      ElMessage.error('删除失败')
    }
  } finally {
    loading.deleteCategory = false
  }
}

// 复制分类
const copyCategory = async (category: any) => {
  try {
    await CategoryApi.createCategory({
      name: category.name + ' (副本)',
      businessTypeCode: businessForm.code,
      parentId: category.parentId || undefined,
      description: category.description,
      isEntity: businessForm.categoryIsEntity,
      status: 1
    })
    addLog(`${businessForm.categoryIsEntity ? '区域' : '分类'} "${category.name}" 复制成功`, true)
    ElMessage.success('复制成功')
    await loadCategoryTree()
  } catch (error: any) {
    addLog(`复制失败: ${error.message || error}`, false)
    ElMessage.error('复制失败')
  }
}

// 显示移动分类对话框
const showMoveCategoryDialog = (category: any) => {
  movingCategory.value = category
  moveCategoryTargetId.value = null
  moveCategoryDialogVisible.value = true
}

// 确认移动分类
const confirmMoveCategory = async () => {
  if (!movingCategory.value) return
  
  loading.moveCategory = true
  try {
    // 通过更新 parentId 实现移动
    await CategoryApi.updateCategory({
      id: movingCategory.value.id,
      businessTypeCode: businessForm.code,
      parentId: moveCategoryTargetId.value || 0,  // 0 表示移动到顶级
      status: 1
    })
    addLog(`${businessForm.categoryIsEntity ? '区域' : '分类'} "${movingCategory.value.name}" 移动成功`, true)
    ElMessage.success('移动成功')
    moveCategoryDialogVisible.value = false
    await loadCategoryTree()
  } catch (error: any) {
    addLog(`移动失败: ${error.message || error}`, false)
    ElMessage.error('移动失败')
  } finally {
    loading.moveCategory = false
  }
}

// 处理树节点菜单命令
const handleTreeNodeCommand = (command: string, data: any) => {
  switch (command) {
    case 'edit':
      showEditCategoryDialog(data)
      break
    case 'addChild':
      showAddCategoryDialog(data.id)
      break
    case 'copy':
      copyCategory(data)
      break
    case 'move':
      showMoveCategoryDialog(data)
      break
    case 'delete':
      deleteCategory(data)
      break
  }
}

// 点击分类节点
const onCategoryClick = (data: any) => {
  selectedCategory.value = data
  if (!businessForm.categoryIsEntity) {
    // 纯分类模式，加载该分类下的实体
    loadEntityList()
  }
}

// 保存分类详情
const saveCategoryDetail = () => {
  ElMessage.success('保存成功')
  addLog(`分类 "${selectedCategory.value?.name}" 详情已保存`, true)
}


// 加载可用字段
const loadAvailableFields = async () => {
  try {
    const res = await FieldApi.getFieldList({ status: 1 })
    availableFields.value = res?.list || res || []
  } catch (error) {
    console.error('加载字段失败:', error)
    availableFields.value = []
  }
}

// 选择已有模型
const selectExistingModel = (model: any) => {
  currentModel.value = model
  loadModelFields()
  addLog(`选择已有模型 "${model.name}"`, true)
  
  // 选择 Model 后，弹出添加分类对话框（按照 requirements.md 1.4 流程）
  showCategoryDialogAfterModelSelect()
}

// Model 选择后显示添加分类对话框
const showCategoryDialogAfterModelSelect = () => {
  categoryDialogMode.value = 'add'
  categoryForm.id = null
  categoryForm.name = ''
  categoryForm.parentId = pendingCategoryParentId.value
  categoryForm.description = ''
  // 初始化自定义字段
  categoryForm.customFields = {}
  categoryDialogVisible.value = true
  // 返回步骤3界面，但对话框会显示在上面
  wizardStep.value = 2
}

// 选择模板（先查询是否已存在，存在则使用，不存在才创建）
const selectTemplate = async (templateType: string) => {
  const templateNames: Record<string, string> = {
    equipment: '设备',
    region: '区域',
    task: '任务'
  }
  
  const modelName = templateNames[templateType] || templateType
  
  try {
    // 先查询该业务类型下的所有模型
    const modelList = await BusinessModelApi.getBusinessModelList({ 
      businessTypeCode: businessForm.code 
    })
    
    // 在前端过滤出同名模型
    const existingModel = modelList?.find((m: any) => m.name === modelName)
    
    if (existingModel) {
      // 已存在，直接使用
      currentModel.value = { id: existingModel.id, name: existingModel.name }
      if (!existingModels.value.find(m => m.id === existingModel.id)) {
        existingModels.value.push(currentModel.value)
      }
      addLog(`选择已有模型 "${modelName}"`, true)
      ElMessage.success(`已选择模型: ${modelName}`)
    } else {
      // 不存在，创建新模型
      const modelId = await BusinessModelApi.createBusinessModel({
        name: modelName,
        businessTypeCode: businessForm.code,
        description: `基于${modelName}模板创建`,
        status: 1
      })
      
      currentModel.value = { id: modelId, name: modelName }
      existingModels.value.push(currentModel.value)
      addLog(`创建模型 "${modelName}" 成功`, true)
      ElMessage.success('模型创建成功')
    }
    
    // 加载模型字段
    await loadModelFields()
    
    // 选择 Model 后，弹出添加分类对话框（按照 requirements.md 1.4 流程）
    showCategoryDialogAfterModelSelect()
  } catch (error: any) {
    addLog(`选择/创建模型失败: ${error.message || error}`, false)
    ElMessage.error('操作失败: ' + (error.message || error))
  }
}

// 显示自定义模型对话框
const showCustomModelDialog = async () => {
  modelForm.name = ''
  modelForm.description = ''
  selectedFieldIds.value = []
  await loadAvailableFields()
  modelDialogVisible.value = true
}

// 获取字段类型图标
const getFieldTypeIcon = (type: string): string => {
  const icons: Record<string, string> = {
    TEXT: '📝',
    NUMBER: '🔢',
    DATE: '📅',
    BOOLEAN: '✅',
    SELECT: '📋',
    TEXTAREA: '📄'
  }
  return icons[type] || '📝'
}

// 添加字段到模型
const addFieldToModel = (field: any) => {
  if (!selectedFieldIds.value.includes(field.id)) {
    selectedFieldIds.value.push(field.id)
  }
}

// 从模型移除字段
const removeFieldFromModel = (field: any) => {
  const index = selectedFieldIds.value.indexOf(field.id)
  if (index > -1) {
    selectedFieldIds.value.splice(index, 1)
  }
}

// 字段拖拽相关
let draggedField: any = null
let draggedIndex: number | null = null

const onFieldDragStart = (event: DragEvent, field: any) => {
  draggedField = field
  draggedIndex = null
  event.dataTransfer?.setData('text/plain', field.id.toString())
}

const onFieldDrop = () => {
  if (draggedField && !selectedFieldIds.value.includes(draggedField.id)) {
    selectedFieldIds.value.push(draggedField.id)
  }
  draggedField = null
}

// 排序拖拽
const onSortDragStart = (event: DragEvent, index: number) => {
  draggedIndex = index
  draggedField = null
  event.dataTransfer?.setData('text/plain', index.toString())
}

const onSortDrop = (event: DragEvent, targetIndex: number) => {
  if (draggedIndex !== null && draggedIndex !== targetIndex) {
    const ids = [...selectedFieldIds.value]
    const [removed] = ids.splice(draggedIndex, 1)
    ids.splice(targetIndex, 0, removed)
    selectedFieldIds.value = ids
  }
  draggedIndex = null
}

// 创建自定义模型
const createCustomModel = async () => {
  if (!modelForm.name) {
    ElMessage.warning('请输入模型名称')
    return
  }
  loading.createModel = true
  try {
    const modelId = await BusinessModelApi.createBusinessModel({
      name: modelForm.name,
      businessTypeCode: businessForm.code,
      description: modelForm.description,
      status: 1
    })
    
    // 分配字段
    if (selectedFieldIds.value.length > 0) {
      const selectedFields = selectedFieldIds.value
        .map(id => availableFields.value.find((f: any) => f?.id === id))
        .filter(Boolean)
      const writableIds = selectedFields.filter((f: any) => !isBaseField(f)).map((f: any) => f.id)
      await BusinessModelApi.assignFieldsToModel({
        modelId,
        fieldAssignments: writableIds.map(fieldId => ({
          fieldId,
          required: false
        }))
      })
    }
    
    currentModel.value = { id: modelId, name: modelForm.name }
    existingModels.value.push(currentModel.value)
    
    addLog(`自定义模型 "${modelForm.name}" 创建成功，包含 ${selectedFieldIds.value.length} 个字段`, true)
    ElMessage.success('模型创建成功')
    
    modelDialogVisible.value = false
    await loadModelFields()
    
    // 选择 Model 后，弹出添加分类对话框（按照 requirements.md 1.4 流程）
    showCategoryDialogAfterModelSelect()
  } catch (error: any) {
    addLog(`创建模型失败: ${error.message || error}`, false)
    ElMessage.error('创建失败')
  } finally {
    loading.createModel = false
  }
}

// 加载模型字段
const loadModelFields = async () => {
  if (!currentModel.value?.id) return
  try {
    const res = await BusinessModelApi.getModelFields(currentModel.value.id)
    modelFields.value = res || []
  } catch (error) {
    console.error('加载模型字段失败:', error)
    modelFields.value = []
  }
}


// 显示添加字段对话框
const showAddFieldDialog = () => {
  fieldForm.name = ''
  fieldForm.code = ''
  fieldForm.type = 'TEXT'
  fieldForm.unit = ''
  fieldForm.options = []
  fieldDialogVisible.value = true
}

// 处理字段类型变更
const handleFieldTypeChange = (type: string) => {
  // 切换到 ENUM 类型时，初始化 options 数组
  if (type === 'ENUM' && fieldForm.options.length === 0) {
    fieldForm.options = [{ label: '', value: '' }]
  }
}

// 添加字段选项
const addFieldOption = () => {
  fieldForm.options.push({ label: '', value: '' })
}

// 删除字段选项
const removeFieldOption = (index: number) => {
  fieldForm.options.splice(index, 1)
}

// 创建字段
const createField = async () => {
  if (!fieldForm.name || !fieldForm.code) {
    ElMessage.warning('请输入字段名称和编码')
    return
  }
  // ENUM 类型需要至少一个有效选项
  if (fieldForm.type === 'ENUM') {
    const validOptions = fieldForm.options.filter(opt => opt.label && opt.value)
    if (validOptions.length === 0) {
      ElMessage.warning('枚举类型至少需要一个有效选项')
      return
    }
  }
  loading.createField = true
  try {
    // 构建请求数据
    const requestData: any = {
      name: fieldForm.name,
      code: fieldForm.code,
      type: fieldForm.type,
      unit: fieldForm.unit || undefined,
      status: 1
    }
    // ENUM 类型添加 options
    if (fieldForm.type === 'ENUM' && fieldForm.options.length > 0) {
      const validOptions = fieldForm.options.filter(opt => opt.label && opt.value)
      requestData.options = JSON.stringify(validOptions)
    }

    const fieldId = await FieldApi.createField(requestData)
    
    addLog(`字段 "${fieldForm.name}" 创建成功`, true)
    ElMessage.success('字段创建成功')
    
    fieldDialogVisible.value = false
    await loadAvailableFields()
    
    // 自动选中新创建的字段
    selectedFieldIds.value.push(fieldId)
  } catch (error: any) {
    addLog(`创建字段失败: ${error.message || error}`, false)
    ElMessage.error('创建失败')
  } finally {
    loading.createField = false
  }
}

// 显示添加实体对话框
const showAddEntityDialog = async () => {
  // 纯分类模式：首次添加时需要先选择 Model
  if (!currentModel.value) {
    // 加载已有模型，然后跳转到步骤4选择 Model
    await loadExistingModels()
    wizardStep.value = 3
    addLog('首次添加管理对象，请先选择对象类型', true)
    return
  }
  
  entityForm.name = ''
  entityForm.customFields = {}
  entityDialogVisible.value = true
}

// 创建实体
const createEntity = async () => {
  if (!entityForm.name) {
    ElMessage.warning('请输入名称')
    return
  }
  if (!currentModel.value?.id) {
    ElMessage.warning('请先选择管理对象类型')
    return
  }
  loading.createEntity = true
  try {
    await DynamicTableApi.insertDynamicTableData(currentModel.value.id, {
      name: entityForm.name,
      ...entityForm.customFields
    })
    
    addLog(`管理对象 "${entityForm.name}" 创建成功`, true)
    ElMessage.success('创建成功')
    
    entityDialogVisible.value = false
    await loadEntityList()
  } catch (error: any) {
    addLog(`创建实体失败: ${error.message || error}`, false)
    ElMessage.error('创建失败')
  } finally {
    loading.createEntity = false
  }
}

// 加载实体列表
const loadEntityList = async () => {
  if (!currentModel.value?.id) return
  try {
    const res = await DynamicTableApi.listDynamicTableData(currentModel.value.id, 1, 50)
    entityList.value = res?.list || []
  } catch (error) {
    console.error('加载实体列表失败:', error)
    entityList.value = []
  }
}

// 删除实体
const deleteEntity = async (id: number) => {
  if (!currentModel.value?.id) return
  try {
    await DynamicTableApi.deleteDynamicTableData(currentModel.value.id, id)
    addLog(`删除实体成功`, true)
    ElMessage.success('删除成功')
    await loadEntityList()
  } catch (error: any) {
    addLog(`删除失败: ${error.message || error}`, false)
    ElMessage.error('删除失败')
  }
}
</script>


<style scoped>
.dynamic-business-wizard {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.step-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.wizard-step {
  margin-bottom: 20px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
  line-height: 1.5;
}

/* 选项卡片样式 */
.option-label {
  font-size: 14px;
  color: #303133;
  margin-bottom: 12px;
}

.radio-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.radio-option {
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.radio-option:hover {
  border-color: #409eff;
}

.radio-option.active {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.radio-option .el-radio {
  margin-bottom: 8px;
}

.radio-option .el-radio :deep(.el-radio__label) {
  font-weight: 500;
  font-size: 14px;
}

.option-desc {
  font-size: 12px;
  color: #909399;
  margin-left: 24px;
  line-height: 1.6;
}

/* 管理界面布局 */
.management-layout {
  display: flex;
  gap: 20px;
  min-height: 400px;
}

.left-panel {
  width: 280px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
}

.right-panel {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e4e7ed;
  font-weight: 500;
}

.tree-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 8px;
}

.tree-node-menu {
  display: none;
  padding: 4px;
  cursor: pointer;
  color: #909399;
  border-radius: 4px;
}

.tree-node-menu:hover {
  background-color: #f0f0f0;
  color: #409eff;
}

.el-tree-node__content:hover .tree-node-menu {
  display: inline-flex;
}

/* 空状态样式 */
.empty-tree-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #909399;
}

.empty-tree-state .empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-tree-state .empty-text {
  font-size: 14px;
  margin-bottom: 8px;
}

.empty-tree-state .empty-hint {
  font-size: 12px;
  color: #c0c4cc;
}

.detail-form {
  max-width: 500px;
}

/* 欢迎面板样式 */
.welcome-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
}

.welcome-panel .welcome-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.8;
}

.welcome-panel .welcome-title {
  font-size: 18px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
}

.welcome-panel .welcome-subtitle {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}

.welcome-panel .welcome-hint {
  font-size: 14px;
  color: #909399;
  margin-bottom: 16px;
}

.welcome-panel .welcome-actions {
  list-style: none;
  padding: 0;
  margin: 0 0 16px 0;
  text-align: left;
}

.welcome-panel .welcome-actions li {
  font-size: 14px;
  color: #606266;
  padding: 4px 0;
}

.welcome-panel .welcome-actions li::before {
  content: '• ';
  color: #409eff;
}

.welcome-panel .welcome-tips {
  text-align: left;
  width: 100%;
  max-width: 400px;
}

.welcome-panel .tip-title {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
  margin-bottom: 8px;
}

.welcome-panel .tip-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.welcome-panel .tip-list li {
  font-size: 12px;
  color: #909399;
  padding: 4px 0;
  line-height: 1.6;
}

.welcome-panel .tip-list li::before {
  content: '• ';
  color: #67c23a;
}

/* 对象类型选择器 */
.object-type-selector {
  padding: 20px;
}

.type-section {
  margin-bottom: 24px;
}

.type-section h4 {
  color: #909399;
  margin-bottom: 16px;
  text-align: center;
}

.type-cards {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.type-card {
  width: 120px;
  height: 100px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.type-card:hover {
  border-color: #409eff;
  box-shadow: 0 2px 12px rgba(64, 158, 255, 0.2);
}

.type-card.existing {
  background-color: #f0f9eb;
  border-color: #67c23a;
}

.type-card.custom {
  border-style: dashed;
}

.type-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.type-name {
  font-size: 14px;
  color: #303133;
}

/* 字段选择器 */
.field-selector {
  max-height: 300px;
  overflow-y: auto;
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.field-checkbox {
  display: block;
  margin-bottom: 8px;
}

/* 字段编辑器样式 */
.field-editor {
  display: flex;
  gap: 16px;
  min-height: 300px;
}

.field-library {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
}

.library-header, .selected-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  font-weight: 500;
}

.field-count {
  font-size: 12px;
  color: #909399;
}

.library-list, .selected-list {
  padding: 8px;
  max-height: 280px;
  overflow-y: auto;
}

.field-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 4px;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.field-item:hover {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.field-item:hover .add-icon {
  opacity: 1;
}

.field-type-icon {
  margin-right: 8px;
  font-size: 16px;
}

.field-name {
  flex: 1;
  font-size: 14px;
}

.add-icon {
  opacity: 0;
  color: #409eff;
  transition: opacity 0.2s;
}

.arrow-indicator {
  display: flex;
  align-items: center;
  color: #c0c4cc;
  font-size: 24px;
}

.selected-fields {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
  border: 2px dashed #e4e7ed;
}

.selected-fields:hover {
  border-color: #409eff;
}

.selected-field-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 4px;
  background-color: #f0f9eb;
  border: 1px solid #67c23a;
  border-radius: 6px;
  cursor: move;
}

.drag-handle {
  margin-right: 8px;
  color: #909399;
  cursor: move;
}

.remove-icon {
  color: #f56c6c;
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.remove-icon:hover {
  opacity: 1;
}

.drop-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: #909399;
  font-size: 14px;
}

/* 数据管理 */
.data-management .toolbar {
  margin-bottom: 16px;
}

/* 字段单位 */
.field-unit {
  margin-left: 8px;
  color: #909399;
  font-size: 12px;
}

/* 通用 */
.mb-4 {
  margin-bottom: 16px;
}

.mt-2 {
  margin-top: 8px;
}

.mt-4 {
  margin-top: 16px;
}

/* 字段选项配置 */
.options-container {
  width: 100%;
}

.option-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
</style>
