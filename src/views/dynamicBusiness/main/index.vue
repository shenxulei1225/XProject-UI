<template>
  <div class="create-business-container">
    <div class="create-business-content">
      <!-- 标题 -->
      <div class="title">创建新业务</div>

      <!-- 业务名称 -->
      <div class="form-item">
        <label class="label">业务名称:</label>
        <el-input
          v-model="formData.businessName"
          placeholder="例如：区域管理"
          class="business-name-input"
        />
      </div>

      <!-- 管理对象是否需要分类 -->
      <div class="form-item">
        <div class="question-label">管理对象是否需要分类?</div>
        
        <div class="radio-options">
          <!-- 需要选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.needClassification === 'yes' }"
            @click="formData.needClassification = 'yes'"
          >
            <el-radio
              v-model="formData.needClassification"
              label="yes"
              class="radio-btn"
              @change="handleRadioChange"
              @click.stop
            >
              <span class="radio-text">需要 (推荐)</span>
            </el-radio>
            <div class="example-text">
              示例:设备按"消防设备 > 灭火器"进行分类管理
            </div>
            <!-- 预留位置用于代码块或图片 -->
            <div class="code-image-slot">
              <slot name="yes-content"></slot>
            </div>
          </div>

          <!-- 不需要选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.needClassification === 'no' }"
            @click="formData.needClassification = 'no'"
          >
            <el-radio
              v-model="formData.needClassification"
              label="no"
              class="radio-btn"
              @change="handleRadioChange"
              @click.stop
            >
              <span class="radio-text">不需要</span>
            </el-radio>
            <div class="example-text">
              示例:简单的任务列表,无需分类
            </div>
            <!-- 预留位置用于代码块或图片 -->
            <div class="code-image-slot">
              <slot name="no-content"></slot>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="footer-buttons">
        <!-- <el-button @click="handleCancel">取消</el-button> -->
        <el-button type="primary" :loading="submitLoading" @click="handleNext">确定</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useMessage } from '@/hooks/web/useMessage'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { useUserStoreWithOut } from '@/store/modules/user'
import * as DictDataApi from '@/api/system/dict/dict.data'
import * as MenuApi from '@/api/system/menu'
import * as DynamicTableApi from '@/api/system/dynamicTable'
import { CommonStatusEnum, SystemMenuTypeEnum } from '@/utils/constants'
import { DICT_TYPE } from '@/utils/dict'

const { wsCache } = useCache()
const message = useMessage()
const router = useRouter()
const permissionStore = usePermissionStoreWithOut()
const userStore = useUserStoreWithOut()

// 表单数据
const formData = reactive({
  businessName: '',
  needClassification: '' as 'yes' | 'no' | ''
})

// 提交加载状态
const submitLoading = ref(false)

// 单选按钮变化事件
const handleRadioChange = () => {
  // 可以在这里处理变化逻辑
}

// 取消按钮
// const handleCancel = () => {
//   // 重置表单
//   formData.businessName = ''
//   formData.needClassification = ''
//   // 触发取消事件
//   emit('cancel')
// }

