<template>
  <el-drawer
    v-model="drawerVisible"
    :title="drawerTitle"
    direction="rtl"
    size="600px"
    class="custom-drawer"
    @closed="handleClosed"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      style="padding: 12px 20px 0"
    >
      <el-form-item label="字段名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入字段名称" />
      </el-form-item>
      <!-- <el-form-item label="英文名称" prop="fieldName">
        <el-input v-model="formData.fieldName" placeholder="请输入字段英文名称" />
      </el-form-item> -->
      <el-form-item label="字段类型" prop="type">
        <el-select v-model="formData.type" placeholder="请选择字段类型" class="w-100">
          <el-option
            v-for="option in fieldTypeOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            @mouseenter="hoveredFieldType = option.value"
            @mouseleave="hoveredFieldType = null"
          >
            <div class="option-content">
              <div class="option-header">
                <span class="option-label">{{ option.label }}</span>
              </div>
              <div class="option-desc">{{ option.desc }}</div>
            </div>
          </el-option>
          <template #footer>
            <!-- 组件预览和描述 -->
        <div class="field-type-preview">
          <div class="preview-title">组件预览：</div>
          <div class="preview-content">
            <!-- 字符串类型 -->
            <template v-if="currentPreviewType === 'STRING'">
              <el-input v-model="previewValue.string" placeholder="请输入字符串" />
              <div class="preview-desc">单行文本输入框，适用于短文本内容</div>
            </template>
            <!-- 整数类型 -->
            <template v-else-if="currentPreviewType === 'INTEGER'">
              <el-input-number v-model="previewValue.integer" :min="0" :max="999999" placeholder="请输入整数" />
              <div class="preview-desc">数字输入框，仅允许输入整数</div>
            </template>
            <!-- 浮点数类型 -->
            <template v-else-if="currentPreviewType === 'FLOAT'">
              <el-input-number v-model="previewValue.float" :precision="2" :step="0.1" placeholder="请输入浮点数" />
              <div class="preview-desc">数字输入框，支持小数输入，可设置精度</div>
            </template>
            <!-- 布尔值类型 -->
            <template v-else-if="currentPreviewType === 'BOOLEAN'">
              <template v-if="formData.booleanWidget === 'radio'">
                <el-radio-group v-model="previewValue.boolean">
                  <el-radio-button :label="true">
                    {{ formData.booleanTrueText || '开' }}
                  </el-radio-button>
                  <el-radio-button :label="false">
                    {{ formData.booleanFalseText || '关' }}
                  </el-radio-button>
                </el-radio-group>
              </template>
              <template v-else>
                <el-switch
                  v-model="previewValue.boolean"
                  :active-text="formData.booleanTrueText || '开'"
                  :inactive-text="formData.booleanFalseText || '关'"
                  :inline-prompt="!!(formData.booleanTrueText || formData.booleanFalseText)"
                />
              </template>
              <div class="preview-desc">开关组件，用于表示是/否、真/假等二元状态</div>
            </template>
            <!-- 日期类型 -->
            <template v-else-if="currentPreviewType === 'DATE'">
              <el-date-picker v-model="previewValue.date" type="date" placeholder="请选择日期" />
              <div class="preview-desc">日期选择器，用于选择年-月-日</div>
            </template>
            <!-- 日期时间类型 -->
            <template v-else-if="currentPreviewType === 'DATETIME'">
              <el-date-picker v-model="previewValue.datetime" type="datetime" placeholder="请选择日期时间" />
              <div class="preview-desc">日期时间选择器，用于选择年-月-日 时:分:秒</div>
            </template>
            <!-- 文本类型 -->
            <template v-else-if="currentPreviewType === 'TEXT'">
              <el-input v-model="previewValue.text" type="textarea" :rows="3" placeholder="请输入文本内容" />
              <div class="preview-desc">多行文本输入框，适用于长文本内容</div>
            </template>
            <!-- 枚举类型 -->
            <template v-else-if="currentPreviewType === 'ENUM'">
              <el-select v-model="previewValue.enum" placeholder="请选择枚举值" style="width: 100%">
                <el-option
                  v-for="item in previewEnumOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <div class="preview-desc">下拉选择框，从预定义的选项中选择一个值</div>
            </template>
            <!-- 链接类型 -->
            <template v-else-if="currentPreviewType === 'LINK'">
              <el-input v-model="previewValue.link" placeholder="请输入链接地址，如：www.baidu.com">
                <template #append>
                  <el-button
                    @click="handlePreviewOpenLink"
                  >
                    打开
                  </el-button>
                </template>
              </el-input>
              <div class="preview-desc">链接输入框，用于输入URL地址，支持点击跳转</div>
            </template>
            <!-- 图片类型 -->
            <template v-else-if="currentPreviewType === 'IMAGE'">
              <div style="width: 100%;">
                <UploadImg v-model="previewValue.image" :disabled="false" />
              </div>
              <div class="preview-desc">图片上传组件，支持上传一张图片，支持预览和删除</div>
            </template>
            <!-- 文件上传类型 -->
            <template v-else-if="currentPreviewType === 'UPLOAD'">
              <div style="width: 100%;">
                <UploadFile v-model="previewValue.upload" :disabled="false" :limit="5" />
              </div>
              <div class="preview-desc">文件上传组件，支持上传多个文件，支持下载和删除</div>
            </template>
            <!-- 坐标位置类型 -->
            <template v-else-if="currentPreviewType === 'COORDINATE'">
              <div style="display: flex; gap: 8px; align-items: center; width: 100%;">
                <el-input
                  v-model="previewValue.coordinate.lng"
                  placeholder="经度（示例：116.397428）"
                  style="width: 150px;font-size: 10px;"
                />
                <el-input
                  v-model="previewValue.coordinate.lat"
                  placeholder="纬度（示例：39.90923）"
                  style="width: 150px;font-size: 10px;"
                />
                <el-button type="primary" plain disabled >
                  查看
                </el-button>
              </div>
              <div class="preview-desc">
                设置经纬度，并可点击“查看”按钮在地图上查看位置。
              </div>
            </template>
            <!-- 批量关联字段类型 -->
            <template v-else-if="currentPreviewType === 'BATCH_ENTITY_REF'">
              <el-input
                disabled
                placeholder="示例：自定义分组名 + 为每组选择多个实体"
              />
              <div class="preview-desc">
                在新增/编辑实体时，按自定义分组名称批量关联多个实体。
              </div>
            </template>
          </div>
        </div>
          </template>
        </el-select>
        
      </el-form-item>

      <!-- 布尔值（BOOLEAN）展示配置 -->
      <template v-if="formData.type === 'BOOLEAN'">
        <el-form-item label="展示形式" prop="booleanWidget">
          <el-radio-group v-model="formData.booleanWidget" style="margin-right: 10px;">
            <el-radio-button label="radio">单选框</el-radio-button>
            <el-radio-button label="switch">滑块</el-radio-button>
          </el-radio-group>
          <template v-if="formData.booleanWidget === 'switch'">
            <el-switch v-model="previewValue.boolean" :active-text="formData.booleanTrueText || '开'" :inactive-text="formData.booleanFalseText || '关'"  />
          </template>
          <template v-else-if="formData.booleanWidget === 'radio'">
              <el-radio :label="true" v-model="previewValue.boolean" >{{ formData.booleanTrueText || '开' }}</el-radio>
              <el-radio :label="false" v-model="previewValue.boolean" >{{ formData.booleanFalseText || '关' }}</el-radio>
          </template>
        </el-form-item>
        <el-form-item label="True 文案" prop="booleanTrueText">
          <el-input v-model="formData.booleanTrueText" placeholder="如：是 / 启用 / 开" />
        </el-form-item>
        <el-form-item label="False 文案" prop="booleanFalseText">
          <el-input v-model="formData.booleanFalseText" placeholder="如：否 / 停用 / 关" />
        </el-form-item>
      </template>

      <!-- <el-form-item v-if="formData.type === 'ENTITY_REF'" label="关联业务" prop="targetBusinessType">
        <el-select v-model="formData.targetBusinessType" placeholder="请选择目标业务" class="w-100">
          <el-option v-for="option in targetBusinessList" :key="option.value" :label="option.label" :value="option.value" />
        </el-select>
      </el-form-item> -->
      <!-- 枚举值配置 -->
      <el-form-item
        v-if="formData.type === 'ENUM'"
        label="枚举选项"
        prop="options"
      >
        <div class="enum-options-container">
          <div
            v-for="(option, index) in formData.options"
            :key="index"
            class="enum-option-item"
          >
            <el-input
              v-model="option.label"
              placeholder="选项名"
              style="width: 45%"
            />
            <el-input
              v-model="option.value"
              placeholder="选项值"
              style="width: 45%; margin-left: 10px"
            />
            <el-button
              type="danger"
              link
              :icon="Delete"
              @click="removeEnumOption(index)"
              style="margin-left: 10px"
            />
          </div>
          <el-button
            type="primary"
            link
            :icon="Plus"
            @click="addEnumOption"
            style="margin-top: 8px"
          >
            添加选项
          </el-button>
        </div>
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入字段描述"
        />
      </el-form-item>
      <el-form-item label="单位" prop="unit" >
        <el-tree-select
          v-model="formData.unit"
          :data="unitTreeOptions"
          :props="unitTreeProps"
          node-key="value"
          placeholder="请选择单位（可选）"
          clearable
          filterable
          default-expand-all
          check-strictly="false"
          style="width: 83%;"
        />
        <el-button
          type="primary"
          :icon="Plus"
          @click="openNewUnitDialog"
          style="width: 15%;margin-left: 2%;"
        >新增
        </el-button>
      </el-form-item>
    </el-form>
    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确 定</el-button>
        <el-button @click="handleCancel">取 消</el-button>
      </div>
    </template>
  </el-drawer>
  <el-dialog
    v-model="newUnitDialogVisible"
    title="新增单位"
    width="500px"
  >
    <el-form
      ref="newUnitFormRef"
      :model="newUnitForm"
      :rules="newUnitFormRules"
      label-width="100px"
    >
      <el-form-item label="单位名称" prop="label">
        <el-input
          v-model="newUnitForm.label"
          placeholder="请输入单位名称，如：米"
        />
      </el-form-item>
      <el-form-item label="单位值" prop="value">
        <el-input
          v-model="newUnitForm.value"
          placeholder="请输入单位值，如：m"
        />
      </el-form-item>
      <el-form-item label="单位类型" prop="unitType">
        <el-radio-group v-model="newUnitForm.unitType" class="w-100">
          <el-radio
            v-for="option in unitTypeOptions"
            :key="option.value"
            :label="option.value"
            style="display: block; margin-bottom: 12px;"
          >
            {{ option.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="newUnitForm.remark"
          type="textarea"
          :rows="2"
          placeholder="请输入备注，如：长度单位"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleCancelNewUnit">取 消</el-button>
        <el-button type="primary" :loading="newUnitLoading" @click="handleConfirmNewUnit">
          确 定
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, nextTick, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as FieldApi from '@/api/fields'
import { getBusinessList } from '@/api/system/businessPortal'
import { Plus, Delete } from '@element-plus/icons-vue'
import { UploadImg } from '@/components/UploadFile'
import { UploadFile } from '@/components/UploadFile'
defineOptions({ name: 'FieldDialog' })

// 目前暂不依赖业务编码，targetBusinessList 为“所有动态业务列表”
// 如需按当前业务过滤，可在后续通过 props 注入 businessTypeCode 再扩展

const emit = defineEmits(['success'])

const drawerVisible = ref(false)
const submitLoading = ref(false)
const formRef = ref(null)
const drawerTitle = ref('创建字段')

const formData = ref({
  name: '',
  // fieldName: '',
  type: '',
  description: '',
  unit: '',
  // 关联字段使用：目标业务类型编码（单值），用于生成字段的 targetBusinessType
  targetBusinessType: '',
  // BOOLEAN 展示配置（最终会序列化到 uiConfig）
  booleanWidget: 'switch', // switch | radio
  booleanTrueText: '',
  booleanFalseText: '',
  options: [] // 枚举选项列表
})

// 目标业务列表（所有动态业务，用于 ENTITY_REF 关联字段）
const targetBusinessList = ref([])

// 预览值
const previewValue = ref({
  string: '',
  integer: 0,
  float: 0,
  boolean: true,
  date: '',
  datetime: '',
  text: '',
  enum: '',
  link: '',
  image: '',
  upload: [],
  // 坐标位置预览值（经纬度对象）
  coordinate: {
    lng: '',
    lat: ''
  }
})

// 当前悬停的字段类型
const hoveredFieldType = ref(null)

// 计算当前应该显示的预览类型：优先显示悬停的，否则显示已选择的
const currentPreviewType = computed(() => {
  return hoveredFieldType.value || formData.value.type
})

// 字段类型选项配置
const fieldTypeOptions = [
  {
    label: '短文本',
    value: 'STRING',
    desc: '单行文本输入框，适用于短文本内容'
  },
  {
    label: '整数',
    value: 'INTEGER',
    desc: '数字输入框，仅允许输入整数'
  },
  {
    label: '小数',
    value: 'FLOAT',
    desc: '数字输入框，支持小数输入，可设置精度'
  },
  {
    label: '布尔值',
    value: 'BOOLEAN',
    desc: '开关组件，用于表示是/否、真/假等二元状态'
  },
  {
    label: '日期',
    value: 'DATE',
    desc: '日期选择器，用于选择年-月-日'
  },
  {
    label: '日期时间',
    value: 'DATETIME',
    desc: '日期时间选择器，用于选择年-月-日 时:分:秒'
  },
  {
    label: '多行文本',
    value: 'TEXT',
    desc: '多行文本输入框，适用于长文本内容'
  },
  {
    label: '枚举',
    value: 'ENUM',
    desc: '下拉选择框，从预定义的选项中选择一个值'
  },
  {
    label: '链接',
    value: 'LINK',
    desc: '链接输入框，用于输入URL地址'
  },
  {
    label: '图片',
    value: 'IMAGE',
    desc: '图片上传组件，支持上传一张图片'
  },
  {
    label: '文件上传',
    value: 'UPLOAD',
    desc: '文件上传组件，支持上传多个文件'
  },
  {
    label: '坐标位置',
    value: 'COORDINATE',
    desc: '经纬度坐标输入，支持地图选择与查看'
  },
  //测试看看ENTITY_REF
  {
    label: '关联字段',
    value: 'ENTITY_REF',
    desc: '关联字段组件，支持选择关联字段'
  },
  {
    label: '批量关联字段',
    value: 'BATCH_ENTITY_REF',
    desc: '按自定义分组名称批量关联多个实体，在实体录入时配置分组及实体'
  },
]

const formRules = reactive({
  name: [{ required: true, message: '字段名称不能为空', trigger: 'blur' }],
  // fieldName: [
  //   { required: true, message: '字段编码不能为空', trigger: 'blur' },
  //   { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '字段编码必须以字母开头，只能包含字母、数字和下划线', trigger: 'blur' }
  // ],
  type: [{ required: true, message: '字段类型不能为空', trigger: 'change' }],
  entityRef: [{ required: true, message: '关联业务不能为空', trigger: 'change' }],
  booleanWidget: [
    {
      validator: (rule, value, callback) => {
        if (formData.value.type === 'BOOLEAN') {
          if (!value) {
            callback(new Error('请选择展示形式'))
            return
          }
          if (value !== 'switch' && value !== 'radio') {
            callback(new Error('展示形式不合法'))
            return
          }
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  booleanTrueText: [
    {
      validator: (rule, value, callback) => {
        if (formData.value.type === 'BOOLEAN' && formData.value.booleanWidget === 'radio') {
          if (!value || String(value).trim() === '') {
            callback(new Error('单选框展示时 True 文案不能为空'))
            return
          }
        }
        callback()
      },
      trigger: 'blur'
    }
  ],
  booleanFalseText: [
    {
      validator: (rule, value, callback) => {
        if (formData.value.type === 'BOOLEAN' && formData.value.booleanWidget === 'radio') {
          if (!value || String(value).trim() === '') {
            callback(new Error('单选框展示时 False 文案不能为空'))
            return
          }
        }
        callback()
      },
      trigger: 'blur'
    }
  ],
  options: [
    {
      validator: (rule, value, callback) => {
        if (formData.value.type === 'ENUM') {
          if (!value || value.length === 0) {
            callback(new Error('枚举类型至少需要一个选项'))
          } else {
            // 检查是否有空值
            const hasEmpty = value.some(opt => !opt.label || !opt.value)
            if (hasEmpty) {
              callback(new Error('枚举选项的标签和值不能为空'))
            } else {
              // 检查值是否重复
              const values = value.map(opt => opt.value)
              const uniqueValues = new Set(values)
              if (values.length !== uniqueValues.size) {
                callback(new Error('枚举选项的值不能重复'))
              } else {
                callback()
              }
            }
          }
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
})

// 预览用的枚举选项（从 formData.options 转换）
const previewEnumOptions = computed(() => {
  if (!formData.value.options || formData.value.options.length === 0) {
    return [
      { label: '选项1', value: 'option1' },
      { label: '选项2', value: 'option2' }
    ]
  }
  return formData.value.options
})

// 添加枚举选项
const addEnumOption = () => {
  if (!formData.value.options) {
    formData.value.options = []
  }
  formData.value.options.push({
    label: '',
    value: ''
  })
}

// 删除枚举选项
const removeEnumOption = (index) => {
  if (formData.value.options && formData.value.options.length > 1) {
    formData.value.options.splice(index, 1)
  } else {
    ElMessage.warning('至少需要保留一个枚举选项')
  }
}

// 监听字段类型变化，如果是枚举类型且没有选项，则添加一个默认选项
watch(() => formData.value.type, (newType) => {
  if (newType === 'ENUM') {
    if (!formData.value.options || formData.value.options.length === 0) {
      formData.value.options = [
        { label: '', value: '' }
      ]
    }
  }
  if (newType === 'BOOLEAN') {
    // 初始化 BOOLEAN 展示配置
    formData.value.booleanWidget = formData.value.booleanWidget || 'switch'
    if (formData.value.booleanTrueText === undefined || formData.value.booleanTrueText === null) {
      formData.value.booleanTrueText = ''
    }
    if (formData.value.booleanFalseText === undefined || formData.value.booleanFalseText === null) {
      formData.value.booleanFalseText = ''
    }
  }
  // 当选择“关联字段”类型时，按当前业务类型加载可关联的目标业务列表
  if (newType === 'ENTITY_REF') {
    loadTargetBusinessList()
  }
})

// 当前编辑的字段ID
const editingFieldId = ref(null)

// 单位选项列表（平铺）
const unitOptions = ref([])

// 单位树形选项（按 unitType 分组）
const unitTreeOptions = ref([])

// el-tree-select 配置
const unitTreeProps = {
  value: 'value',
  label: 'label',
  children: 'children'
}

// 新增单位弹窗
const newUnitDialogVisible = ref(false)
const newUnitFormRef = ref(null)
const newUnitLoading = ref(false)

// 新增单位表单数据
const newUnitForm = ref({
  label: '',
  value: '',
  unitType: '',
  remark: ''
})

// 单位类型选项
const unitTypeOptions = [
  { label: '长度', value: 'LENGTH' },
  { label: '重量', value: 'WEIGHT' },
  { label: '体积', value: 'VOLUME' },
  { label: '面积', value: 'AREA' },
  { label: '时间', value: 'TIME' },
  { label: '速度', value: 'SPEED' },
  { label: '温度', value: 'TEMPERATURE' },
  { label: '货币', value: 'CURRENCY' },
  { label: '功率', value: 'POWER' },
  { label: '压力', value: 'PRESSURE' },
  { label: '频率', value: 'FREQUENCY' },
  { label: '角度', value: 'ANGLE' },
  { label: '密度', value: 'DENSITY' },
  { label: '能量', value: 'ENERGY' },
  { label: '数据存储', value: 'DATA_STORAGE' },
  { label: '百分比', value: 'PERCENTAGE' },
  { label: '比率', value: 'RATIO' },
  { label: '数量', value: 'QUANTITY' },
  { label: '其他', value: 'OTHER' }
]

// 新增单位表单验证规则
const newUnitFormRules = reactive({
  label: [{ required: true, message: '请输入单位名称', trigger: 'blur' }],
  value: [{ required: true, message: '请输入单位值', trigger: 'blur' }],
  unitType: [{ required: true, message: '请选择单位类型', trigger: 'change' }]
})

// 加载“所有动态业务”的列表，用于关联字段下拉
const loadTargetBusinessList = async () => {
  try {
    const res = await getBusinessList()
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []

    // 兼容不同返回结构，统一成 { label, value }
    targetBusinessList.value = list.map((item) => {
      const value = item.code || item.id
      const label =
        item.name ||
        item.alias ||
        item.label ||
        item.code ||
        value
      return {
        value,
        label
      }
    })
  } catch (error) {
    console.error('加载动态业务列表失败', error)
    targetBusinessList.value = []
  }
}

// 加载单位列表
const loadUnits = async () => {
  try {
    const res = await FieldApi.getUnits()
    // 处理返回的数据，假设返回的是数组
    // 如果返回的是 { data: [...] } 格式，则使用 res.data
    // 如果返回的是数组，则直接使用 res
    const units = Array.isArray(res) ? res : (res?.data || [])

    // 转换为选项格式，保留原始数据以便计算sort
    unitOptions.value = units.map(unit => {
      // 如果单位是字符串，直接使用
      if (typeof unit === 'string') {
        return { label: unit, value: unit, sort: 0 }
      }
      // 如果单位是对象，尝试获取 name 或 label 字段
      return {
        label: unit.name || unit.label || unit.value || unit,
        value: unit.value || unit.name || unit.label || unit,
        sort: unit.sort || 0,
        ...unit // 保留原始数据
      }
    })

    // 基于 remark 里的 unitType 构建树形结构：unitType -> 具体单位
    const unitTypeMap = {}

    unitOptions.value.forEach(option => {
      let parsedRemark = {}
      if (option.remark) {
        try {
          parsedRemark = JSON.parse(option.remark)
        } catch (e) {
          // remark 不是合法 JSON 时忽略
        }
      }

      // 单位类型优先从 remark.unitType 取，没有的话退回实体上的 unitType 字段
      const typeValue = parsedRemark.unitType || option.unitType || 'OTHER'

      // 根据已有的 unitTypeOptions 找到中文名称
      const typeConfig = unitTypeOptions.find(t => t.value === typeValue)
      const typeLabel = typeConfig ? typeConfig.label : typeValue

      if (!unitTypeMap[typeValue]) {
        unitTypeMap[typeValue] = {
          label: typeLabel,
          value: typeValue,
          // 根节点不可选，只能选子节点
          disabled: true,
          children: []
        }
      }

      unitTypeMap[typeValue].children.push({
        ...option,
        // 确保子节点可选
        disabled: false
      })
    })

    // 只保留有子节点的类型
    unitTreeOptions.value = Object.values(unitTypeMap).filter(
      (node) => Array.isArray(node.children) && node.children.length > 0
    )
  } catch (error) {
    console.error('加载单位列表失败', error)
    // 不显示错误提示，避免影响用户体验
  }
}

// 打开新增单位弹窗
const openNewUnitDialog = () => {
  // 重置表单
  newUnitForm.value = {
    label: '',
    value: '',
    unitType: '',
    remark: ''
  }
  newUnitDialogVisible.value = true
  nextTick(() => {
    newUnitFormRef.value?.clearValidate()
  })
}

// 取消新增单位
const handleCancelNewUnit = () => {
  newUnitDialogVisible.value = false
  // 重置表单
  newUnitForm.value = {
    label: '',
    value: '',
    unitType: '',
    remark: ''
  }
}

// 计算下一个排序值（从现有单位列表中获取最大sort值+1）
const getNextSort = () => {
  if (unitOptions.value.length === 0) {
    return 1
  }
  // 从单位列表中获取sort值，如果没有sort字段则默认为0
  const maxSort = Math.max(
    ...unitOptions.value.map(unit => {
      // 如果unit是对象且包含sort字段
      if (typeof unit === 'object' && unit.sort !== undefined) {
        return unit.sort
      }
      return 0
    }),
    0
  )
  return maxSort + 1
}

// 提交新增单位
const handleConfirmNewUnit = async () => {
  if (!newUnitFormRef.value) return
  const valid = await newUnitFormRef.value.validate()
  if (!valid) return

  newUnitLoading.value = true
  try {
    // 计算排序值
    const nextSort = getNextSort()
    
    // 提交数据
    await FieldApi.createUnit({
      sort: nextSort,
      label: newUnitForm.value.label,
      value: newUnitForm.value.value,
      unitType: newUnitForm.value.unitType,
      status: 1,
      remark: newUnitForm.value.remark || ''
    })
    
    ElMessage.success('新增单位成功')
    newUnitDialogVisible.value = false
    
    // 重新加载单位列表并选中新建的单位
    await loadUnits()
    formData.value.unit = newUnitForm.value.value
  } catch (error) {
    console.error('新增单位失败', error)
    ElMessage.error('新增单位失败')
  } finally {
    newUnitLoading.value = false
  }
}

// 打开抽屉（创建模式）
const open = () => {
  drawerTitle.value = '创建字段'
  editingFieldId.value = null
  resetForm()
  drawerVisible.value = true
  nextTick(() => {
    formRef.value?.clearValidate()
  })
  // 加载单位列表
  loadUnits()
  // 根据业务类型预加载一次可关联目标业务列表（以便用户直接选择 ENTITY_REF 时有数据）
  loadTargetBusinessList()
}

// 打开抽屉（编辑模式）
const openForEdit = async (field) => {
  drawerTitle.value = '编辑字段'
  editingFieldId.value = field.id
  drawerVisible.value = true

  // 加载单位列表
  loadUnits()
  // 根据业务类型预加载一次可关联目标业务列表
  loadTargetBusinessList()

  try {
    // 加载字段详情
    const res = await FieldApi.getField(field.id)
    const fieldData = res || {}
    
    formData.value = {
      ...fieldData,
      booleanWidget: 'switch',
      booleanTrueText: '',
      booleanFalseText: '',
      options: fieldData.options || (fieldData.type === 'ENUM' ? [{ label: '', value: '' }] : [])
    }
    
    // 如果枚举选项是字符串格式（JSON），需要解析
    if (formData.value.type === 'ENUM' && typeof formData.value.options === 'string') {
      try {
        formData.value.options = JSON.parse(formData.value.options)
      } catch (e) {
        formData.value.options = [{ label: '', value: '' }]
      }
    }

    // 解析 uiConfig（BOOLEAN 展示配置）
    if (formData.value.type === 'BOOLEAN') {
      try {
        const raw = fieldData.uiConfig
        const parsed = typeof raw === 'string' && raw.trim() ? JSON.parse(raw) : null
        const boolCfg = parsed?.boolean || null
        if (boolCfg) {
          formData.value.booleanWidget = boolCfg.widget || 'switch'
          formData.value.booleanTrueText = boolCfg.trueText ?? ''
          formData.value.booleanFalseText = boolCfg.falseText ?? ''
        }
      } catch (e) {
        // uiConfig 解析失败时忽略，使用默认值
      }
    }
    
    nextTick(() => {
      formRef.value?.clearValidate()
    })
  } catch (error) {
    console.error('加载字段详情失败', error)
    ElMessage.error('加载字段详情失败')
    drawerVisible.value = false
  }
}

// 重置表单
const resetForm = () => {
  formData.value = {
    name: '',
    // fieldName: '',
    type: '',
    description: '',
    unit: '',
    targetBusinessType: '',
    booleanWidget: 'radio',
    booleanTrueText: '',
    booleanFalseText: '',
    options: []
  }
  // 重置预览值
  previewValue.value = {
    string: '',
    integer: 0,
    float: 0,
    boolean: true,
    date: '',
    datetime: '',
    text: '',
    enum: '',
    link: '',
    image: '',
    upload: [],
    coordinate: {
      lng: '',
      lat: ''
    }
  }
}

// 抽屉关闭后的处理
const handleClosed = () => {
  resetForm()
  formRef.value?.clearValidate()
}

// 取消
const handleCancel = () => {
  drawerVisible.value = false
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  submitLoading.value = true
  try {
    const submitData = { ...formData.value }

    // 如果不是枚举类型，清除枚举选项
    if (submitData.type !== 'ENUM') {
      delete submitData.options
    } else {
      // 如果是枚举类型，确保枚举选项格式正确
      if (!submitData.options || submitData.options.length === 0) {
        ElMessage.error('枚举类型至少需要一个选项')
        submitLoading.value = false
        return
      }
      // 将枚举选项序列化为JSON字符串存储（后端API要求）
      submitData.options = JSON.stringify(submitData.options)
    }

    // BOOLEAN：序列化 uiConfig（后端存 TEXT）
    if (submitData.type === 'BOOLEAN') {
      const widget = formData.value.booleanWidget || 'radio'
      const trueText = formData.value.booleanTrueText ?? ''
      const falseText = formData.value.booleanFalseText ?? ''
      submitData.uiConfig = JSON.stringify({
        boolean: {
          widget,
          trueText,
          falseText
        }
      })
    } else {
      delete submitData.uiConfig
    }

    // 关联字段（ENTITY_REF）：字段层面仅记录目标业务类型，后续在模型绑定时写入 assignment 的 targetBusinessType
    if (submitData.type === 'ENTITY_REF') {
      const businessCode = formData.value.targetBusinessType
      if (businessCode && String(businessCode).trim() !== '') {
        submitData.targetBusinessType = String(businessCode).trim()
      } else {
        delete submitData.targetBusinessType
      }
    }
    // 不再向后端提交 refModelCodes，由模型字段分配表维护关联关系
    delete submitData.refModelCodes

    if (editingFieldId.value) {
      // 编辑模式
      await FieldApi.updateField({ ...submitData, id: editingFieldId.value })
      ElMessage.success('更新字段成功')
    } else {
      // 创建模式
      await FieldApi.createField({
        ...submitData,
        source: 'CUSTOM', // 自定义字段
        status: 1 // 启用状态
      })
      ElMessage.success('创建字段成功')
    }
    
    drawerVisible.value = false
    emit('success')
  } catch (error) {
    console.error(editingFieldId.value ? '更新字段失败' : '创建字段失败', error)
    ElMessage.error(editingFieldId.value ? '更新字段失败' : '创建字段失败')
  } finally {
    submitLoading.value = false
  }
}

// 预览时打开链接
const handlePreviewOpenLink = () => {
  if (previewValue.value.link) {
    const url = String(previewValue.value.link)
    // 如果链接没有协议，添加 https://
    const finalUrl = url.startsWith('http://') || url.startsWith('https://') 
      ? url 
      : `https://${url}`
    window.open(finalUrl, '_blank')
  }
}

// 组件挂载时加载单位列表
onMounted(() => {
  loadUnits()
})

defineExpose({ open, openForEdit })
</script>



<style scoped>
.w-100 {
  width: 100%;
}

.custom-drawer :deep(.el-drawer__header) {
  margin-bottom: 8px;
}

.field-type-preview {
  /* margin-top: 12px; */
  padding: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
  /* border: 1px solid #e4e7ed; */
}

.preview-title {
  font-size: 13px;
  color: #606266;
  margin-bottom: 12px;
  font-weight: 500;
}

.preview-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
  margin-top: 4px;
}

/* 选项内容样式 */
.option-content {
  padding: 4px 0;
}

.option-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.option-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.option-preview-icon {
  font-size: 18px;
  margin-left: 8px;
}

.option-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  margin-top: 2px;
}

/* 下拉选项样式 */
:deep(.el-select-dropdown__item) {
  padding: 10px 20px;
  height: auto;
  line-height: normal;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: #f5f7fa;
}

/* 枚举选项配置样式 */
.enum-options-container {
  width: 100%;
}

.enum-option-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
</style>
