<template>
  <div
    class="field-binding-left"
    :class="{ 'is-drag-over': isDragOver }"
    @dragover.prevent="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px;border-bottom: 1px solid #e4e7ed;margin-bottom: 15px;">
      <h4 class="section-subtitle" style="margin: 9px;">
        已绑定字段
        <span v-if="boundFields.length > 0" style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动调整字段顺序</span>
      </h4>
      <el-radio-group v-model="localViewMode" size="small">
        <el-radio-button label="preview">预览模式</el-radio-button>
        <el-radio-button label="edit">编辑模式</el-radio-button>
      </el-radio-group>
    </div>
    
    <div v-if="boundFields.length === 0" class="field-binding-empty">
      <el-empty description="将右侧字段拖拽到此处进行绑定" />
    </div>
    <div v-else class="bound-fields-form">
      <el-form
        :model="boundFieldsFormData"
        label-width="auto"
        class="bound-fields-form-content"
      >
        <draggable
          v-model="localBoundFields"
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
              @click="handleFocusField(fieldItem)"
            >
              <template #label>
                <span class="field-name">{{ fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段' }}</span>
              </template>

              <!-- 字符串类型 -->
              <div v-if="getBoundFieldType(fieldItem) === 'STRING'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                <!-- 输入框部分，占据剩余空间 -->
                <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                  <!-- 预览模式 -->
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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

              <!-- 链接类型 -->
              <div v-else-if="getBoundFieldType(fieldItem) === 'LINK'" style="display: flex; align-items: center; width: 100%; gap: 8px;">
                <!-- 输入框部分，占据剩余空间 -->
                <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                  <!-- 预览模式 -->
                  <template v-if="localViewMode === 'preview'">
                    <el-input
                      v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                      :placeholder="fieldItem.isInherited ? '' : getPreviewPlaceholder(fieldItem)"
                      clearable
                      style="flex: 1"
                    >
                      <template #append>
                        <el-button
                          @click="handleOpenLink(boundFieldsFormData[getBoundFieldProp(fieldItem)])"
                        >
                          打开
                        </el-button>
                      </template>
                    </el-input>
                    <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                  </template>
                  <!-- 编辑模式 -->
                  <template v-else>
                    <el-input
                      v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                      :placeholder="fieldItem.isInherited ? '' : '点击输入默认值'"
                      clearable
                      style="flex: 1"
                    >
                      <template #append>
                        <el-button
                          v-if="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                          @click="handleOpenLink(boundFieldsFormData[getBoundFieldProp(fieldItem)])"
                        >
                          打开
                        </el-button>
                      </template>
                    </el-input>
                    <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text">{{ getBoundFieldUnit(fieldItem) }}</span>
                  </template>
                </div>
                <!-- 右侧固定区域：是否必填和关闭按钮 -->
                <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                  <!-- 是否必填复选框（仅在编辑模式下显示） -->
                  <el-checkbox
                    v-if="localViewMode === 'edit'"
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

              <!-- 图片类型 -->
              <div v-else-if="getBoundFieldType(fieldItem) === 'IMAGE'" style="display: flex; align-items: flex-start; width: 100%; gap: 8px;">
                <!-- 输入框部分，占据剩余空间 -->
                <div style="display: flex; align-items: flex-start; flex: 1; gap: 8px;">
                  <!-- 预览模式 -->
                  <template v-if="localViewMode === 'preview'">
                    <div style="flex: 1;">
                      <UploadImg
                        v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                        :disabled="false"
                      />
                    </div>
                    <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                  </template>
                  <!-- 编辑模式 -->
                  <template v-else>
                    <div style="flex: 1;">
                      <UploadImg
                        v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                        :disabled="false"
                      />
                    </div>
                    <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                  </template>
                </div>
                <!-- 右侧固定区域：是否必填和关闭按钮 -->
                <div style="display: flex; align-items: flex-start; gap: 8px; flex-shrink: 0;">
                  <!-- 是否必填复选框（仅在编辑模式下显示） -->
                  <el-checkbox
                    v-if="localViewMode === 'edit'"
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

              <!-- 文件上传类型 -->
              <div v-else-if="getBoundFieldType(fieldItem) === 'FILE' || getBoundFieldType(fieldItem) === 'UPLOAD'" style="display: flex; align-items: flex-start; width: 100%; gap: 8px;">
                <!-- 输入框部分，占据剩余空间 -->
                <div style="display: flex; align-items: flex-start; flex: 1; gap: 8px;">
                  <!-- 预览模式 -->
                  <template v-if="localViewMode === 'preview'">
                    <div style="flex: 1;">
                      <UploadFile
                        v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                        :disabled="false"
                        :limit="5"
                      />
                    </div>
                    <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                  </template>
                  <!-- 编辑模式 -->
                  <template v-else>
                    <div style="flex: 1;">
                      <UploadFile
                        v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                        :disabled="false"
                        :limit="5"
                      />
                    </div>
                    <span v-if="getBoundFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getBoundFieldUnit(fieldItem) }}</span>
                  </template>
                </div>
                <!-- 右侧固定区域：是否必填和关闭按钮 -->
                <div style="display: flex; align-items: flex-start; gap: 8px; flex-shrink: 0;">
                  <!-- 是否必填复选框（仅在编辑模式下显示） -->
                  <el-checkbox
                    v-if="localViewMode === 'edit'"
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

              <!-- 默认输入框 -->
              <div v-else style="display: flex; align-items: center; width: 100%; gap: 8px;">
                <!-- 输入框部分，占据剩余空间 -->
                <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                  <!-- 预览模式 -->
                  <template v-if="localViewMode === 'preview'">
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
                    v-if="localViewMode === 'edit'"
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
              <div v-if="localViewMode === 'edit' && (fieldItem.description || fieldItem.field?.description)" class="field-description">
                {{ fieldItem.description || fieldItem.field?.description }}
              </div>
            </el-form-item>
          </template>
        </draggable>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Close } from '@element-plus/icons-vue'
import draggable from 'vuedraggable'
import { UploadImg } from '@/components/UploadFile'
import { UploadFile } from '@/components/UploadFile'

defineOptions({ name: 'BoundFieldsPanel' })

interface Props {
  boundFields: any[]
  boundFieldsFormData: Record<string, any>
  viewMode?: 'edit' | 'preview'
  isDragOver?: boolean
  draggedField?: any | null
  draggedTemplate?: any | null
  draggedModel?: any | null
}

const props = withDefaults(defineProps<Props>(), {
  viewMode: 'edit',
  isDragOver: false,
  draggedField: null,
  draggedTemplate: null,
  draggedModel: null
})

const emit = defineEmits<{
  'update:boundFields': [fields: any[]]
  'update:boundFieldsFormData': [data: Record<string, any>]
  'update:viewMode': [mode: 'edit' | 'preview']
  'unbind-field': [fieldId: number | string]
  'focus-field': [fieldId: number | string]
  'drag-over': [event: DragEvent]
  'drag-leave': []
  'drop': [event: DragEvent]
}>()

// 本地状态
const localBoundFields = computed({
  get: () => props.boundFields,
  set: (value) => {
    // 更新排序
    value.forEach((field: any, index: number) => {
      field.sort = index + 1
    })
    emit('update:boundFields', value)
  }
})

const localViewMode = computed({
  get: () => props.viewMode,
  set: (value) => emit('update:viewMode', value)
})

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

// 获取预览模式的占位符文本
const getPreviewPlaceholder = (fieldItem: any) => {
  const fieldType = getBoundFieldType(fieldItem)
  if (['ENUM', 'DATE', 'DATETIME'].includes(fieldType)) {
    return '请选择'
  }
  return '请输入'
}

// 解除绑定字段
const handleUnbindField = (fieldId: number | string) => {
  const fieldItem = localBoundFields.value.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (fieldItem) {
    const prop = getBoundFieldProp(fieldItem)
    const newFormData = { ...props.boundFieldsFormData }
    delete newFormData[prop]
    emit('update:boundFieldsFormData', newFormData)
  }
  emit('unbind-field', fieldId)
}

// 点击左侧已绑定字段时，通知父级滚动到字段池中的对应字段
const handleFocusField = (fieldItem: any) => {
  if (!fieldItem) return
  const fieldId = fieldItem.id || fieldItem.field?.id
  if (!fieldId) return
  emit('focus-field', fieldId)
}

// 拖拽处理
const handleDragOver = (event: DragEvent) => {
  if (!props.draggedField && !props.draggedTemplate && !props.draggedModel) return
  event.preventDefault()
  emit('drag-over', event)
}

const handleDragLeave = () => {
  emit('drag-leave')
}

const handleDrop = (event: DragEvent) => {
  event.preventDefault()
  emit('drop', event)
}

// 打开链接
const handleOpenLink = (url: string) => {
  if (url) {
    const linkUrl = String(url)
    // 如果链接没有协议，添加 https://
    const finalUrl = linkUrl.startsWith('http://') || linkUrl.startsWith('https://') 
      ? linkUrl 
      : `https://${linkUrl}`
    window.open(finalUrl, '_blank')
  }
}
</script>

<style scoped lang="scss">
.field-binding-left {
  flex: 1;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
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
      
      &:hover {
        background-color: #f5f7fa;
      }
    }
  }
}

:deep(.sortable-ghost) {
  opacity: 0.5;
  background-color: #f0f0f0;
}

:deep(.sortable-drag) {
  opacity: 0.8;
}
</style>