// 确定按钮 - 创建业务
const handleNext = async () => {
  // 表单验证
  if (!formData.businessName.trim()) {
    message.warning('请输入业务名称')
    return
  }
  if (!formData.needClassification) {
    message.warning('请选择管理对象是否需要分类')
    return
  }

  submitLoading.value = true
  try {
    // 1. 创建字典数据
    // 先获取下一个排序值和键值
    const pageParams = {
      pageNo: 1,
      pageSize: 100,
      label: '',
      dictType: DICT_TYPE.BUSINESS_TYPE
    }
    const pageResult: any = await DictDataApi.getDictDataPage(pageParams as any)
    const list = Array.isArray(pageResult?.list) ? pageResult.list : []
    
    // 计算 sort 最大值
    let maxSort = 0
    if (list.length > 0) {
      const sortList = list
        .map((item: any) => Number(item.sort))
        .filter((v: any) => !Number.isNaN(v))
      if (sortList.length > 0) {
        maxSort = Math.max(...sortList)
      }
    }

    // 计算 value（数据键值）中可转为数字的最大值
    let maxValue = 0
    if (list.length > 0) {
      const valueList = list
        .map((item: any) => Number(item.value))
        .filter((v: any) => !Number.isNaN(v))
      if (valueList.length > 0) {
        maxValue = Math.max(...valueList)
      }
    }

    const dictValue = String(maxValue + 1)

    // 创建字典数据
    const dictData = {
      label: formData.businessName.trim(),
      value: dictValue,
      dictType: DICT_TYPE.BUSINESS_TYPE,
      sort: maxSort + 1,
      status: CommonStatusEnum.ENABLE,
      colorType: '',
      cssClass: '',
      remark: formData.needClassification === 'yes' ? '需要分类' : '不需要分类'
    }
    await DictDataApi.createDictData(dictData as unknown as DictDataApi.DictDataVO)
    message.success('字典数据创建成功')

    // 2. 创建菜单
    // 查询菜单列表，找到 path 为 '/dynamicBusiness' 的菜单ID
    let templateParentId = 0 // 默认值为0（顶级菜单）
    try {
      let menuList = await MenuApi.getMenuList({})
      let menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      let templateMenu = menus.find((menu: any) => menu.path === '/dynamicBusiness' || menu.path === 'dynamicBusiness')
      
      // 如果找不到 /dynamicBusiness 菜单，就先创建它
      if (!templateMenu) {
        await MenuApi.createMenu({
          name: '动态业务',
          permission: '',
          type: SystemMenuTypeEnum.DIR,
          sort: 100,
          parentId: 0,
          path: '/dynamicBusiness',
          icon: 'ep:folder',
          component: '',
          componentName: '',
          status: CommonStatusEnum.ENABLE,
          visible: true,
          keepAlive: false,
          alwaysShow: true
        } as unknown as MenuApi.MenuVO)
        
        // 重新查询菜单列表以获取新创建的菜单ID
        menuList = await MenuApi.getMenuList({})
        menus = Array.isArray(menuList) ? menuList : menuList?.list || []
        templateMenu = menus.find((menu: any) => menu.path === '/dynamicBusiness' || menu.path === 'dynamicBusiness')
      }
      
      if (templateMenu) {
        templateParentId = templateMenu.id
      }
    } catch (error) {
      console.error('查询或创建菜单列表失败，使用默认parentId:', error)
    }
    
    // 创建业务菜单
    // 子菜单的 path 应该是相对路径（不带 /），且不包含 query 参数（query 会在路由生成时解析到 meta.query）
    const menuPathWithoutQuery = `dynamicBusiness${dictValue}`
    const menuPath = `${menuPathWithoutQuery}?query=${dictValue}`
    await MenuApi.createMenu({
      alwaysShow: true,
      // component 路径应该去掉开头的 /，以便匹配 glob 导入的路径
      component: `dynamicBusiness/business/${formData.needClassification === 'yes' ? 'classIndex' : 'easyIndex'}`,
      componentName: `dynamicBusiness${dictValue}`,
      icon: "ep:chat-line-round",
      keepAlive: true,
      name: formData.businessName.trim(),
      parentId: templateParentId,
      path: menuPath, // path 可以包含 query，路由生成时会自动解析
      permission: "",
      sort: Number(dictValue) || 0,
      status: CommonStatusEnum.ENABLE,
      type: SystemMenuTypeEnum.MENU,
      visible: true
    } as unknown as MenuApi.MenuVO)
    message.success('菜单创建成功')

    // 3. 创建业务类型配置
    try {
      // 生成专用表名，格式：biz_{code}_{timestamp}
      // const tableName = `biz_${dictValue}_${Date.now()}`
      
      await DynamicTableApi.createBusinessTypeConfig({
        businessTypeCode: dictValue,
        name: formData.businessName.trim(),
        storageType: 'GENERIC',
        // dedicatedTableName: tableName,
        description: formData.businessName.trim() + ' - 动态业务',
        status: 1
      })
      message.success('业务类型配置创建成功')
    } catch (error: any) {
      console.error('创建业务类型配置失败:', error)
      message.warning('业务类型配置创建失败: ' + (error?.msg || error?.message || '未知错误'))
      // 不阻止后续流程，继续执行
    }

    // 4. 刷新菜单并跳转
    message.success('菜单创建成功，正在刷新菜单...')
    
    // 删除菜单缓存
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
    wsCache.delete(CACHE_KEY.USER)
    
    // 重新获取用户信息（会更新菜单）
    await userStore.setUserInfoAction()
    
    // 等待一小段时间，确保数据更新完成
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // 重新生成路由
    await permissionStore.generateRoutes()
    
    // 等待 Vue 更新完成
    await nextTick()
    
    // 动态添加路由
    const routes = permissionStore.getAddRouters
    routes.forEach((route) => {
      router.addRoute(route as any)
    })
    
    // 再次等待，确保路由注册完成
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 构建完整的路径
    // 父菜单路径是 /dynamicBusiness，子菜单 path 是 dynamicBusiness1?query=1
    // 在路由生成时，query 会被解析到 meta.query，path 只保留 dynamicBusiness1
    // 最终完整路径应该是 /dynamicBusiness/dynamicBusiness1，query 作为参数传递
    const fullPath = `/dynamicBusiness/${menuPathWithoutQuery}`
    const queryParams = { query: dictValue }
    
    // 调试：打印所有路由
    console.log('所有已注册的路由:', router.getRoutes().map(r => ({ path: r.path, name: r.name })))
    console.log('准备跳转到:', fullPath, '参数:', queryParams)
    
    // 跳转到新创建的菜单
    message.success('业务创建成功，正在跳转...')
    
    // 先尝试跳转，如果失败则刷新页面
    try {
      await router.push({
        path: fullPath,
        query: queryParams
      })
    } catch (err: any) {
      console.error('路由跳转失败:', err)
      // 检查路由是否已经注册
      const allRoutes = router.getRoutes()
      const targetRoute = allRoutes.find(r => {
        const routePath = typeof r.path === 'string' ? r.path : ''
        return routePath.includes(menuPathWithoutQuery) || routePath === fullPath
      })
      
      console.log('查找路由结果:', targetRoute ? '找到' : '未找到')
      if (!targetRoute) {
        message.warning('路由未找到，正在刷新页面...')
        setTimeout(() => {
          location.reload()
        }, 1500)
      } else {
        // 路由存在，再次尝试跳转
        setTimeout(async () => {
          try {
            await router.push({
              path: fullPath,
              query: queryParams
            })
          } catch (e) {
            console.error('二次跳转失败:', e)
            message.warning('跳转失败，正在刷新页面...')
            setTimeout(() => {
              location.reload()
            }, 1000)
          }
        }, 500)
      }
    }
  } catch (error: any) {
    console.error('创建业务失败:', error)
    message.error(error?.msg || '创建业务失败，请重试')
  } finally {
    submitLoading.value = false
  }
}

