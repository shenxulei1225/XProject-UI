<template>
  <el-drawer
    v-model="dialogVisible"
    title="模型管理"
    direction="rtl"
    size="60%"
    class="model-manage-drawer"
    :close-on-click-modal="false"
    @close="closeDrawer"
  >
    <div class="model-manage-content">
      <!-- 左侧：模板和模型树 -->
      <div class="model-tree-section">

        <!-- 下：模型树 -->
        <div class="model-tree-section-bottom" ref="modelTreeSectionBottomRef">
          <div class="section-header">
            <h3 class="section-title">模型
              <!-- <span v-if="!modelSearchExpanded" style="font-size: 12px; color: #909399; margin-left: 10px;">基础字段集基础上扩展的字段集</span> -->
            </h3>
            <div class="header-actions">
              <div
                class="model-search-wrapper"
                :class="{ 'is-expanded': modelSearchExpanded }"
              >
                <el-input
                  v-model="modelSearchKeyword"
                  placeholder="搜索模型"
                  clearable
                  size="small"
                  class="model-search-input"
                  @input="handleModelSearch"
                  @keyup.enter="handleModelSearch"
                  @blur="handleModelSearchBlur"
                  style="max-width: 150px"
                >
                  <template #prefix>
                    <el-icon><Search /></el-icon>
                  </template>
                </el-input>
                <el-button
                  class="model-search-toggle"
                  circle
                  size="small"
                  @click="toggleModelSearch"
                >
                  <el-icon><Search /></el-icon>
                </el-button>
              </div>
              <el-button 
                type="primary" 
                size="small" 
                @click="handleCreateModel"
              >
                <el-icon><Plus /></el-icon>
                新增模型
              </el-button>
            </div>
          </div>
          <div class="tree-container" ref="modelTreeContainerRef">
            <el-tree
              v-if="filteredModelTree.length > 0"
              ref="modelTreeRef"
              :data="filteredModelTree"
              :props="{ children: 'children', label: 'name' }"
              :default-expand-all="true"
              :highlight-current="true"
              :expand-on-click-node="false"
              node-key="id"
              @node-click="handleModelNodeClick"
            >
              <template #default="{ node, data }">
                <div 
                  class="tree-node-content"
                  :draggable="true"
                  @mouseenter="handleModelNodeHover(data)"
                  @mouseleave="handleModelNodeLeave"
                  @dragstart="handleModelDragStart(data, $event)"
                  @dragend="handleModelDragEnd"
                >
                  <span class="tree-node-main">
                    <!-- <el-tag type="info" size="small" class="model-tag">
                      模型
                    </el-tag> -->
                    <span class="node-label">{{ node.label }}</span>
                  </span>
                  <div 
                    class="tree-node-actions"
                    :class="{ 'is-visible': hoveredModelId === data.id }"
                    @click.stop
                  >
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click.stop="handleEditModel(data)"
                      title="编辑"
                    >
                      <el-icon><Edit /></el-icon>
                    </el-button>
                    <el-button
                      type="danger"
                      link
                      size="small"
                      @click.stop="handleDeleteModel(data)"
                      title="删除"
                    >
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </div>
                </div>
              </template>
            </el-tree>
            <el-empty v-else :description="modelSearchKeyword ? '未找到匹配的模型' : '暂无模型数据'" :image-size="80" />
          </div>
        </div>
      </div>

      <!-- 固定位置的模型预览悬浮框 -->
      <div
        v-if="hoverPreview.visible"
        class="fixed-model-preview"
        :style="getFixedPreviewStyle"
        @mouseenter="handlePreviewMouseEnter"
        @mouseleave="handlePreviewMouseLeave"
      >
        <div
          class="model-preview-popover"
          v-loading="hoverPreview.loading"
          element-loading-text="加载字段中..."
        >
          <div class="preview-header">
            <div class="preview-title">
              模型预览-
              <span class="preview-name">{{ getPreviewModelName }}</span>
            </div>
          </div>
          <el-divider />
          <div class="preview-body">
            <el-form
              v-if="hoverPreview.fields.length"
              label-width="110px"
              size="small"
              class="preview-form"
            >
              <el-form-item
                v-for="field in hoverPreview.fields"
                :key="getBoundFieldItemKey(field)"
                :label="field.name || field.fieldName || field.field?.name || '未命名字段'"
                class="preview-form-item"
              >
                <div class="preview-field-control">
                  <el-switch
                    v-if="getBoundFieldType(field) === 'BOOLEAN'"
                    :model-value="field.previewValue ?? false"
                    
                  />
                  <el-input-number
                    v-else-if="['INTEGER', 'FLOAT', 'NUMBER'].includes(getBoundFieldType(field))"
                    :model-value="field.previewValue ?? null"
                    :controls="false"
                    
                    style="width: 100%;"
                  />
                  <el-date-picker
                    v-else-if="getBoundFieldType(field) === 'DATE'"
                    type="date"
                    :model-value="field.previewValue || null"
                    placeholder="日期"
                    
                    style="width: 100%;"
                  />
                  <el-date-picker
                    v-else-if="getBoundFieldType(field) === 'DATETIME'"
                    type="datetime"
                    :model-value="field.previewValue || null"
                    placeholder="日期时间"
                    
                    style="width: 100%;"
                  />
                  <el-select
                    v-else-if="getBoundFieldType(field) === 'ENUM'"
                    :model-value="field.previewValue"
                    
                    style="width: 100%;"
                  >
                    <el-option
                      v-for="option in getBoundEnumOptions(field)"
                      :key="option.value"
                      :label="option.label"
                      :value="option.value"
                    />
                  </el-select>
                  <el-input
                    v-else
                    :model-value="field.previewValue ?? ''"
                    
                  />
                  <span class="field-unit" v-if="getBoundFieldUnit(field)">
                    {{ getBoundFieldUnit(field) }}
                  </span>
                </div>
                <!-- <div class="field-desc" v-if="field.description">
                  {{ field.description }}
                </div> -->
              </el-form-item>
            </el-form>
            <el-empty
              v-else
              description="暂无绑定字段"
              :image-size="80"
            />
          </div>
        </div>
      </div>

      <!-- 右侧：新增/编辑表单 -->
      <div class="model-form-section" ref="modelFormSectionRef" v-loading="formLoading">
        <div class="form-container">
          <div class="template-model-content">
            <!-- 上：基础信息表单 -->
            <div class="template-model-form" v-if="!isPreviewMode">
              <div class="section-title">{{ formSectionTitle }}</div>
              <el-form
                ref="formRef"
               
                :model="formData"
                :rules="formRules"
                label-width="120px"
              >
                <el-form-item :label="isTemplateMode ? '模板名称' : '模型名称'" prop="name">
                  <el-input
                    v-model="formData.name"
                    :placeholder="isTemplateMode ? '请输入模板名称' : '请输入模型名称'"
                  />
                </el-form-item>
                <el-form-item label="父模型/模板" v-if="formType === 'createChild' || false">
                  <el-input :value="parentTemplateName" disabled placeholder="父模型或模板名称" />
                </el-form-item>
                <el-form-item label="描述" prop="description">
                  <el-input
                    v-model="formData.description"
                    type="textarea"
                    :rows="3"
                    placeholder="请输入描述"
                  />
                </el-form-item>
                <el-form-item
                  label="是否为模板"
                  prop="isTemplate"
                  v-if="false"
                >
                  <el-radio-group v-model="(formData as ModelCreateReqVO).isTemplate">
                    <el-radio :label="true">是</el-radio>
                    <el-radio :label="false">否</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-form>
            </div>

            <!-- 下：字段预览区域 -->
            <div class="field-preview-section">
              <div class="section-title">
                <span v-if="isPreviewMode && selectedNode">模型预览 - {{ selectedNode.name }}</span>
                <span v-else>字段预览</span>
                <span style="font-size: 12px; color: #909399; margin-left: 10px;">展示字段绑定效果</span>
                <el-button
                  v-if="!isPreviewMode"
                  type="primary"
                  size="small"
                  style="float: right;margin-left: 30px;"
                  @click="openFieldBindingDialog"
                >
                  字段绑定
                </el-button>
              </div>
              <div class="field-preview-content">
                <!-- 字段预览区域 -->
                <div class="field-preview-form">
                  <div v-if="boundFields.length === 0" class="field-preview-empty">
                    <el-empty description="暂无绑定的字段，点击上方按钮进行字段绑定" />
                  </div>
                  <div v-else class="preview-fields-content">
                    <el-form
                      :model="boundFieldsFormData"
                      label-width="160px"
                      class="preview-fields-form"
                    >
                      <el-form-item
                        v-for="fieldItem in boundFields"
                        :key="fieldItem?.id || fieldItem?.field?.id"
                        :label="fieldItem?.name || fieldItem?.fieldName || fieldItem?.field?.name || '未命名字段'"
                        class="preview-field-item"
                        :required="fieldItem?.required"
                      >
                        <!-- <template #label>
                          <span v-if="fieldItem?.required" class="required-mark">*</span>
                          <span class="field-name">{{ fieldItem?.name || fieldItem?.fieldName || fieldItem?.field?.name || '未命名字段' }}</span>
                        </template> -->

                        <!-- 字符串类型 -->
                        <div v-if="getBoundFieldType(fieldItem) === 'STRING'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-input
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            placeholder="请输入"
                            clearable
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 整数类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'INTEGER'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-input-number
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            :min="0"
                            placeholder="请输入"
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 浮点数类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'FLOAT'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-input-number
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            :precision="2"
                            :min="0"
                            placeholder="请输入"
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 布尔值类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'BOOLEAN'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-switch
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 日期类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'DATE'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-date-picker
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            type="date"
                            placeholder="选择日期"
                            value-format="YYYY-MM-DD"
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 日期时间类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'DATETIME'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-date-picker
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            type="datetime"
                            placeholder="选择日期时间"
                            value-format="YYYY-MM-DD HH:mm:ss"
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 文本类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'TEXT'" style="display: flex; align-items: flex-start; width: 100%; gap: 8px;">
                          <el-input
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            type="textarea"
                            :rows="3"
                            placeholder="请输入"
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 枚举类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'ENUM'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-select
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            placeholder="请选择"
                            style="flex: 1"
                            clearable
                          >
                            <el-option
                              v-for="option in getBoundEnumOptions(fieldItem)"
                              :key="option?.value"
                              :label="option?.label"
                              :value="option?.value"
                            />
                          </el-select>
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 数字类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'NUMBER'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-input-number
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            :min="0"
                            placeholder="请输入"
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>
                        <!-- REF_Multi -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'REF_Multi'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <el-input
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            placeholder="请输入"
                            clearable
                            style="flex: 1"
                          >
                            <template #suffix>
                              <el-button type="primary" link @click="handleOpenRefMultiDialog(fieldItem)">选择</el-button>
                            </template>
                        </el-input>
                        </div>

                        <!-- 默认输入框 -->
                        <div v-else style="display: flex; align-items: center; width: 100%; gap: 8px;">{{ getBoundFieldType(fieldItem) }}
                          <el-input
                            v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            placeholder="请输入"
                            clearable
                            style="flex: 1"
                          />
                          <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                        </div>

                        <!-- 字段描述 -->
                        <!-- <div v-if="fieldItem?.description || fieldItem?.field?.description" class="field-description">
                          {{ fieldItem?.description || fieldItem?.field?.description }}
                        </div> -->
                      </el-form-item>
                    </el-form>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
        <!-- 底部固定按钮 -->
        <div class="form-footer">
          <div class="form-actions">
            <el-button @click="closeDrawer">关 闭</el-button>
            <el-button v-if="!isPreviewMode" :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
            <!-- <el-button v-if="!isPreviewMode && formType === 'update'" @click="handleRestoreForm">恢 复</el-button> -->
          </div>
        </div>
      </div>

   
    </div>

    <!-- 字段创建/编辑对话框 -->
    <FieldDialog ref="fieldDialogRef" @success="handleFieldCreated" />
    
    <!-- 字段绑定弹窗 -->
    <el-dialog
      v-model="fieldBindingDialogVisible"
      title="字段绑定"
      width="1200px"
      :close-on-click-modal="false"
      @closed="handleFieldBindingDialogClosed"
    >
      <div class="field-binding-dialog-content">
        <div class="field-binding-section">
          <div class="field-binding-content">
            <!-- 左侧：字段绑定区域 -->
            <div
              class="field-binding-left"
              :class="{ 'is-drag-over': isBindingDragOver }"
              @dragover.prevent="handleBindingDragOver"
              @dragleave="handleBindingDragLeave"
              @drop="handleBindingDrop"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px;border-bottom: 1px solid #e4e7ed;margin-bottom: 15px;">
                <h4 class="section-subtitle" style="margin: 9px;">
                  已绑定字段
                  <span v-if="boundFields.length > 0" style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动调整字段顺序</span>
                </h4>
                <el-radio-group v-model="boundFieldsViewMode" size="small">
                  <el-radio-button label="preview">预览模式</el-radio-button>
                  <el-radio-button label="edit">编辑模式</el-radio-button>
                </el-radio-group>
              </div>
              
              <div v-if="boundFields.length === 0" class="field-binding-empty">
                <el-empty description="将右侧字段拖拽到此处进行绑定"  />
              </div>
              <div v-else class="bound-fields-form">
                <el-form
                  :model="boundFieldsFormData"
                  label-width="auto"
                  class="bound-fields-form-content"
                >
                  <draggable
                    v-model="boundFields"
                    :animation="200"
                    :item-key="getBoundFieldItemKey"
                    ghost-class="sortable-ghost"
                    drag-class="sortable-drag"
                    :disabled="false"
                    class="draggable-bound-fields"
                  >
                    <template #item="{ element: fieldItem }">
                      <el-form-item
                        :key="fieldItem.id || fieldItem.field?.id"
                        :label="fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段'"
                        class="bound-field-item draggable-item"

                      >
                        <template #label>
                          <span class="field-name">{{ fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段' }}</span>
                        </template>

                        <!-- 字符串类型 -->
                        <div v-if="getBoundFieldType(fieldItem) === 'STRING'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-input
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                clearable
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-input
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                                clearable
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 整数类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'INTEGER'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-input-number
                                :min="0"
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-input-number
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :min="0"
                                :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 浮点数类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'FLOAT'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-input-number
                                :precision="2"
                                :min="0"
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-input-number
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :precision="2"
                                :min="0"
                                :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 布尔值类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'BOOLEAN'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-switch
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-switch
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 日期类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'DATE'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-date-picker
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                type="date"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                value-format="YYYY-MM-DD"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-date-picker
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                type="date"
                                :placeholder="fieldItem.isInherited ? '' : '点击选择默认值'"
                                value-format="YYYY-MM-DD"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 日期时间类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'DATETIME'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-date-picker
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                type="datetime"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                value-format="YYYY-MM-DD HH:mm:ss"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-date-picker
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                type="datetime"
                                :placeholder="fieldItem.isInherited ? '' : '点击选择默认值'"
                                value-format="YYYY-MM-DD HH:mm:ss"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 文本类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'TEXT'" style="display: flex; align-items: flex-start; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: flex-start; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-input
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                type="textarea"
                                :rows="3"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-input
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                type="textarea"
                                :rows="3"
                                :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                              <el-tag v-if="fieldItem.isInherited" type="info" size="small" class="inherited-tag" style="margin-top: 8px;">继承字段</el-tag>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: flex-start; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                              style="margin-top: 8px;"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              style="margin-top: 8px;"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 枚举类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'ENUM'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-select
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                clearable
                                style="flex: 1"
                              >
                                <el-option
                                  v-for="option in getBoundEnumOptions(fieldItem)"
                                  :key="option.value"
                                  :label="option.label"
                                  :value="option.value"
                                />
                              </el-select>
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-select
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : '点击选择默认值'"
                                style="flex: 1"
                                clearable
                              >
                                <el-option
                                  v-for="option in getBoundEnumOptions(fieldItem)"
                                  :key="option.value"
                                  :label="option.label"
                                  :value="option.value"
                                />
                              </el-select>
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 数字类型 -->
                        <div v-else-if="getBoundFieldType(fieldItem) === 'NUMBER'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-input-number
                                :min="0"
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-input-number
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :min="0"
                                :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 默认输入框 -->
                        <div v-else style="display: flex; align-items: center; width: 100%; gap: 8px;">
                          <!-- 输入框部分，占据剩余空间 -->
                          <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                            <!-- 预览模式 -->
                            <template v-if="boundFieldsViewMode === 'preview'">
                              <el-input
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                                clearable
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                            <!-- 编辑模式 -->
                            <template v-else>
                              <el-input
                                v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                                clearable
                                style="flex: 1"
                              />
                              <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                            </template>
                          </div>
                          <!-- 右侧固定区域：是否必填和关闭按钮 -->
                          <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                            <!-- 是否必填复选框（仅在编辑模式下显示） -->
                            <el-checkbox
                              v-if="boundFieldsViewMode === 'edit'"
                              v-model="fieldItem.required"
                              class="required-checkbox"
                            >
                              是否必填
                            </el-checkbox>
                            <!-- 关闭按钮，始终显示 -->
                            <el-button
                              circle
                              size="small"
                              :icon="Close"
                              class="field-unbind-btn-circle"
                              @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                              title="解除绑定"
                            />
                          </div>
                        </div>

                        <!-- 字段描述（仅在编辑模式下显示） -->
                        <div v-if="boundFieldsViewMode === 'edit' && (fieldItem.description || fieldItem.field?.description)" class="field-description">
                          {{ fieldItem.description || fieldItem.field?.description }}
                        </div>
                      </el-form-item>
                    </template>
                  </draggable>
                </el-form>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：字段池 -->
        <div class="template-model-field-pool">
          <el-card shadow="never" class="panel-card" ref="fieldPoolCardRef">
            <template #header>
              <div class="card-header">
                <div class="card-title">字段池
                  
                  <span style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动字段至左侧进行绑定</span>
                </div>
                <div class="card-actions">
                  <el-button type="primary" size="small" @click="handleCreateField">
                    创建字段
                  </el-button>
                  <div
                    class="model-search-wrapper"
                    :class="{ 'is-expanded': fieldSearchExpanded }"
                  >
                    <el-input
                      v-model="fieldSearchKeyword"
                      placeholder="搜索字段"
                      clearable
                      size="small"
                      class="model-search-input"
                      @input="handleFieldSearch"
                      @keyup.enter="handleFieldSearch"
                      @blur="handleFieldSearchBlur"
                      style="max-width: 150px"
                    >
                      <template #prefix>
                        <el-icon><Search /></el-icon>
                      </template>
                    </el-input>
                    <el-button
                      class="model-search-toggle"
                      circle
                      size="small"
                      @click="toggleFieldSearch"
                    >
                      <el-icon><Search /></el-icon>
                    </el-button>
                  </div>
                </div>
              </div>
            </template>

            <div
              class="field-pool-container"
              @dragover="handleFieldPoolDragOver"
            >
              <!-- 分组列表 -->
              <div
                v-for="group in fieldGroupList"
                :key="group.id"
                class="field-item group-item"
                :class="{ 'is-drag-over': draggedOverGroupId === group.id }"
                @dragover.prevent="handleGroupDragOver(group.id, $event)"
                @dragleave="handleGroupDragLeave(group.id, $event)"
                @drop="handleGroupDrop(group.id, $event)"
              >
                <div
                  class="field-info"
                  @dragover.prevent="handleGroupDragOver(group.id, $event)"
                  @dragleave="handleGroupDragLeave(group.id, $event)"
                  @drop="handleGroupDrop(group.id, $event)"
                >
                  <div class="field-header">
                    <!-- <el-icon class="folder-icon"><Folder /></el-icon> -->
                    📁
                    <div class="field-name">{{ group.name }}</div>
                    <span v-if="fieldGroupFieldsMap[group.id]?.length" class="field-count">
                      ({{ fieldGroupFieldsMap[group.id].length }})
                    </span>
                  </div>
                </div>
                <!-- 分组下的字段列表 -->
                <div
                  v-if="fieldGroupFieldsMap[group.id]?.length"
                  class="group-fields"
                  @dragover.prevent="handleGroupDragOver(group.id, $event)"
                  @dragleave="handleGroupDragLeave(group.id, $event)"
                  @drop="handleGroupDrop(group.id, $event)"
                >
                  <div
                    v-for="field in fieldGroupFieldsMap[group.id]"
                    :key="field.id"
                    class="field-item group-field-item"
                    :draggable="true"
                    @dragstart.stop="handleFieldDragStart(field, $event)"
                    @dragend="handleFieldDragEnd"
                    @click="handleEditFieldFromPool(field)"
                    @dragover="handleGroupFieldDragOver(group.id, $event)"
                    @drop="handleGroupFieldDrop(group.id, $event)"
                  >
                    <el-button
                      type="danger"
                      link
                      size="small"
                      :icon="Delete"
                      class="field-delete-btn"
                      title="从分组中移除"
                      @click.stop="handleRemoveFieldFromGroup(field.id, group.id)"
                    >
                      移除
                    </el-button>
                    <div class="field-info">
                      <div class="field-header">
                        <div class="field-name">
                          {{ field.name || field.fieldName }}
                        </div>
                        <div class="field-preview">
                          <!-- 字符串类型 -->
                          <el-input
                            v-if="field.type === 'STRING'"
                            v-model="field.previewValue"
                            placeholder="请输入"
                            size="small"
                            @click.stop
                          />
                          <!-- 整数类型 -->
                          <el-input-number
                            v-else-if="field.type === 'INTEGER'"
                            v-model="field.previewValue"
                            :min="0"
                            placeholder="请输入"
                            size="small"
                            style="width: 100%"
                            @click.stop
                          />
                          <!-- 浮点数类型 -->
                          <el-input-number
                            v-else-if="field.type === 'FLOAT'"
                            v-model="field.previewValue"
                            :precision="2"
                            :min="0"
                            placeholder="请输入"
                            size="small"
                            style="width: 100%"
                            @click.stop
                          />
                          <!-- 布尔值类型 -->
                          <el-switch
                            v-else-if="field.type === 'BOOLEAN'"
                            v-model="field.previewValue"
                            @click.stop
                          />
                          <!-- 日期类型 -->
                          <el-date-picker
                            v-else-if="field.type === 'DATE'"
                            v-model="field.previewValue"
                            type="date"
                            placeholder="选择日期"
                            size="small"
                            style="width: 100%"
                            @click.stop
                          />
                          <!-- 日期时间类型 -->
                          <el-date-picker
                            v-else-if="field.type === 'DATETIME'"
                            v-model="field.previewValue"
                            type="datetime"
                            placeholder="选择日期时间"
                            size="small"
                            style="width: 100%"
                            @click.stop
                          />
                          <!-- 文本类型 -->
                          <el-input
                            v-else-if="field.type === 'TEXT'"
                            v-model="field.previewValue"
                            type="textarea"
                            :rows="2"
                            placeholder="请输入"
                            size="small"
                            @click.stop
                          />
                          <!-- 枚举类型 -->
                          <el-select
                            v-else-if="field.type === 'ENUM'"
                            v-model="field.previewValue"
                            placeholder="请选择"
                            size="small"
                            style="width: 100%"
                            @click.stop
                          >
                            <el-option
                              v-for="option in getEnumOptions(field)"
                              :key="option.value"
                              :label="option.label"
                              :value="option.value"
                            />
                          </el-select>
                          <!-- 数字类型 -->
                          <el-input-number
                            v-else-if="field.type === 'NUMBER'"
                            v-model="field.previewValue"
                            :min="0"
                            placeholder="请输入"
                            size="small"
                            style="width: 100%"
                            @click.stop
                          />
                          <!-- 默认输入框 -->
                          <el-input
                            v-else
                            v-model="field.previewValue"
                            placeholder="请输入"
                            size="small"
                            @click.stop
                          />
                        </div>
                        {{ field.unit || '' }}
                      </div>
                      <div class="field-desc" v-if="field.description">
                        {{ field.description }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 添加分组块 -->
              <div class="field-item add-group-item" @click="handleAddFieldGroup">
                <div class="field-info">
                  <div class="field-header">
                    <el-icon class="folder-icon"><Plus /></el-icon>
                    <div class="field-name">添加分组
                      <span style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动字段进行分组</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 分割线 -->
              <el-divider >未分组

              </el-divider>

              <div
                v-for="field in filteredFields"
                :key="field.id"
                class="field-item"
                :draggable="true"
                @dragstart="handleFieldDragStart(field, $event)"
                @dragend="handleFieldDragEnd"
                @click="handleEditFieldFromPool(field)"
                @dragover="handleFieldPoolDragOver"
              >
                <el-button
                  type="danger"
                  link
                  size="small"
                  :icon="Delete"
                  class="field-delete-btn"
                  title="删除字段"
                  @click.stop="handleDeleteFieldFromPool(field)"
                >
                  删除
                </el-button>
                <div class="field-info">
                  <div class="field-header">
                    <div class="field-name">
                      {{ field.name || field.fieldName }}
                    </div>
                    <div class="field-preview">
                      <!-- 字符串类型 -->
                      <el-input
                        v-if="field.type === 'STRING'"
                        v-model="field.previewValue"
                        placeholder="请输入"
                        size="small"
                        @click.stop
                      />
                      <!-- 整数类型 -->
                      <el-input-number
                        v-else-if="field.type === 'INTEGER'"
                        v-model="field.previewValue"
                        :min="0"
                        placeholder="请输入"
                        size="small"
                        style="width: 100%"
                        @click.stop
                      />
                      <!-- 浮点数类型 -->
                      <el-input-number
                        v-else-if="field.type === 'FLOAT'"
                        v-model="field.previewValue"
                        :precision="2"
                        :min="0"
                        placeholder="请输入"
                        size="small"
                        style="width: 100%"
                        @click.stop
                      />
                      <!-- 布尔值类型 -->
                      <el-switch
                        v-else-if="field.type === 'BOOLEAN'"
                        v-model="field.previewValue"
                        @click.stop
                      />
                      <!-- 日期类型 -->
                      <el-date-picker
                        v-else-if="field.type === 'DATE'"
                        v-model="field.previewValue"
                        type="date"
                        placeholder="选择日期"
                        size="small"
                        style="width: 100%"
                        @click.stop
                      />
                      <!-- 日期时间类型 -->
                      <el-date-picker
                        v-else-if="field.type === 'DATETIME'"
                        v-model="field.previewValue"
                        type="datetime"
                        placeholder="选择日期时间"
                        size="small"
                        style="width: 100%"
                        @click.stop
                      />
                      <!-- 文本类型 -->
                      <el-input
                        v-else-if="field.type === 'TEXT'"
                        v-model="field.previewValue"
                        type="textarea"
                        :rows="2"
                        placeholder="请输入"
                        size="small"
                        @click.stop
                      />
                      <!-- 枚举类型 -->
                      <el-select
                        v-else-if="field.type === 'ENUM'"
                        v-model="field.previewValue"
                        placeholder="请选择"
                        size="small"
                        style="width: 100%"
                        @click.stop
                      >
                        <el-option
                          v-for="option in getEnumOptions(field)"
                          :key="option.value"
                          :label="option.label"
                          :value="option.value"
                        />
                      </el-select>
                      <!-- 数字类型 -->
                      <el-input-number
                        v-else-if="field.type === 'NUMBER'"
                        v-model="field.previewValue"
                        :min="0"
                        placeholder="请输入"
                        size="small"
                        style="width: 100%"
                        @click.stop
                      />
                      <!-- 默认输入框 -->
                      <el-input
                        v-else
                        v-model="field.previewValue"
                        placeholder="请输入"
                        size="small"
                        @click.stop
                      />
                    </div>
                    {{ field.unit || '' }}
                  </div>
                  <div class="field-desc" v-if="field.description">
                    {{ field.description }}
                  </div>
                </div>
              </div>

              <el-empty v-if="filteredFields.length === 0" description="暂无字段数据" />
            </div>
          </el-card>
        </div>
      </div>

      <!-- 底部按钮区域 -->
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="handleFieldBindingDialogClose">关闭</el-button>
          <el-button type="primary" @click="handleFieldBindingConfirm">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 添加分组弹窗 -->
    <el-dialog
      v-model="fieldGroupDialogVisible"
      title="添加分组"
      width="500px"
      @closed="handleFieldGroupDialogClosed"
    >
      <el-form
        ref="fieldGroupFormRef"
        :model="fieldGroupFormData"
        :rules="fieldGroupFormRules"
        label-width="80px"
      >
        <el-form-item label="分组名称" prop="name">
          <el-input
            v-model="fieldGroupFormData.name"
            placeholder="请输入分组名称"
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="fieldGroupDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="fieldGroupSubmitting" @click="handleCreateFieldGroup">确定</el-button>
      </template>
    </el-dialog>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, reactive, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Search, Close, Folder } from '@element-plus/icons-vue'
import { TemplateModelApi, type ModelCreateReqVO, type ModelUpdateReqVO, type ChildModelCreateReqVO, type TemplateCreateReqVO, type TemplateFieldAssignmentReqVO } from '@/api/template'
import * as FieldApi from '@/api/fields'
import { assignFieldsToModel, getModelFields } from '@/api/businessModels'
import FieldDialog from './FieldDialog.vue'
import draggable from 'vuedraggable'
import { useMessage } from '@/hooks/web/useMessage'

defineOptions({ name: 'ModelManageDrawer' })

const props = defineProps<{
  currentBusinessType?: string | number
}>()
console.log(props.currentBusinessType)
const emit = defineEmits<{
  close: []
}>()

const message = useMessage()

const dialogVisible = ref(false)
const templateTree = ref<any[]>([])
const modelTree = ref<any[]>([])
const selectedNode = ref<any>(null)
const selectedTemplate = ref<any>(null)
const isTemplateMode = ref(false) // 当前是否为模板模式
const isPreviewMode = ref(true) // 预览模式：true为预览模式，false为编辑模式
const formType = ref<'create' | 'update' | 'createTemplate' | 'updateTemplate' | 'createChild'>('create')
const formLoading = ref(false)
const parentTemplateName = ref('')
const formRef = ref()
const templateTreeRef = ref()
const modelTreeRef = ref()
const modelTreeContainerRef = ref<HTMLElement>()
const modelTreeSectionBottomRef = ref<HTMLElement>()
const modelFormSectionRef = ref<HTMLElement>()

// 表单数据
const formData = ref<ModelCreateReqVO | ModelUpdateReqVO | ChildModelCreateReqVO>({
  name: '',
  businessTypeCode: '',
  description: '',
  status: 1,
  isTemplate: false,
  categoryId: undefined,
  nameFieldCode: ''
})

const formRules = reactive({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  businessTypeCode: [{ required: true, message: '业务类型不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

// 字段池 & 字段绑定相关状态
const fieldList = ref<any[]>([])
const fieldSearchKeyword = ref('')
const fieldSearchExpanded = ref(false)
const fieldDialogRef = ref()
const fieldPoolCardRef = ref() // 字段池卡片引用，用于获取滚动容器

// 字段分组相关状态
const fieldGroupList = ref<any[]>([])
const fieldGroupDialogVisible = ref(false)
const fieldGroupFormRef = ref()
const fieldGroupFormData = ref({
  name: ''
})
const fieldGroupFormRules = reactive({
  name: [{ required: true, message: '分组名称不能为空', trigger: 'blur' }]
})

// 字段绑定弹窗相关状态
const fieldBindingDialogVisible = ref(false)
const fieldGroupSubmitting = ref(false)
const draggedOverGroupId = ref<number | null>(null) // 当前被拖拽悬停的分组ID
const fieldGroupFieldsMap = ref<Record<number, any[]>>({}) // 每个分组下的字段列表

// 模型搜索相关状态
const modelSearchKeyword = ref('')
const modelSearchExpanded = ref(false)
const draggedField = ref<any | null>(null)
const isDraggingField = ref(false)
// 自动滚动相关
let autoScrollInterval: NodeJS.Timeout | null = null
const autoScrollSpeed = 10 // 滚动速度（像素/次）
const autoScrollThreshold = 50 // 触发自动滚动的距离阈值（像素）
const draggedTemplate = ref<any | null>(null)
const isDraggingTemplate = ref(false)
const draggedModel = ref<any | null>(null)
const isDraggingModel = ref(false)
const boundFields = ref<any[]>([])
const isBindingDragOver = ref(false)
const boundFieldsFormData = ref<Record<string, any>>({})
const boundFieldsViewMode = ref<'edit' | 'preview'>('edit') // 已绑定字段的查看模式：编辑模式或预览模式

// 编辑前的原始数据（用于恢复功能）
const originalFormData = ref<ModelCreateReqVO | ModelUpdateReqVO | ChildModelCreateReqVO | null>(null)
const originalBoundFields = ref<any[]>([])
const originalBoundFieldsFormData = ref<Record<string, any>>({})

// 树节点悬浮预览
const hoverPreview = reactive({
  nodeId: null as number | null,
  modelName: '' as string,
  visible: false,
  loading: false,
  fields: [] as any[]
})
const previewFieldsCache = reactive<Record<number, any[]>>({})
let hideTimer: NodeJS.Timeout | null = null

// 用于触发位置重新计算的响应式变量
const windowResizeTrigger = ref(0)

// 当前悬停的模型ID，用于控制编辑和删除按钮的显示
const hoveredModelId = ref<number | null>(null)

// 表单标题
const formSectionTitle = computed(() => {
  const isEdit = formType.value === 'update' || formType.value === 'updateTemplate'
  const isCreate = formType.value === 'create' || formType.value === 'createTemplate'
  const isTemplate = isTemplateMode.value || formType.value === 'createTemplate' || formType.value === 'updateTemplate'
  
  if (isEdit) {
    return isTemplate ? '编辑模板信息' : '编辑模型信息'
  } else if (isCreate) {
    return isTemplate ? '新增模板信息' : '新增模型信息'
  }
  return '基础信息'
})
const closeDrawer = () => {
  dialogVisible.value = false
  // 重置为预览模式
  isPreviewMode.value = true
  emit('close')
}

// 字段搜索结果
const filteredFields = computed(() => {
  let fields = fieldList.value || []

  // 获取所有已分组的字段ID
  const groupedFieldIds = new Set<number>()
  Object.values(fieldGroupFieldsMap.value).forEach((groupFields: any[]) => {
    groupFields.forEach((field: any) => {
      if (field.id) {
        groupedFieldIds.add(field.id)
      }
    })
  })

  // 过滤掉已分组的字段
  fields = fields.filter((field: any) => !groupedFieldIds.has(field.id))

  if (fieldSearchKeyword.value) {
    const keyword = fieldSearchKeyword.value.toLowerCase()
    fields = fields.filter((field: any) =>
      field.name?.toLowerCase().includes(keyword) ||
      field.fieldName?.toLowerCase().includes(keyword) ||
      field.description?.toLowerCase().includes(keyword)
    )
  }

  return fields.map((field: any) => {
    if (field.previewValue === undefined) {
      return initFieldPreviewValue(field)
    }
    return field
  })
})

// 模型搜索结果
const filteredModelTree = computed(() => {
  let models = modelTree.value || []

  if (modelSearchKeyword.value) {
    const keyword = modelSearchKeyword.value.toLowerCase()
    // 递归过滤树节点
    const filterTree = (nodes: any[]): any[] => {
      return nodes.map((node: any) => {
        const matches = node.name?.toLowerCase().includes(keyword) ||
          node.description?.toLowerCase().includes(keyword)
        
        let filteredChildren: any[] = []
        if (node.children && node.children.length > 0) {
          filteredChildren = filterTree(node.children)
        }
        
        // 如果节点匹配或子节点有匹配，则保留该节点
        if (matches || filteredChildren.length > 0) {
          return {
            ...node,
            children: filteredChildren.length > 0 ? filteredChildren : (node.children || [])
          }
        }
        
        return null
      }).filter((node: any) => node !== null)
    }
    models = filterTree(models)
  }

  return models
})

// 获取枚举选项
const getEnumOptions = (field: any) => {
  if (field.type !== 'ENUM') return []

  if (field.options && Array.isArray(field.options)) {
    return field.options
  }

  if (typeof field.options === 'string') {
    try {
      return JSON.parse(field.options)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }

  return []
}

// 获取已绑定字段的类型
const getBoundFieldType = (fieldItem: any) => {
  if (!fieldItem) return 'STRING'
  return fieldItem.type || fieldItem.field?.type || 'STRING'
}

// 获取已绑定字段的属性名
const getBoundFieldProp = (fieldItem: any) => {
  if (!fieldItem) return `field_${Math.random()}`
  const fieldId = fieldItem.id || fieldItem.field?.id
  return `field_${fieldId}`
}

// 获取已绑定字段的唯一标识
const getBoundFieldItemKey = (fieldItem: any) => {
  if (!fieldItem) return `field_${Math.random()}`
  return fieldItem.id || fieldItem.field?.id || `field_${Math.random()}`
}

// 获取已绑定字段的枚举选项
const getBoundEnumOptions = (fieldItem: any) => {
  if (!fieldItem) return []
  const field = fieldItem.field || fieldItem
  return getEnumOptions(field)
}

// 获取已绑定字段的单位
const getBoundFieldUnit = (fieldItem: any) => {
  if (!fieldItem) return ''
  const field = fieldItem.field || fieldItem
  const unit = field?.unit
  if (!unit) return ''

  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }

  return unit
}

// 预览时的默认值
const getPreviewFieldValue = (fieldItem: any) => {
  const prop = getBoundFieldProp(fieldItem)
  const currentValue = boundFieldsFormData.value[prop]
  const fieldType = getBoundFieldType(fieldItem)

  // 对于布尔类型，需要特殊处理 false 值
  if (fieldType === 'BOOLEAN') {
    if (currentValue !== undefined && currentValue !== null) {
      return currentValue
    }
    if (fieldItem.defaultValue !== undefined && fieldItem.defaultValue !== null) {
      return fieldItem.defaultValue
    }
    return null
  }

  // 如果有当前值，返回当前值
  if (currentValue !== undefined && currentValue !== null && currentValue !== '') {
    return currentValue
  }

  // 如果有默认值，返回默认值
  if (fieldItem.defaultValue !== undefined && fieldItem.defaultValue !== null) {
    return fieldItem.defaultValue
  }

  // 否则返回空
  return null
}

// 获取预览模式的占位符文本
const getPreviewPlaceholder = (fieldItem: any) => {
  const fieldType = getBoundFieldType(fieldItem)
  if (['ENUM', 'DATE', 'DATETIME'].includes(fieldType)) {
    return '请选择'
  }
  return '请输入'
}

// 构建悬浮预览字段
const normalizePreviewField = (item: any, index: number) => {
  const field = item.field || item
  const fieldConfig: any = {
    ...field,
    field,
    id: field.id,
    name: field.name || field.fieldName,
    fieldName: field.fieldName || field.name,
    type: field.type,
    required: item.required || false,
    defaultValue: item.defaultValue ?? null,
    isInherited: item.isInherited || false,
    sort: index + 1
  }

  fieldConfig.previewValue = getPreviewFieldValue(fieldConfig)
  return fieldConfig
}

// 初始化字段预览值
const initFieldPreviewValue = (field: any) => {
  if (field.previewValue !== undefined) return field

  const fieldType = field.type
  let defaultValue: any = null

  switch (fieldType) {
    case 'BOOLEAN':
      defaultValue = false
      break
    case 'INTEGER':
    case 'FLOAT':
    case 'NUMBER':
      defaultValue = null
      break
    case 'STRING':
    case 'TEXT':
      defaultValue = ''
      break
    case 'DATE':
    case 'DATETIME':
      defaultValue = null
      break
    case 'ENUM': {
      const enumOptions = getEnumOptions(field)
      defaultValue = enumOptions.length > 0 ? enumOptions[0].value : ''
      break
    }
    default:
      defaultValue = ''
  }

  return {
    ...field,
    previewValue: defaultValue
  }
}

// 加载字段列表
const loadFieldList = async () => {
  try {
    const params = {
      pageNo: 1,
      pageSize: 200,
      status: 1
    }
    const res: any = await FieldApi.getFieldList(params)
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []
    fieldList.value = list.map((item: any) => initFieldPreviewValue(item))
  } catch (error) {
    console.error('获取字段列表失败', error)
    fieldList.value = []
  }
}

// 加载字段分组列表
const loadFieldGroupList = async () => {
  try {
    const res: any = await FieldApi.getFieldGroupList({})
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []
    fieldGroupList.value = list
    // 加载每个分组的字段
    for (const group of list) {
      await loadFieldsByGroup(group.id)
    }
  } catch (error) {
    console.error('获取字段分组列表失败', error)
    fieldGroupList.value = []
  }
}

// 加载分组下的字段
const loadFieldsByGroup = async (groupId: number) => {
  try {
    const fieldIdsRes: any = await FieldApi.getFieldIdsByGroup(groupId)
    const fieldIds = Array.isArray(fieldIdsRes) ? fieldIdsRes : (fieldIdsRes?.data || fieldIdsRes?.list || [])
    
    if (fieldIds.length === 0) {
      fieldGroupFieldsMap.value[groupId] = []
      return
    }
    
    // 根据字段ID从fieldList中获取字段详情
    let fields = fieldList.value.filter((field: any) => fieldIds.includes(field.id))
    
    // 如果fieldList中没有某些字段，需要单独获取
    const missingFieldIds = fieldIds.filter((id: number) => !fields.find((f: any) => f.id === id))
    if (missingFieldIds.length > 0) {
      for (const fieldId of missingFieldIds) {
        try {
          const fieldDetail = await FieldApi.getField(fieldId)
          const field = Array.isArray(fieldDetail) ? fieldDetail[0] : (fieldDetail?.data || fieldDetail)
          if (field) {
            fields.push(initFieldPreviewValue(field))
          }
        } catch (error) {
          console.error(`获取字段 ${fieldId} 详情失败`, error)
        }
      }
    }
    
    // 为字段初始化预览值
    fieldGroupFieldsMap.value[groupId] = fields.map((field: any) => initFieldPreviewValue(field))
  } catch (error) {
    console.error(`获取分组 ${groupId} 的字段失败`, error)
    fieldGroupFieldsMap.value[groupId] = []
  }
}

// 打开添加分组弹窗
const handleAddFieldGroup = () => {
  fieldGroupDialogVisible.value = true
}

// 创建字段分组
const handleCreateFieldGroup = async () => {
  const valid = await fieldGroupFormRef.value?.validate()
  if (!valid) return

  fieldGroupSubmitting.value = true
  try {
    const res: any = await FieldApi.createFieldGroup({
      name: fieldGroupFormData.value.name
    })
    const groupId = res?.data || res
    ElMessage.success('创建分组成功')
    fieldGroupDialogVisible.value = false
    await loadFieldGroupList()
    // 初始化新分组的字段列表
    if (groupId) {
      fieldGroupFieldsMap.value[groupId] = []
    }
  } catch (error: any) {
    console.error('创建分组失败', error)
    ElMessage.error(error?.message || '创建分组失败')
  } finally {
    fieldGroupSubmitting.value = false
  }
}

// 分组弹窗关闭时的处理
const handleFieldGroupDialogClosed = () => {
  fieldGroupFormRef.value?.resetFields()
  fieldGroupFormData.value.name = ''
}

// 分组拖拽悬停
const handleGroupDragOver = (groupId: number, event: DragEvent) => {
  // 检查是否正在拖拽字段（而不是模板或模型）
  // 允许拖拽字段到分组，即使draggedField可能还没设置（从dataTransfer获取）
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (!draggedField.value && !isDraggingField.value && !isDraggingFieldFromData) {
    return
  }
  
  // 如果拖拽的是分组内的字段，不处理（避免冲突）
  if (draggedField.value) {
    const existingFields = fieldGroupFieldsMap.value[groupId] || []
    if (existingFields.find((f: any) => f.id === draggedField.value?.id)) {
      return
    }
  }
  
  // 更新鼠标位置用于自动滚动
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  
  event.preventDefault()
  event.stopPropagation()
  draggedOverGroupId.value = groupId
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

// 分组拖拽离开
const handleGroupDragLeave = (groupId: number, event: DragEvent) => {
  // 检查是否真的离开了分组元素（而不是进入子元素）
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const currentTarget = event.currentTarget as HTMLElement | null
  if (relatedTarget && currentTarget?.contains(relatedTarget)) {
    return
  }
  if (draggedOverGroupId.value === groupId) {
    draggedOverGroupId.value = null
  }
}

// 分组拖拽放置
const handleGroupDrop = async (groupId: number, event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  draggedOverGroupId.value = null
  
  // 尝试从draggedField获取字段，如果没有则从dataTransfer获取
  let field = draggedField.value
  if (!field && event.dataTransfer) {
    try {
      const fieldData = event.dataTransfer.getData('application/field')
      if (fieldData) {
        field = JSON.parse(fieldData)
      }
    } catch (e) {
      console.error('解析拖拽数据失败', e)
    }
  }
  
  // 检查是否正在拖拽字段
  if (!field) {
    console.warn('没有检测到拖拽的字段')
    return
  }
  
  const fieldId = field.id
  
  // 检查字段是否已经在该分组中
  const existingFields = fieldGroupFieldsMap.value[groupId] || []
  if (existingFields.find((f: any) => f.id === fieldId)) {
    ElMessage.warning('该字段已在此分组中')
    draggedField.value = null
    isDraggingField.value = false
    return
  }
  
  try {
    // 调用API关联字段到分组
    await FieldApi.associateFieldToGroup(fieldId, groupId)
    ElMessage.success(`已将字段"${field.name || field.fieldName}"添加到分组`)
    
    // 重新加载该分组的字段
    await loadFieldsByGroup(groupId)
    
    // 重新加载字段列表（因为字段可能从"未分组"中移除）
    await loadFieldList()
  } catch (error: any) {
    console.error('添加字段到分组失败', error)
    ElMessage.error(error?.message || '添加字段到分组失败')
  } finally {
    draggedField.value = null
    isDraggingField.value = false
  }
}

// 字段池容器的拖拽悬停处理（用于更新鼠标位置以支持自动滚动）
const handleFieldPoolDragOver = (event: DragEvent) => {
  // 检查是否正在拖拽字段
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (isDraggingFieldFromData || isDraggingField.value) {
    // 更新鼠标位置用于自动滚动
    if (event.clientY !== undefined) {
      lastDragMouseY.value = event.clientY
    }
  }
}

// 分组内字段项的拖拽悬停处理（用于区分是外部拖拽还是内部字段拖拽）
const handleGroupFieldDragOver = (groupId: number, event: DragEvent) => {
  // 更新鼠标位置用于自动滚动
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  // 如果是外部字段拖拽到分组，让事件冒泡到分组项
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (isDraggingFieldFromData && (draggedField.value || isDraggingField.value)) {
    // 检查拖拽的字段是否已经在当前分组中
    if (draggedField.value) {
      const existingFields = fieldGroupFieldsMap.value[groupId] || []
      const isFieldInGroup = existingFields.find((f: any) => f.id === draggedField.value?.id)
      // 如果是外部字段拖拽，不阻止事件冒泡
      if (!isFieldInGroup) {
        return // 让事件冒泡到父元素（分组项）
      }
    } else {
      return // 让事件冒泡到父元素（分组项）
    }
  }
  // 如果是分组内字段自己的拖拽，阻止事件
  event.stopPropagation()
}

// 分组内字段项的拖拽放置处理
const handleGroupFieldDrop = (groupId: number, event: DragEvent) => {
  // 如果是外部字段拖拽到分组，让事件冒泡到分组项
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (isDraggingFieldFromData && (draggedField.value || isDraggingField.value)) {
    // 检查拖拽的字段是否已经在当前分组中
    if (draggedField.value) {
      const existingFields = fieldGroupFieldsMap.value[groupId] || []
      const isFieldInGroup = existingFields.find((f: any) => f.id === draggedField.value?.id)
      // 如果是外部字段拖拽，不阻止事件冒泡
      if (!isFieldInGroup) {
        return // 让事件冒泡到父元素（分组项）
      }
    } else {
      return // 让事件冒泡到父元素（分组项）
    }
  }
  // 如果是分组内字段自己的拖拽，阻止事件
  event.stopPropagation()
}

// 从分组中移除字段
const handleRemoveFieldFromGroup = async (fieldId: number, groupId: number) => {
  try {
    await ElMessageBox.confirm(
      '确定要从分组中移除该字段吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await FieldApi.disassociateFieldFromGroup(fieldId, groupId)
    ElMessage.success('已从分组中移除字段')
    
    // 重新加载该分组的字段
    await loadFieldsByGroup(groupId)
    
    // 重新加载字段列表
    await loadFieldList()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('从分组移除字段失败', error)
      ElMessage.error(error?.message || '从分组移除字段失败')
    }
  }
}

// 字段搜索
const handleFieldSearch = () => {
  // 已通过 computed 自动过滤
}

// 字段搜索框展开 / 收起
const toggleFieldSearch = () => {
  fieldSearchExpanded.value = !fieldSearchExpanded.value
}

// 字段搜索框失焦时，如果没有关键字则自动收起
const handleFieldSearchBlur = () => {
  if (!fieldSearchKeyword.value) {
    fieldSearchExpanded.value = false
  }
}

// 模型搜索
const handleModelSearch = () => {
  // 已通过 computed 自动过滤
}

// 模型搜索框展开 / 收起
const toggleModelSearch = () => {
  modelSearchExpanded.value = !modelSearchExpanded.value
  if (!modelSearchExpanded.value) {
    modelSearchKeyword.value = ''
  }
}

// 模型搜索框失焦时，如果没有关键字则自动收起
const handleModelSearchBlur = () => {
  if (!modelSearchKeyword.value) {
    modelSearchExpanded.value = false
  }
}

// 创建字段
const handleCreateField = () => {
  if (fieldDialogRef.value) {
    fieldDialogRef.value.open()
  }
}

// 字段创建/编辑成功后刷新列表
const handleFieldCreated = async () => {
  await loadFieldList()
}

// 监听 boundFields 变化
watch(boundFields, () => {
  boundFields.value.forEach((field, index) => {
    field.sort = index + 1
    const prop = getBoundFieldProp(field)
    if (!(prop in boundFieldsFormData.value)) {
      const fieldType = getBoundFieldType(field)
      switch (fieldType) {
        case 'BOOLEAN':
          boundFieldsFormData.value[prop] = false
          break
        case 'INTEGER':
        case 'FLOAT':
        case 'NUMBER':
          boundFieldsFormData.value[prop] = null
          break
        case 'STRING':
        case 'TEXT':
          boundFieldsFormData.value[prop] = ''
          break
        case 'DATE':
        case 'DATETIME':
          boundFieldsFormData.value[prop] = null
          break
        case 'ENUM':
          const enumOptions = getBoundEnumOptions(field)
          boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
          break
        default:
          boundFieldsFormData.value[prop] = ''
      }
    }
    field.defaultValue = boundFieldsFormData.value[prop]
  })
}, { deep: true })

// 监听表单数据变化
watch(boundFieldsFormData, () => {
  boundFields.value.forEach((field) => {
    const prop = getBoundFieldProp(field)
    if (prop in boundFieldsFormData.value) {
      field.defaultValue = boundFieldsFormData.value[prop]
    }
  })
}, { deep: true })

// 字段绑定区域拖拽
const handleBindingDragOver = (event: DragEvent) => {
  if (!draggedField.value && !draggedTemplate.value && !draggedModel.value) return
  event.preventDefault()
  isBindingDragOver.value = true
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

const handleBindingDragLeave = () => {
  isBindingDragOver.value = false
}

const handleBindingDrop = async (event: DragEvent) => {
  event.preventDefault()
  isBindingDragOver.value = false
  
  // 处理模板拖拽
  if (draggedTemplate.value) {
    const template = draggedTemplate.value
    try {
      // 获取模板绑定的字段
      const fieldsRes = await TemplateModelApi.getTemplateFields(template.id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (!fieldsList || fieldsList.length === 0) {
        ElMessage.warning(`模板"${template.name}"没有绑定的字段`)
        draggedTemplate.value = null
        return
      }
      
      // 批量添加模板的字段到已绑定字段
      let addedCount = 0
      let skippedCount = 0
      
      for (const item of fieldsList) {
        const field = item.field || item
        const fieldId = field.id
        
        // 检查字段是否已存在
        const exists = boundFields.value.find((f: any) => (f.id || f.field?.id) === fieldId)
        if (exists) {
          skippedCount++
          continue
        }
        
        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: boundFields.value.length + 1,
          isInherited: false
        }
        
        boundFields.value.push(fieldConfig)
        addedCount++
        
        // 初始化表单数据
        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
        
        if (item.defaultValue !== undefined && item.defaultValue !== null) {
          boundFieldsFormData.value[prop] = item.defaultValue
        } else {
          switch (fieldType) {
            case 'BOOLEAN':
              boundFieldsFormData.value[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              boundFieldsFormData.value[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              boundFieldsFormData.value[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              boundFieldsFormData.value[prop] = null
              break
            case 'ENUM':
              const enumOptions = getBoundEnumOptions(fieldConfig)
              boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            default:
              boundFieldsFormData.value[prop] = ''
          }
        }
      }
      
      if (addedCount > 0) {
        ElMessage.success(`成功添加 ${addedCount} 个字段${skippedCount > 0 ? `，跳过 ${skippedCount} 个已存在的字段` : ''}`)
      } else if (skippedCount > 0) {
        ElMessage.warning(`模板的所有字段都已存在，未添加新字段`)
      }
      
      draggedTemplate.value = null
    } catch (error) {
      console.error('获取模板字段失败', error)
      ElMessage.error('获取模板字段失败，请稍后重试')
      draggedTemplate.value = null
    }
    return
  }
  
  // 处理模型拖拽
  if (draggedModel.value) {
    const model = draggedModel.value
    try {
      // 获取模型绑定的字段
      const fieldsRes = await getModelFields(model.id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (!fieldsList || fieldsList.length === 0) {
        ElMessage.warning(`模型"${model.name}"没有绑定的字段`)
        draggedModel.value = null
        return
      }
      
      // 批量添加模型的字段到已绑定字段
      let addedCount = 0
      let skippedCount = 0
      
      for (const item of fieldsList) {
        const field = item.field || item
        const fieldId = field.id
        
        // 检查字段是否已存在
        const exists = boundFields.value.find((f: any) => (f.id || f.field?.id) === fieldId)
        if (exists) {
          skippedCount++
          continue
        }
        
        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: boundFields.value.length + 1,
          isInherited: false
        }
        
        boundFields.value.push(fieldConfig)
        addedCount++
        
        // 初始化表单数据
        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
        
        if (item.defaultValue !== undefined && item.defaultValue !== null) {
          boundFieldsFormData.value[prop] = item.defaultValue
        } else {
          switch (fieldType) {
            case 'BOOLEAN':
              boundFieldsFormData.value[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              boundFieldsFormData.value[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              boundFieldsFormData.value[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              boundFieldsFormData.value[prop] = null
              break
            case 'ENUM':
              const enumOptions = getBoundEnumOptions(fieldConfig)
              boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            default:
              boundFieldsFormData.value[prop] = ''
          }
        }
      }
      
      if (addedCount > 0) {
        ElMessage.success(`成功添加 ${addedCount} 个字段${skippedCount > 0 ? `，跳过 ${skippedCount} 个已存在的字段` : ''}`)
      } else if (skippedCount > 0) {
        ElMessage.warning(`模型的所有字段都已存在，未添加新字段`)
      }
      
      draggedModel.value = null
    } catch (error) {
      console.error('获取模型字段失败', error)
      ElMessage.error('获取模型字段失败，请稍后重试')
      draggedModel.value = null
    }
    return
  }
  
  // 处理字段拖拽
  if (!draggedField.value) return

  const field = draggedField.value
  const fieldId = field.id

  const exists = boundFields.value.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (exists) {
    ElMessage.warning('该字段已绑定')
    draggedField.value = null
    return
  }

  const fieldConfig = {
    ...field,
    required: false,
    defaultValue: null,
    sort: boundFields.value.length + 1
  }

  boundFields.value.push(fieldConfig)

  const prop = getBoundFieldProp(fieldConfig)
  const fieldType = getBoundFieldType(fieldConfig)
  
  switch (fieldType) {
    case 'BOOLEAN':
      boundFieldsFormData.value[prop] = false
      break
    case 'INTEGER':
    case 'FLOAT':
    case 'NUMBER':
      boundFieldsFormData.value[prop] = null
      break
    case 'STRING':
    case 'TEXT':
      boundFieldsFormData.value[prop] = ''
      break
    case 'DATE':
    case 'DATETIME':
      boundFieldsFormData.value[prop] = null
      break
    case 'ENUM':
      const enumOptions = getBoundEnumOptions(fieldConfig)
      boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
      break
    default:
      boundFieldsFormData.value[prop] = ''
  }

  draggedField.value = null
}

const handleUnbindField = (fieldId: number | string) => {
  const fieldItem = boundFields.value.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (fieldItem) {
    const prop = getBoundFieldProp(fieldItem)
    delete boundFieldsFormData.value[prop]
  }
  boundFields.value = boundFields.value.filter((f: any) => (f.id || f.field?.id) !== fieldId)
  
  boundFields.value.forEach((field, index) => {
    field.sort = index + 1
  })
}

// 字段拖拽开始
const handleFieldDragStart = (field: any, event: DragEvent) => {
  draggedField.value = field
  isDraggingField.value = true
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'all' // 允许 copy 和 move 操作
    event.dataTransfer.setData('application/field', JSON.stringify(field))
  }
  // 记录初始鼠标位置
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  // 添加全局 dragover 监听以持续更新鼠标位置
  document.addEventListener('dragover', handleGlobalDragOver)
  // 启动自动滚动监听
  startAutoScroll()
}

// 全局 dragover 监听，用于持续更新鼠标位置
const handleGlobalDragOver = (event: DragEvent) => {
  if (isDraggingField.value && event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
}

// 字段拖拽结束
const handleFieldDragEnd = () => {
  // 停止自动滚动
  stopAutoScroll()
  // 移除全局 dragover 监听
  document.removeEventListener('dragover', handleGlobalDragOver)
  // 延迟清除，确保drop事件能够正确触发
  setTimeout(() => {
    draggedField.value = null
    isDraggingField.value = false
    lastDragMouseY.value = null
  }, 200)
}

// 启动自动滚动
const startAutoScroll = () => {
  // 清除之前的定时器
  stopAutoScroll()
  
  // 创建自动滚动定时器
  autoScrollInterval = setInterval(() => {
    if (!isDraggingField.value) {
      stopAutoScroll()
      return
    }
    
    // 获取滚动容器
    const scrollContainer = getFieldPoolScrollContainer()
    if (!scrollContainer) return
    
    const rect = scrollContainer.getBoundingClientRect()
    const scrollTop = scrollContainer.scrollTop
    const scrollHeight = scrollContainer.scrollHeight
    const clientHeight = scrollContainer.clientHeight
    
    // 获取当前鼠标位置（从全局事件获取）
    // 注意：这里我们需要在 dragover 事件中更新鼠标位置
    // 暂时使用一个全局变量来存储鼠标位置
    if (lastDragMouseY.value === null) return
    
    const mouseY = lastDragMouseY.value
    const relativeY = mouseY - rect.top
    
    // 计算是否需要滚动
    let shouldScroll = false
    let scrollDirection = 0 // 1: 向下, -1: 向上
    
    // 检查是否靠近顶部边缘
    if (relativeY < autoScrollThreshold && scrollTop > 0) {
      shouldScroll = true
      scrollDirection = -1 // 向上滚动
    }
    // 检查是否靠近底部边缘
    else if (relativeY > rect.height - autoScrollThreshold && scrollTop < scrollHeight - clientHeight) {
      shouldScroll = true
      scrollDirection = 1 // 向下滚动
    }
    
    if (shouldScroll) {
      // 计算滚动距离，距离边缘越近，滚动越快
      const distanceFromEdge = scrollDirection === -1 
        ? relativeY 
        : rect.height - relativeY
      const scrollAmount = Math.max(1, Math.floor((autoScrollThreshold - distanceFromEdge) / autoScrollThreshold * autoScrollSpeed))
      
      scrollContainer.scrollTop += scrollDirection * scrollAmount
    }
  }, 16) // 约60fps
}

// 停止自动滚动
const stopAutoScroll = () => {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval)
    autoScrollInterval = null
  }
  lastDragMouseY.value = null
}

// 获取字段池滚动容器
const getFieldPoolScrollContainer = (): HTMLElement | null => {
  if (!fieldPoolCardRef.value) return null
  // 获取 el-card__body 元素
  const cardBody = fieldPoolCardRef.value.$el?.querySelector('.el-card__body')
  return cardBody || null
}

// 存储最后拖拽时的鼠标Y坐标
const lastDragMouseY = ref<number | null>(null)

// 模板拖拽开始
const handleTemplateDragStart = (template: any, event: DragEvent) => {
  draggedTemplate.value = template
  isDraggingTemplate.value = true
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/template', JSON.stringify(template))
  }
}

// 模板拖拽结束
const handleTemplateDragEnd = () => {
  setTimeout(() => {
    draggedTemplate.value = null
    isDraggingTemplate.value = false
  }, 100)
}

// 模型拖拽开始
const handleModelDragStart = (model: any, event: DragEvent) => {
  // 隐藏悬浮预览框，避免挡住拖拽操作
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  hoverPreview.visible = false

  draggedModel.value = model
  isDraggingModel.value = true
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/model', JSON.stringify(model))
  }
}

// 模型拖拽结束
const handleModelDragEnd = () => {
  setTimeout(() => {
    draggedModel.value = null
    isDraggingModel.value = false
  }, 100)
}

// 从字段池编辑字段
const handleEditFieldFromPool = (field: any) => {
  if (isDraggingField.value || draggedField.value || isDraggingTemplate.value || draggedTemplate.value || isDraggingModel.value || draggedModel.value) {
    return
  }

  if (fieldDialogRef.value) {
    fieldDialogRef.value.openForEdit(field)
  }
}

// 从字段池删除字段
const handleDeleteFieldFromPool = async (field: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除字段"${field.name || field.fieldName}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await FieldApi.deleteField(field.id)
    ElMessage.success('删除成功')
    await loadFieldList()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除字段失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 规范化树节点数据
const normalizeTreeData = (nodes: any[]): any[] => {
  if (!Array.isArray(nodes)) {
    return []
  }
  return nodes.map(node => {
    const normalizedNode = { ...node }
    if (normalizedNode.children === null) {
      normalizedNode.children = undefined
    } else if (Array.isArray(normalizedNode.children) && normalizedNode.children.length > 0) {
      normalizedNode.children = normalizeTreeData(normalizedNode.children)
    }
    return normalizedNode
  })
}

// 加载模板列表
const loadTemplateTree = async () => {
  try {
    if (!props.currentBusinessType) {
      console.warn('业务类型未设置，无法加载模板列表')
      templateTree.value = []
      return
    }
    
    const businessCode = String(props.currentBusinessType)
    const res = await TemplateModelApi.listTemplates({ businessTypeCode: businessCode })
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    templateTree.value = list.map((item: any) => ({
      ...item,
      isTemplate: true
    }))
  } catch (error) {
    console.error('获取模板列表失败', error)
    message.error('加载模板列表失败')
    templateTree.value = []
  }
}

// 加载模型列表
const loadModelTree = async () => {
  try {
    if (!props.currentBusinessType) {
      console.warn('业务类型未设置，无法加载模型列表')
      modelTree.value = []
      return
    }
    
    const businessCode = String(props.currentBusinessType)
    const res = await TemplateModelApi.listModels({ businessTypeCode: businessCode })
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 只显示非模板的模型
    modelTree.value = list.filter((item: any) => !item.isTemplate).map((item: any) => ({
      ...item,
      isTemplate: false
    }))
  } catch (error) {
    console.error('获取模型列表失败', error)
    message.error('加载模型列表失败')
    modelTree.value = []
  }
}

// 新增模板
const handleCreateTemplate = () => {
  formLoading.value = true
  handleResetForm()
  isTemplateMode.value = true
  formType.value = 'createTemplate'
  formData.value = {
    name: '',
    businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : '',
    description: '',
    status: 1
  } as any
  // 使用 nextTick 确保 UI 更新后再关闭 loading
  setTimeout(() => {
    formLoading.value = false
  }, 100)
}

// 新增模型
const handleCreateModel = () => {
  // 切换到编辑模式
  isPreviewMode.value = false
  formLoading.value = true
  handleResetForm()
  isTemplateMode.value = false
  formType.value = 'create'
  formData.value = {
    name: '',
    businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : '',
    description: '',
    status: 1,
    isTemplate: false,
    categoryId: undefined,
    nameFieldCode: ''
  } as ModelCreateReqVO
  // 使用 nextTick 确保 UI 更新后再关闭 loading
  setTimeout(() => {
    formLoading.value = false
  }, 100)
}

// 模板节点点击
const handleTemplateNodeClick = async (data: any) => {
  // 如果正在拖拽，不触发点击事件
  if (isDraggingTemplate.value || draggedTemplate.value) {
    return
  }
  
  selectedTemplate.value = data
  selectedNode.value = null
  isTemplateMode.value = true
  formLoading.value = true
  await new Promise(resolve => setTimeout(resolve, 700))
  await loadTemplateForEdit(data.id)
}
const handleOpenRefMultiDialog = (fieldItem: any) => {
  console.log(fieldItem)
  // 用element-plus的message.warning报警告
  message.warning('请添加实体时再点击')
  
} 

// 加载模型字段预览（预览模式）
const loadModelPreview = async (id: number) => {
  formLoading.value = true
  try {
    const fieldsRes = await getModelFields(id)
    const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
    
    if (fieldsList && fieldsList.length > 0) {
      boundFields.value = fieldsList.map((item: any, index: number) => {
        const field = item.field || item
        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: index + 1,
          isInherited: item.isInherited || false
        }
        
        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
        
        if (item.defaultValue !== undefined && item.defaultValue !== null) {
          boundFieldsFormData.value[prop] = item.defaultValue
        } else {
          switch (fieldType) {
            case 'BOOLEAN':
              boundFieldsFormData.value[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              boundFieldsFormData.value[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              boundFieldsFormData.value[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              boundFieldsFormData.value[prop] = null
              break
            case 'ENUM':
              const enumOptions = getBoundEnumOptions(fieldConfig)
              boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            default:
              boundFieldsFormData.value[prop] = ''
          }
        }
        
        return fieldConfig
      })
    } else {
      boundFields.value = []
    }
  } catch (fieldError) {
    console.error('获取模型字段预览失败:', fieldError)
    boundFields.value = []
  } finally {
    formLoading.value = false
  }
}

// 模型节点点击
const handleModelNodeClick = async (data: any) => {
  // 如果正在拖拽，不触发点击事件
  if (isDraggingModel.value || draggedModel.value) {
    return
  }
  
  // 点击模型节点时切换到预览模式
  isPreviewMode.value = true
  selectedNode.value = data
  selectedTemplate.value = null
  isTemplateMode.value = false
  
  // 加载字段预览
  await loadModelPreview(data.id)
}

// 模型节点悬停（同时显示按钮和预览）
const handleModelNodeHover = async (data: any) => {
  if (!data?.id) return
  
  // 设置当前悬停的模型ID，用于显示编辑和删除按钮
  hoveredModelId.value = data.id
  
  // 同时触发预览显示
  await handleModelPreviewShow(data)
}

// 模型节点离开（同时隐藏按钮和预览）
const handleModelNodeLeave = () => {
  // 清除悬停状态，隐藏编辑和删除按钮
  hoveredModelId.value = null
  
  // 同时触发预览隐藏
  handleModelPreviewHide()
}

// 模型节点悬浮预览
const handleModelPreviewShow = async (data: any) => {
  if (!data?.id) return

  // 取消之前的隐藏定时器
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }

  hoverPreview.nodeId = data.id
  hoverPreview.modelName = data.name || ''
  hoverPreview.visible = true

  const cachedFields = previewFieldsCache[data.id]
  if (cachedFields) {
    hoverPreview.fields = cachedFields
    hoverPreview.loading = false
    return
  }

  hoverPreview.loading = true
  try {
    const fieldsRes = await getModelFields(data.id)
    const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
    hoverPreview.fields = (fieldsList || []).map((item: any, index: number) => normalizePreviewField(item, index))
    previewFieldsCache[data.id] = hoverPreview.fields
  } catch (error) {
    console.error('获取模型字段预览失败', error)
    hoverPreview.fields = []
    message.error('加载模型字段预览失败')
  } finally {
    hoverPreview.loading = false
  }
}

const handleModelPreviewHide = () => {
  // 延迟隐藏，给用户时间移动到悬浮框
  if (hideTimer) {
    clearTimeout(hideTimer)
  }
  hideTimer = setTimeout(() => {
    hoverPreview.visible = false
    hideTimer = null
  }, 200) // 200ms 延迟
}

// 鼠标进入悬浮框时保持显示
const handlePreviewMouseEnter = () => {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

// 鼠标离开悬浮框时隐藏
const handlePreviewMouseLeave = () => {
  hoverPreview.visible = false
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

// 获取固定预览框的位置样式
const getFixedPreviewStyle = computed(() => {
  // 依赖 windowResizeTrigger，确保窗口大小变化时重新计算
  void windowResizeTrigger.value
  
  if (!modelTreeSectionBottomRef.value || !modelFormSectionRef.value) {
    return {
      display: 'none'
    } as Record<string, string>
  }
  
  const treeRect = modelTreeSectionBottomRef.value.getBoundingClientRect()
  const formRect = modelFormSectionRef.value.getBoundingClientRect()
  const previewWidth = 420 // 悬浮框宽度
  
  // 计算悬浮框右边贴着 model-tree-section-bottom 左边的位置
  // right = 窗口宽度 - model-tree-section-bottom 的左边位置
  const right = window.innerWidth - treeRect.left
  
  return {
    position: 'fixed' as const,
    top: `${treeRect.top + 8}px`,
    right: `${right}px`, // 悬浮框的右边贴着 model-tree-section-bottom 的左侧
    width: `${previewWidth}px`,
    maxHeight: `${treeRect.height - 16}px`,
    zIndex: 2000
  }
})

// 获取预览模型名称
const getPreviewModelName = computed(() => {
  return hoverPreview.modelName || ''
})

// 加载模板数据用于编辑
const loadTemplateForEdit = async (id: number) => {
  formType.value = 'updateTemplate'
  formLoading.value = true
  try {
    const res = await TemplateModelApi.getTemplate(id)
    if (res) {
      const template = res
      formData.value = {
        id: template.id,
        name: template.name,
        description: template.description || '',
        status: template.status,
        businessTypeCode: template.businessTypeCode
      } as any
    }
    
    try {
      const fieldsRes = await TemplateModelApi.getTemplateFields(id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (fieldsList && fieldsList.length > 0) {
        boundFields.value = fieldsList.map((item: any, index: number) => {
          const field = item.field || item
          const fieldConfig = {
            ...field,
            id: field.id,
            required: item.required || false,
            defaultValue: item.defaultValue || null,
            sort: item.sortOrder || index + 1,
            isInherited: false
          }
          
          const prop = getBoundFieldProp(fieldConfig)
          const fieldType = getBoundFieldType(fieldConfig)
          
          if (item.defaultValue !== undefined && item.defaultValue !== null) {
            boundFieldsFormData.value[prop] = item.defaultValue
          } else {
            switch (fieldType) {
              case 'BOOLEAN':
                boundFieldsFormData.value[prop] = false
                break
              case 'INTEGER':
              case 'FLOAT':
              case 'NUMBER':
                boundFieldsFormData.value[prop] = null
                break
              case 'STRING':
              case 'TEXT':
                boundFieldsFormData.value[prop] = ''
                break
              case 'DATE':
              case 'DATETIME':
                boundFieldsFormData.value[prop] = null
                break
              case 'ENUM':
                const enumOptions = getBoundEnumOptions(fieldConfig)
                boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
                break
              default:
                boundFieldsFormData.value[prop] = ''
            }
          }
          
          return fieldConfig
        })
      }
    } catch (fieldError) {
      console.error('获取模板字段失败:', fieldError)
      boundFields.value = []
    }
  } catch (error) {
    console.error('获取模板详情失败:', error)
  } finally {
    formLoading.value = false
  }
}

// 加载模型数据用于编辑
const loadModelForEdit = async (id: number) => {
  formType.value = 'update'
  formLoading.value = true
  try {
    const res = await TemplateModelApi.getModel(id)
    if (res) {
      const model = res
      formData.value = {
        id: model.id,
        name: model.name,
        description: model.description || '',
        status: model.status,
        categoryId: model.categoryId,
        nameFieldCode: model.nameFieldCode || '',
        businessTypeCode: model.businessTypeCode,
        isTemplate: model.isTemplate || selectedNode.value?.isTemplate || false
      } as ModelUpdateReqVO & { isTemplate?: boolean }
    }
    
    try {
      const fieldsRes = await getModelFields(id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (fieldsList && fieldsList.length > 0) {
        boundFields.value = fieldsList.map((item: any, index: number) => {
          const field = item.field || item
          const fieldConfig = {
            ...field,
            id: field.id,
            required: item.required || false,
            defaultValue: item.defaultValue || null,
            sort: index + 1,
            isInherited: item.isInherited || false
          }
          
          const prop = getBoundFieldProp(fieldConfig)
          const fieldType = getBoundFieldType(fieldConfig)
          
          if (item.defaultValue !== undefined && item.defaultValue !== null) {
            boundFieldsFormData.value[prop] = item.defaultValue
          } else {
            switch (fieldType) {
              case 'BOOLEAN':
                boundFieldsFormData.value[prop] = false
                break
              case 'INTEGER':
              case 'FLOAT':
              case 'NUMBER':
                boundFieldsFormData.value[prop] = null
                break
              case 'STRING':
              case 'TEXT':
                boundFieldsFormData.value[prop] = ''
                break
              case 'DATE':
              case 'DATETIME':
                boundFieldsFormData.value[prop] = null
                break
              case 'ENUM':
                const enumOptions = getBoundEnumOptions(fieldConfig)
                boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
                break
              default:
                boundFieldsFormData.value[prop] = ''
            }
          }
          
          return fieldConfig
        })
      }
    } catch (fieldError) {
      console.error('获取模型字段失败:', fieldError)
      boundFields.value = []
    }

    // 保存原始数据用于恢复功能
    originalFormData.value = JSON.parse(JSON.stringify(formData.value))
    originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))
  } catch (error) {
    console.error('获取模型详情失败:', error)
  } finally {
    formLoading.value = false
  }
}

// 创建子模型
const handleCreateChildModel = async (data: any) => {
  if (!data.id) return
  
  formType.value = 'createChild'
  formLoading.value = true
  try {
    const res = await TemplateModelApi.getModel(data.id)
    if (res) {
      parentTemplateName.value = res.name || ''
    }
    
    try {
      const fieldsRes = await getModelFields(data.id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (fieldsList && fieldsList.length > 0) {
        boundFields.value = fieldsList.map((item: any, index: number) => {
          const field = item.field || item
          const fieldConfig = {
            ...field,
            id: field.id,
            required: item.required || false,
            defaultValue: item.defaultValue || null,
            sort: index + 1,
            isInherited: true
          }
          
          const prop = getBoundFieldProp(fieldConfig)
          if (item.defaultValue !== undefined && item.defaultValue !== null) {
            boundFieldsFormData.value[prop] = item.defaultValue
          } else {
            const fieldType = getBoundFieldType(fieldConfig)
            switch (fieldType) {
              case 'BOOLEAN':
                boundFieldsFormData.value[prop] = false
                break
              case 'INTEGER':
              case 'FLOAT':
              case 'NUMBER':
                boundFieldsFormData.value[prop] = null
                break
              case 'STRING':
              case 'TEXT':
                boundFieldsFormData.value[prop] = ''
                break
              case 'DATE':
              case 'DATETIME':
                boundFieldsFormData.value[prop] = null
                break
              case 'ENUM':
                const enumOptions = getBoundEnumOptions(fieldConfig)
                boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
                break
              default:
                boundFieldsFormData.value[prop] = ''
            }
          }
          
          return fieldConfig
        })
      }
    } catch (fieldError) {
      console.error('获取父模型字段失败:', fieldError)
      boundFields.value = []
    }
  } catch (error) {
    console.error('获取父模板信息失败:', error)
    parentTemplateName.value = ''
  } finally {
    formLoading.value = false
  }
  
  formData.value = {
    name: '',
    templateId: data.id,
    description: '',
    nameFieldCode: '',
    categoryId: undefined
  } as ChildModelCreateReqVO
}

// 编辑模板
const handleEditTemplate = async (data: any) => {
  formLoading.value = true
  await loadTemplateForEdit(data.id)
}

// 编辑模型
const handleEditModel = async (data: any) => {
  // 切换到编辑模式
  isPreviewMode.value = false
  selectedNode.value = data
  selectedTemplate.value = null
  isTemplateMode.value = false
  formLoading.value = true
  await loadModelForEdit(data.id)
}

// 删除模板
const handleDeleteTemplate = async (data: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除模板"${data.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await TemplateModelApi.deleteTemplate(data.id)
    message.success('删除成功')
    await loadTemplateTree()
    selectedTemplate.value = null
    handleResetForm()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除失败', error)
      message.error('删除失败')
    }
  }
}

// 删除模型
const handleDeleteModel = async (data: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除模型"${data.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await TemplateModelApi.deleteModel(data.id)
    message.success('删除成功')
    await loadModelTree()
    selectedNode.value = null
    handleResetForm()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除失败', error)
      message.error('删除失败')
    }
  }
}

// 重置表单
const handleResetForm = () => {
  formRef.value?.resetFields()
  boundFields.value = []
  boundFieldsFormData.value = {}
  formType.value = 'create'
  selectedNode.value = null
  selectedTemplate.value = null
  parentTemplateName.value = ''
  isTemplateMode.value = false
  formData.value = {
    name: '',
    businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : '',
    description: '',
    status: 1,
    isTemplate: false,
    categoryId: undefined,
    nameFieldCode: ''
  }

  // 清除原始数据
  originalFormData.value = null
  originalBoundFields.value = []
  originalBoundFieldsFormData.value = {}
}

// 恢复表单到编辑前的原始数据
const handleRestoreForm = () => {
  if (originalFormData.value) {
    formData.value = JSON.parse(JSON.stringify(originalFormData.value))
    boundFields.value = JSON.parse(JSON.stringify(originalBoundFields.value))
    boundFieldsFormData.value = JSON.parse(JSON.stringify(originalBoundFieldsFormData.value))
    formRef.value?.clearValidate()
  }
}

// 绑定字段到模板
const bindFieldsToTemplate = async (templateId: number) => {
  if (!boundFields.value || boundFields.value.length === 0) {
    return
  }

  try {
    const fieldAssignments: TemplateFieldAssignmentReqVO[] = boundFields.value.map((field) => {
      const fieldId = field.id || field.field?.id
      const prop = getBoundFieldProp(field)
      const defaultValue = boundFieldsFormData.value[prop] ?? field.defaultValue ?? null

      return {
        fieldId: fieldId,
        required: field.required || false,
        defaultValue: defaultValue !== null ? String(defaultValue) : undefined,
        sortOrder: field.sort || 0
      }
    })

    await TemplateModelApi.batchAssignFieldsToTemplate(templateId, fieldAssignments)
  } catch (fieldError: any) {
    console.error('绑定字段失败', fieldError)
    throw new Error('字段绑定失败：' + (fieldError?.message || '未知错误'))
  }
}

// 绑定字段到模型
const bindFieldsToModel = async (modelId: number) => {
  if (!boundFields.value || boundFields.value.length === 0) {
    return
  }

  try {
    const fieldAssignments = boundFields.value.map((field) => {
      const fieldId = field.id || field.field?.id
      const prop = getBoundFieldProp(field)
      const defaultValue = field.isInherited 
        ? (field.defaultValue ?? null)
        : (boundFieldsFormData.value[prop] ?? field.defaultValue ?? null)

      const fieldType = getBoundFieldType(field)
      const assignment: any = {
        fieldId: fieldId,
        required: field.required || false,
        defaultValue: defaultValue,
        sort: field.sort || 0,
        isInherited: field.isInherited || false
      }

      // 如果是枚举类型，将枚举选项添加到options参数中（需要序列化为JSON字符串）
      if (fieldType === 'ENUM') {
        const enumOptions = getBoundEnumOptions(field)
        if (enumOptions && enumOptions.length > 0) {
          assignment.options = JSON.stringify(enumOptions)
        }
      }

      return assignment
    })

    await assignFieldsToModel({
      modelId: modelId,
      fieldAssignments: fieldAssignments
    })
  } catch (fieldError: any) {
    console.error('绑定字段失败', fieldError)
    throw new Error('字段绑定失败：' + (fieldError?.message || '未知错误'))
  }
}

// 提交表单
const submitForm = async () => {
  const valid = await formRef.value?.validate()
  if (!valid) return

  formLoading.value = true
  try {
    let templateId: number | undefined
    let modelId: number | undefined

    // 模板相关操作
    if (formType.value === 'createTemplate') {
      const createData: TemplateCreateReqVO = {
        name: formData.value.name || '',
        businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : (formData.value as any).businessTypeCode || '',
        description: formData.value.description,
        status: (formData.value as any).status || 1
      }
      const createResult = await TemplateModelApi.createTemplate(createData)
      templateId = createResult?.data || createResult
      if (!templateId) {
        throw new Error('创建模板成功，但未获取到模板ID')
      }
      message.success('创建成功')
      
      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToTemplate(templateId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模板创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
    } else if (formType.value === 'updateTemplate') {
      const updateData = formData.value as any
      if (!updateData.id) {
        throw new Error('更新模板时缺少模板ID')
      }
      templateId = updateData.id
      await TemplateModelApi.updateTemplate(updateData)
      message.success('更新成功')

      if (boundFields.value && boundFields.value.length > 0 && templateId) {
        try {
          await bindFieldsToTemplate(templateId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模板更新成功，但字段绑定失败，请稍后手动添加字段')
        }
      }

      // 更新原始数据为提交的数据，用于下次恢复
      originalFormData.value = JSON.parse(JSON.stringify(formData.value))
      originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
      originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))
    } 
    // 模型相关操作
    else if (formType.value === 'create') {
      const createData = {
        ...formData.value,
        businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : (formData.value as ModelCreateReqVO).businessTypeCode
      } as ModelCreateReqVO
      const createResult = await TemplateModelApi.createModel(createData)
      modelId = createResult?.data || createResult
      if (!modelId) {
        throw new Error('创建模型成功，但未获取到模型ID')
      }
      message.success('创建成功')
      
      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToModel(modelId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模型创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
    } else if (formType.value === 'createChild') {
      const createResult = await TemplateModelApi.createChildModel(formData.value as ChildModelCreateReqVO)
      modelId = createResult?.data || createResult
      if (!modelId) {
        throw new Error('创建子模型成功，但未获取到模型ID')
      }
      message.success('创建子模型成功')
      
      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToModel(modelId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('子模型创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
    } else if (formType.value === 'update') {
      const updateData = formData.value as ModelUpdateReqVO
      if (!updateData.id) {
        throw new Error('更新模型时缺少模型ID')
      }
      modelId = updateData.id
      await TemplateModelApi.updateModel(updateData)
      message.success('更新成功')

      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToModel(modelId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模型更新成功，但字段绑定失败，请稍后手动添加字段')
        }
      }

      // 更新原始数据为提交的数据，用于下次恢复
      originalFormData.value = JSON.parse(JSON.stringify(formData.value))
      originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
      originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))
    }
    
    // 刷新列表
    if (formType.value === 'createTemplate' || formType.value === 'updateTemplate') {
      await loadTemplateTree()
    } else {
      await loadModelTree()
    }
    handleResetForm()
  } catch (error: any) {
    console.error('提交失败:', error)
    message.error(error?.message || '操作失败')
  } finally {
    formLoading.value = false
  }
}

// 打开抽屉
const open = async (_businessType?: string | number) => {
  dialogVisible.value = true
  // 重置为预览模式
  isPreviewMode.value = true
  handleResetForm()
  await loadTemplateTree()
  await loadModelTree()
  await loadFieldList()
  await loadFieldGroupList()
  
  // 默认加载第一个模型的预览
  if (modelTree.value && modelTree.value.length > 0) {
    const firstModel = modelTree.value[0]
    selectedNode.value = firstModel
    selectedTemplate.value = null
    isTemplateMode.value = false
    await loadModelPreview(firstModel.id)
    
    // 选中第一个模型节点
    await nextTick()
    if (modelTreeRef.value) {
      modelTreeRef.value.setCurrentKey(firstModel.id)
    }
  }
}

// 打开字段绑定弹窗
const openFieldBindingDialog = () => {
  // 保存当前状态作为原始状态，用于比较是否有改动
  originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
  originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))

  fieldBindingDialogVisible.value = true
}

// 关闭字段绑定弹窗
const handleFieldBindingDialogClosed = () => {
  fieldBindingDialogVisible.value = false
}

// 判断字段绑定是否有改动
const hasFieldBindingChanges = () => {
  // 比较绑定的字段数量是否变化
  if (boundFields.value.length !== originalBoundFields.value.length) {
    return true
  }

  // 比较绑定的字段内容是否变化
  for (let i = 0; i < boundFields.value.length; i++) {
    const currentField = boundFields.value[i]
    const originalField = originalBoundFields.value[i]

    if (!currentField || !originalField) {
      return true
    }

    // 比较字段ID和必填状态
    if (currentField.id !== originalField.id || currentField.required !== originalField.required) {
      return true
    }

    // 比较字段的默认值
    const fieldProp = getBoundFieldProp(currentField)
    const currentValue = boundFieldsFormData.value[fieldProp]
    const originalValue = originalBoundFieldsFormData.value[fieldProp]

    if (currentValue !== originalValue) {
      return true
    }
  }

  return false
}

// 处理字段绑定弹窗确定按钮
const handleFieldBindingConfirm = async () => {
  try {
    // 调用模型绑定接口，更新绑定的字段信息
    const formDataValue = formData.value as any
    if (formDataValue.id) {
      await bindFieldsToModel(formDataValue.id)
    }

    // 更新原始状态，表示改动已被保存
    originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))

    // 关闭弹窗
    fieldBindingDialogVisible.value = false

    // 提示用户保存成功
    message.success('字段绑定保存成功')
  } catch (error: any) {
    console.error('字段绑定保存失败', error)
    message.error('字段绑定保存失败：' + (error?.message || '未知错误'))
  }
}

// 处理字段绑定弹窗关闭按钮
const handleFieldBindingDialogClose = async () => {
  // 检查是否有改动
  if (hasFieldBindingChanges()) {
    try {
      await ElMessageBox.confirm(
        '字段绑定的修改还未保存，确定要关闭吗？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
      // 恢复原始状态
      boundFields.value = JSON.parse(JSON.stringify(originalBoundFields.value))
      boundFieldsFormData.value = JSON.parse(JSON.stringify(originalBoundFieldsFormData.value))

      // 关闭弹窗
      fieldBindingDialogVisible.value = false
    } catch {
      // 用户取消，不关闭弹窗
    }
  } else {
    // 没有改动，直接关闭
    fieldBindingDialogVisible.value = false
  }
}

// 窗口大小变化处理函数
const handleWindowResize = () => {
  // 触发位置重新计算
  windowResizeTrigger.value++
}

onMounted(async () => {
  await loadFieldList()
  
  // 监听窗口大小变化
  window.addEventListener('resize', handleWindowResize)
})

onBeforeUnmount(() => {
  // 清理定时器，防止内存泄漏
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  // 清理自动滚动定时器
  stopAutoScroll()
  // 移除全局 dragover 监听
  document.removeEventListener('dragover', handleGlobalDragOver)
  
  // 移除窗口大小监听
  window.removeEventListener('resize', handleWindowResize)
})

defineExpose({ open })
</script>

<style scoped lang="scss">
.model-manage-content {
  display: flex;
  height: 100%;
  gap: 16px;
}

.model-tree-section {
  width: 30%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e4e7ed;
  padding-right: 16px;
  height: 100%;
}

.template-tree-section {
  flex: 0 0 50%;
  display: flex;
  flex-direction: column;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 16px;
  margin-bottom: 16px;
  min-height: 0;
  overflow: hidden;
}

.model-tree-section-bottom {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  
  .section-title {
    font-size: 16px;
    font-weight: 500;
    color: #303133;
    margin: 0;
  }
  
  .header-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .form-actions {
    display: flex;
    gap: 8px;
  }
  
  .model-search-wrapper {
    display: flex;
    align-items: center;

    .model-search-input {
      width: 0;
      overflow: hidden;
      transition: width 0.25s ease;
      margin-right: 8px;
    }

    &.is-expanded {
      .model-search-input {
        width: 200px;
      }
    }
  }
}

.tree-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

// 树节点样式
:deep(.el-tree-node__content) {
    .tree-node-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding-right: 8px;
      cursor: move;
      
      &:hover {
        background-color: #f5f7fa;
      }
    
    .tree-node-main {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      gap: 8px;
      
      .template-icon,
      .model-icon {
        font-size: 16px;
        color: #409eff;
      }
      
      .node-label {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      
      .template-tag,
      .model-tag {
        margin-left: 8px;
        flex-shrink: 0;
      }
    }
    
    .tree-node-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s ease, visibility 0.2s ease;
      flex-shrink: 0;
      margin-left: 8px;
      
      &.is-visible {
        opacity: 1;
        visibility: visible;
      }
      
      .el-button {
        padding: 4px;
      }
    }
  }
}

.model-form-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  position: relative;
}

.form-container {
  flex: 1;
  overflow-y: auto;
  position: relative;
  padding-bottom: 60px;
}

.form-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border-top: 1px solid #e4e7ed;
  z-index: 10;
  
  .form-actions {
    display: flex;
    gap: 12px;
  }
}

.template-model-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

.field-preview-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.template-model-form {
  flex: 0 0 auto;
  min-width: 0;
  overflow: auto;
  padding-right: 8px;
}

.field-binding-dialog-content {
  display: flex;
  flex-direction: row;
  gap: 16px;
  height: 600px;
  min-height: 0;
}

.field-binding-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  max-width: 50%;
}

.field-binding-content {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.field-binding-left {
  flex: 1;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  // background: #fafafa;
  display: flex;
  flex-direction: column;
  padding: 12px;
  transition: all 0.2s ease;
  overflow-y: auto;
  min-height: 0;
  height: 100%;
}

.field-binding-left.is-drag-over {
  border-color: #409eff;
  background: #ecf5ff;
}

.field-binding-empty {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 8px;
  
  :deep(.el-empty) {
    padding: 12px 0;
    flex-shrink: 1;
    min-height: 0;
    
    .el-empty__image {
      width: 50px;
      height: 50px;
      margin-bottom: 8px;
      flex-shrink: 0;
    }
    
    .el-empty__description {
      font-size: 12px;
      color: #909399;
      margin-top: 0;
      line-height: 1.4;
    }
  }
}

.bound-fields-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  
  .section-subtitle {
    font-size: 16px;
    font-weight: 500;
    color: #303133;
    margin: 0 0 16px 0;
  }
  
  .bound-fields-form-content {
    :deep(.el-form-item) {
      margin-bottom: 20px;
    }
    
    :deep(.bound-field-item .el-form-item__label) {
      display: flex;
      align-items: center;
      gap: 8px;
      // min-width: 185px !important;
      flex-wrap: nowrap;
      overflow: hidden;
      
      &::before {
        display: none !important;
      }
    }
    
    :deep(.el-form-item__label) {
      .required-mark {
        color: var(--el-color-primary) !important;
        font-size: 14px !important;
        margin-right: 4px !important;
        flex-shrink: 0 !important;
      }
    }
    
    .required-checkbox {
      margin-right: 0;
      flex-shrink: 0;
      white-space: nowrap;
      margin-right: 15px;
      
      :deep(.el-checkbox__label) {
        font-size: 12px;
        padding-left: 4px;
      }
      
      :deep(.el-checkbox__input) {
        .el-checkbox__inner {
          width: 16px;
          height: 16px;
          border-radius: 3px;
        }
      }
    }
    
    .required-mark {
      // color: var(--el-color-primary) !important;
      font-size: 14px !important;
      margin-right: 4px !important;
      flex-shrink: 0 !important;
    }
    
    .field-name {
      font-size: 14px;
      color: #303133;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
    
    .inherited-tag {
      flex-shrink: 0;
      white-space: nowrap;
    }
    
    .field-unbind-btn-circle {
      flex-shrink: 0;
      border: 1px solid #dcdfe6;
      color: #606266;
      
      &:hover {
        border-color: var(--el-color-danger);
        color: var(--el-color-danger);
        background-color: #fef0f0;
      }
      
      :deep(.el-icon) {
        font-size: 14px;
      }
    }
    
    .field-description {
      font-size: 12px;
      color: #909399;
      margin-top: 4px;
      line-height: 1.4;
    }
    
    .unit-text {
      font-size: 14px;
      color: #606266;
      margin-left: 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }
  }
  
  .draggable-bound-fields {
    .draggable-item {
      transition: all 0.3s ease;
      cursor: move;
      position: relative;
      padding: 5px;
      border-radius: 5px;
      
      &:hover {
        background-color: #f5f7fa;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }
      
      &.sortable-ghost {
        opacity: 0.5;
        background-color: #e4e7ed;
      }
      
      &.sortable-drag {
        cursor: grabbing;
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
      }
      
      &.is-inherited {
        // background-color: #f0f9ff;
        
        &:hover {
          background-color: #e6f4ff;
        }
        
        .el-checkbox.is-disabled {
          opacity: 0.6;
        }
        
        .el-input.is-disabled,
        .el-input-number.is-disabled,
        .el-date-editor.is-disabled,
        .el-textarea.is-disabled,
        .el-select.is-disabled,
        .el-switch.is-disabled {
          opacity: 0.6;
        }
      }
    }
  }
}

.template-model-field-pool {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  max-width: 50%;
}

.panel-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;

  :deep(.el-card__body) {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
}

.field-preview-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  .card-title {
    font-weight: 500;
    font-size: 16px;
    color: #303133;
  }

  .card-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .model-search-wrapper {
    display: flex;
    align-items: center;

    .model-search-input {
      width: 0;
      overflow: hidden;
      transition: width 0.25s ease;
      margin-right: 8px;
    }

    &.is-expanded {
      .model-search-input {
        width: 200px;
      }
    }
  }
}

.field-pool-container {
  flex: 1;
  overflow: visible;
  // padding: 4px;
  min-height: 0;

  .field-item {
    position: relative;
    background: #fff;
    border-radius: 6px;
    background-color: #f5f7fa;
    padding: 12px 10px;
    margin-bottom: 8px;
    cursor: pointer;
    transition: all 0.3s;

    &:hover {
      border-color: #409eff;
      box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
      transform: translateY(-2px);
    }

    .field-delete-btn {
      position: absolute;
      top: 0;
      right: 2px;
      z-index: 10;
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    &:hover .field-delete-btn {
      opacity: 1;
    }

    .field-info {
      .field-header {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .field-name {
        font-weight: 500;
        font-size: 14px;
        color: #303133;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .field-preview {
        flex: 1;
        min-width: 0;

        :deep(.el-input),
        :deep(.el-input-number),
        :deep(.el-date-editor),
        :deep(.el-textarea) {
          width: 100%;
        }
      }

      .field-desc {
        font-size: 12px;
        color: #909399;
        line-height: 1.4;
        margin-top: 4px;
      }
    }
    
    &.add-group-item {
      cursor: pointer;
      
      .folder-icon {
        font-size: 16px;
        color: #409eff;
      }
      
      .field-header {
        justify-content: flex-start;
      }
      
      &:hover {
        background-color: #ecf5ff;
      }
    }
    
    &.group-item {
      .folder-icon {
        font-size: 16px;
        color: #409eff;
      }
      
      .field-header {
        justify-content: flex-start;
      }
      
      &.is-drag-over {
        background-color: #ecf5ff;
        border-color: #409eff;
        border-width: 2px;
      }
      
      .field-count {
        font-size: 12px;
        color: #909399;
        margin-left: 8px;
      }
      
      .group-fields {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid #e4e7ed;
        min-height: 20px; // 确保有足够的区域接收拖拽
        
        .group-field-item {
          margin-bottom: 8px;
          margin-left: 24px;
          
          // 当外部字段拖拽到分组时，分组内的字段项不应该阻止事件
          // 但保持自己的拖拽功能
        }
      }
      
      // 确保分组项本身可以接收拖拽，即使有子元素
      position: relative;
      
      // 分组头部区域应该可以接收拖拽
      .field-info {
        pointer-events: auto;
      }
      
      // 确保分组项可以接收拖拽
      cursor: default;
      
      // 当有字段被拖拽时，显示可放置的样式
      &:has(+ .is-dragging) {
        background-color: #ecf5ff;
      }
    }
  }
}

.model-preview-popover {
  .preview-field-control {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }

  .field-unit {
    white-space: nowrap;
    flex-shrink: 0;
    color: #606266;
  }
}

.preview-field-control {
  display: flex;
  align-items: center;
  gap: 8px;

  :deep(.el-input),
  :deep(.el-input-number),
  :deep(.el-date-editor),
  :deep(.el-select),
  :deep(.el-switch) {
    flex: 1;
    min-width: 0;
  }

  .field-unit {
    white-space: nowrap;
    flex-shrink: 0;
  }
}

/* 弹窗底部按钮样式 */
.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 16px 24px 24px;
  border-top: 1px solid #ebeef5;
}
</style>

<style>
.model-manage-drawer {
  .el-drawer__header {
    margin-bottom: 0 !important;
  }
  
  .el-drawer__body {
    padding: 20px;
    overflow: hidden;
  }
}

/* 固定位置的模型预览悬浮框 */
.fixed-model-preview {
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  border-radius: 4px;
  background: #fff;
  max-height: calc(100vh - 32px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  
  .model-preview-popover {
    max-height: calc(100vh - 32px);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    
    .preview-header {
      flex-shrink: 0;
      padding: 12px 16px;
      
      .preview-title {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
        
        .preview-name {
          color: #409eff;
        }
      }
    }
    
    .el-divider {
      flex-shrink: 0;
      margin: 0;
    }
    
    .preview-body {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      min-height: 0;
      padding: 12px 16px;
      max-height: calc(100vh - 120px);
      
      /* 自定义滚动条样式 */
      &::-webkit-scrollbar {
        width: 6px;
      }
      
      &::-webkit-scrollbar-track {
        background: #f5f5f5;
        border-radius: 3px;
      }
      
      &::-webkit-scrollbar-thumb {
        background: #c0c4cc;
        border-radius: 3px;
        
        &:hover {
          background: #a8abb2;
        }
      }
    }
  }
}
</style>