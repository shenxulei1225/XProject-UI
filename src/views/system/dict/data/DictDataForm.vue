<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" :rules="formRules" label-width="80px">
      <el-form-item label="字典类型" prop="type">
        <el-input v-model="formData.dictType" :disabled="typeof formData.id !== 'undefined'" placeholder="请输入参数名称" />
      </el-form-item>
      <el-form-item label="数据标签" prop="label">
        <el-input v-model="formData.label" placeholder="请输入数据标签" />
      </el-form-item>
      <el-form-item label="数据键值" prop="value">
        <el-input v-model="formData.value" placeholder="请输入数据键值" />
      </el-form-item>
      <el-form-item label="显示排序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" controls-position="right" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)" :key="dict.value" :value="dict.value">
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="颜色类型" prop="colorType">
        <el-select v-model="formData.colorType">
          <el-option v-for="item in colorTypeOptions" :key="item.value" :label="item.label + '(' + item.value + ')'"
            :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="CSS Class" prop="cssClass">
        <el-input v-model="formData.cssClass" placeholder="请输入 CSS Class" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入内容" type="textarea" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import * as DictDataApi from '@/api/system/dict/dict.data'
import * as MenuApi from '@/api/system/menu'
import { CommonStatusEnum, SystemMenuTypeEnum } from '@/utils/constants'

defineOptions({ name: 'SystemDictDataForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<{
  id?: number
  sort?: number
  label: string
  value: string
  dictType: string
  status: number
  colorType: string
  cssClass: string
  remark: string
}>({
  id: undefined,
  sort: undefined,
  label: '',
  value: '',
  dictType: '',
  status: CommonStatusEnum.ENABLE,
  colorType: '',
  cssClass: '',
  remark: ''
})
const formRules = reactive({
  label: [{ required: true, message: '数据标签不能为空', trigger: 'blur' }],
  value: [{ required: true, message: '数据键值不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '数据顺序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

// 数据标签回显样式
const colorTypeOptions = readonly([
  {
    value: 'default',
    label: '默认'
  },
  {
    value: 'primary',
    label: '主要'
  },
  {
    value: 'success',
    label: '成功'
  },
  {
    value: 'info',
    label: '信息'
  },
  {
    value: 'warning',
    label: '警告'
  },
  {
    value: 'danger',
    label: '危险'
  }
])

/** 打开弹窗 */
const open = async (type: string, id?: number, dictType?: string) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  if (dictType) {
    formData.value.dictType = dictType
  }
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await DictDataApi.getDictData(id)
    } finally {
      formLoading.value = false
    }
    return
  }

  // 新增业务分类时，自动填充“显示排序”和“数据键值”为上一条记录的值 + 1
  // 仅在 create 且为业务分类字典时生效，使用 /system/dict-data/page 接口
  if (type === 'create' && dictType === DICT_TYPE.BUSINESS_TYPE) {
    formLoading.value = true
    try {
      const pageParams = {
        pageNo: 1,
        pageSize: 10,
        label: '',
        dictType: dictType
      }
      const pageResult: any = await DictDataApi.getDictDataPage(pageParams as any)
      const list = Array.isArray(pageResult?.list) ? pageResult.list : []
      if (list.length > 0) {
        // 计算 sort 最大值
        const sortList = list
          .map((item: any) => Number(item.sort))
          .filter((v: any) => !Number.isNaN(v))
        if (sortList.length > 0) {
          const maxSort = Math.max(...sortList)
          formData.value.sort = maxSort + 1
        }

        // 计算 value（数据键值）中可转为数字的最大值
        const valueList = list
          .map((item: any) => Number(item.value))
          .filter((v: any) => !Number.isNaN(v))
        if (valueList.length > 0) {
          const maxValue = Math.max(...valueList)
          formData.value.value = String(maxValue + 1)
        }
      }
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as unknown as DictDataApi.DictDataVO
    if (formType.value === 'create') {
      await DictDataApi.createDictData(data)
      message.success(t('common.createSuccess'))
      // // 如果是业务，就加个菜单
      // if (formType.value === 'create' && formData.value.dictType === DICT_TYPE.BUSINESS_TYPE) {
      //   // 查询菜单列表，找到 path 为 '/template' 的菜单ID
      //   let templateParentId = 0 // 默认值为0（顶级菜单）
      //   try {
      //     let menuList = await MenuApi.getMenuList({})
      //     let menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      //     let templateMenu = menus.find((menu: any) => menu.path === '/template' || menu.path === 'template')
          
      //     // 如果找不到 /template 菜单，就先创建它
      //     if (!templateMenu) {
      //       await MenuApi.createMenu({
      //         name: '动态数据',
      //         permission: '',
      //         type: SystemMenuTypeEnum.DIR,
      //         sort: 100,
      //         parentId: 0,
      //         path: '/template',
      //         icon: 'ep:folder',
      //         component: '',
      //         componentName: '',
      //         status: CommonStatusEnum.ENABLE,
      //         visible: true,
      //         keepAlive: false,
      //         alwaysShow: true
      //       } as unknown as MenuApi.MenuVO)
            
      //       // 重新查询菜单列表以获取新创建的菜单ID
      //       menuList = await MenuApi.getMenuList({})
      //       menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      //       templateMenu = menus.find((menu: any) => menu.path === '/template' || menu.path === 'template')
      //     }
          
      //     if (templateMenu) {
      //       templateParentId = templateMenu.id
      //     }
      //   } catch (error) {
      //     console.error('查询或创建菜单列表失败，使用默认parentId:', error)
      //   }
        
      //   // 加个菜单
      //   await MenuApi.createMenu({
      //    alwaysShow: true,
      //    component: "/template/dynamicPlan/index",
      //    componentName: `template${formData.value.value}`,
      //    icon: "ep:chat-line-round",
      //    keepAlive: true,
      //    name: formData.value.label,
      //    parentId: templateParentId,
      //    path: `template${formData.value.value}?query=${formData.value.value}`,
      //    permission: "",
      //    sort: Number(formData.value.value) || 0,
      //    status: 0,
      //    type: 2,
      //    visible: true
      //   } as unknown as MenuApi.MenuVO)

      // }
    } else {
      await DictDataApi.updateDictData(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    sort: undefined,
    label: '',
    value: '',
    dictType: '',
    status: CommonStatusEnum.ENABLE,
    colorType: '',
    cssClass: '',
    remark: ''
  }
  formRef.value?.resetFields()
}
</script>