// 定义事件
const emit = defineEmits<{
  cancel: []
  next: [formData: typeof formData]
}>()
</script>

<style lang="scss" scoped>
.create-business-container {
  width: 100%;
  min-height: 100vh;
  padding: 20px;
  background-color: #fff;
}

.create-business-content {
  max-width: 1200px;
  // margin: 0 auto;
  padding: 40px;
  // border: 2px dashed #d9d9d9;
  border-radius: 8px;
  background-color: #fff;

  .title {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 30px;
    color: #333;
  }

  .form-item {
    margin-bottom: 30px;

    .label {
      display: inline-block;
      font-size: 14px;
      color: #333;
      margin-bottom: 10px;
      margin-right: 10px;
    }

    .business-name-input {
      display: inline-block;
      width: 400px;
    }

    .question-label {
      font-size: 14px;
      color: #333;
      margin-bottom: 20px;
    }

    .radio-options {
      display: flex;
      gap: 30px;
      align-items: flex-start;

      .radio-option-item {
        flex: 1;
        padding: 20px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        background-color: #fafafa;
        transition: all 0.3s;
        cursor: pointer;
        user-select: none;

        &:hover {
          border-color: #409eff;
          box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
        }

        &.active {
          border-color: #409eff;
          background-color: #ecf5ff;
        }

        .radio-btn {
          margin-bottom: 10px;
          
          :deep(.el-radio__label) {
            font-size: 14px;
            color: #333;
          }

          .radio-text {
            font-weight: 500;
          }
        }

        .example-text {
          font-size: 12px;
          color: #666;
          margin-top: 8px;
          line-height: 1.6;
        }

        .code-image-slot {
          margin-top: 15px;
          min-height: 100px;
          // 可以根据需要调整高度和样式
        }
      }
    }
  }

  .footer-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 40px;
    padding-top: 20px;
    border-top: 1px solid #e0e0e0;
  }
}
</style>

