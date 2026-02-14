<template>
  <el-dialog
    v-model="dialogVisible"
    width="90%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    fullscreen
  >
    <template #header>
      <div class="dialog-header">
        <el-button
          type="primary"
          :icon="ArrowLeft"
          @click="handleBack"
        >
          返回
        </el-button>
        <span class="dialog-title">配置页面模板</span>
      </div>
    </template>
    <div class="configurator-layout">
      <!-- 左侧：配置表单 -->
      <div class="config-panel">
        <el-skeleton v-if="initializing" :rows="10" animated />
        <ConfigForm
          v-else
          v-model="formData"
          :errors="errorsObj"
          :exclude-menu-id="props.menuId || null"
        />
      </div>

      <!-- 右侧：实时预览 -->
      <div class="preview-panel">
        <el-skeleton v-if="initializing" :rows="8" animated />
        <TemplatePreview v-else :preview="preview" />
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" :loading="applying" @click="handleApply">
          应用模板
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ArrowLeft } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ConfigForm from './ConfigForm.vue';
import TemplatePreview from './TemplatePreview.vue';
import { useTemplatePreview, type ConfigFormData } from '../hooks/useTemplatePreview';
import { useConfigValidator } from '../hooks/useConfigValidator';
import { useConfigGenerator } from '../hooks/useConfigGenerator';
import { useCategorySystem } from '../hooks/useCategorySystem';
import { ErrorHandler } from '../utils/errorHandler';
import { applyTemplate } from '@/api/system/pageTemplate';
import type { PageTemplate } from '@/api/system/pageTemplate/types';
import { CACHE_KEY, useCache } from '@/hooks/web/useCache';
import { usePermissionStoreWithOut } from '@/store/modules/permission';
import { useUserStoreWithOut } from '@/store/modules/user';
import type { PageConfig } from '../hooks/useConfigGenerator';

/**
 * 从已有页面复用的视图配置（中间步骤产物）
 */
interface ExistingViewConfig {
  id: string;
  menuId: number;
  pageName: string;
  viewName: string;
  businessType: string;
  leftTreeBusinessType?: string;
  rightContentBusinessType?: string; // 新增：右侧内容业务类型
  pattern: 'A' | 'B' | 'C' | 'D';
  categorySystemName?: string;
  topLevelCategoryId?: number | string | null;
  fields?: string[];
}

/**
 * 组件属性
 */
interface Props {
  visible: boolean;
  template: PageTemplate | null;
  menuId?: number;
  parentMenuId?: number | null;
  businessType?: string;
  configId?: number | null;
  /** 从“选择已有视图”步骤传入的初始视图列表（仅创建模式使用） */
  initialViews?: ExistingViewConfig[] | null;
}

/**
 * 组件事件
 */
interface Emits {
  (e: 'update:visible', value: boolean): void;
  (e: 'success', data: { menuId: number; path: string; continue?: boolean }): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 路由和菜单刷新相关
const router = useRouter();
const route = useRoute();
const { wsCache } = useCache();
const permissionStore = usePermissionStoreWithOut();
const userStore = useUserStoreWithOut();

// 对话框显示状态
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value),
});

// 表单数据
const formData = ref<ConfigFormData>({
  pageName: '',
  businessType: '',
  pageIcon: '',
  parentMenuId: null,
  tabs: [],
  fields: [],
});

// 应用状态
const applying = ref(false);

// 初始化状态
const initializing = ref(false);

// 使用 Hooks
const { validate, clearErrors, clearError, validatePageName, validateTabs, validateFields, getErrorsObject, errors } = useConfigValidator(formData);
const { preview } = useTemplatePreview(formData);
const { generatePageConfig, validatePageConfig } = useConfigGenerator();
const { ensureTopLevelCategories } = useCategorySystem();

// 获取错误对象（兼容旧接口）
const errorsObj = computed(() => getErrorsObject());

/**
 * 初始化表单数据
 * 
 * 统一处理创建模式和编辑模式的初始化逻辑
 */
const initFormData = async () => {
  console.log('[TemplateConfigurator] initFormData called');
  
  initializing.value = true;
  
  try {
    // 判断模式并初始化
    if (props.configId) {
      // 编辑模式：从配置ID加载现有配置
      await loadExistingConfig();
    } else if (props.template) {
      // 创建模式：从模板初始化
      await initFromTemplate();
    } else {
      // 等待模板加载
      await new Promise(resolve => setTimeout(resolve, 300));
      if (props.template) {
        await initFromTemplate();
      }
    }
  } finally {
    initializing.value = false;
  }
};

/**
 * 从模板初始化表单数据（创建模式）
 */
const initFromTemplate = async () => {
  if (!props.template) {
    return;
  }

  const config = props.template.config;
  console.log('[TemplateConfigurator] 从模板初始化配置:', config);

  // 如果有从中间步骤传入的 initialViews，则优先按这些视图初始化 Tab
  const reusedViews = props.initialViews && props.initialViews.length > 0
    ? props.initialViews
    : null;

  if (reusedViews) {
    console.log('[TemplateConfigurator] 使用 initialViews 作为初始视图:', reusedViews);
    formData.value = {
      pageName: config.pageName || '',
      businessType: props.businessType || config.businessType || '',
      pageIcon: (props.template as any)?.pageIcon || config.pageIcon || '',
      parentMenuId: props.parentMenuId || null,
      tabs: reusedViews.map((view, index) => {
        const tabId = view.id || ('tab-' + index);
        console.log('[TemplateConfigurator] 创建复用 Tab:', {
          tabId,
          viewName: view.viewName,
          pattern: view.pattern,
        });
        return {
          id: tabId,
          name: view.viewName || '',
          pattern: view.pattern || 'A',
          leftTreeBusinessType: view.leftTreeBusinessType || view.businessType,
          rightContentBusinessType: view.rightContentBusinessType || view.businessType, // 新增：优先使用视图配置的，否则使用来源业务的
          displayOrder: index,
        };
      }),
      // 字段优先使用第一个复用视图的字段；没有则退回模板字段
      fields:
        reusedViews[0]?.fields && reusedViews[0].fields.length > 0
          ? reusedViews[0].fields
          : (config.views?.[0]?.fields || config.fields || []),
    };
  } else {
    formData.value = {
      pageName: config.pageName || '',
      businessType: props.businessType || config.businessType || '',
      pageIcon: (props.template as any)?.pageIcon || config.pageIcon || '',
      parentMenuId: props.parentMenuId || null,
      tabs:
        config.views?.map((view: any, index: number) => {
          const tabId = view.id || ('tab-' + index);
          console.log('[TemplateConfigurator] 创建 Tab:', { tabId, viewName: view.name });
          return {
            id: tabId,
            name: view.name || '',
            pattern: view.pattern || 'A',
            leftTreeBusinessType: view.leftTreeBusinessType,
            rightContentBusinessType: view.rightContentBusinessType, // 新增：支持从已有配置加载
            displayOrder: view.displayOrder ?? index,
            defaultDisplayFields: (view as any).defaultDisplayFields || undefined, // 支持从已有配置加载默认显示字段
            aliasOption: Array.isArray((view as any).aliasOption) ? (view as any).aliasOption : [], // 支持从已有配置加载字段别名
          };
        }) || [],
      fields: config.views?.[0]?.fields || config.fields || [],
    };
  }

  console.log('[TemplateConfigurator] 表单数据初始化完成:', formData.value);
  clearErrors();
};

/**
 * 加载现有配置（编辑模式）
 */
const loadExistingConfig = async () => {
  try {
    const { PageConfigApi } = await import('@/api/system/pageConfig');
    const config = await PageConfigApi.getPageConfig(props.configId!);
    
    console.log('[TemplateConfigurator] 加载现有配置:', config);
    
    const configData = config.config || {};
    
    // 将配置数据转换为表单数据格式（icon 在接口根级）
    formData.value = {
      pageName: configData.pageName || '',
      businessType: props.businessType || configData.businessType || '',
      pageIcon: config.icon ?? '',
      tabs: (configData.views || []).map((view: any, index: number) => {
        return {
          id: view.id || ('tab-' + index),
          name: view.name || '',
          pattern: view.pattern || 'A',
          leftTreeBusinessType: view.leftTreeBusinessType || '',
          rightContentBusinessType: view.rightContentBusinessType || '',
          defaultDisplayFields: view.defaultDisplayFields || [],
          displayOrder: view.displayOrder ?? index,
          aliasOption: Array.isArray(view.aliasOption) ? view.aliasOption : [],
        };
      }),
      fields: configData.fields || [],
    };
    
    console.log('[TemplateConfigurator] 表单数据已加载:', formData.value);
    clearErrors();
  } catch (error: any) {
    console.error('[TemplateConfigurator] 加载配置失败:', error);
    throw error;
  }
};

/**
 * 处理返回
 */
const handleBack = () => {
  dialogVisible.value = false;
  clearErrors();
  
  // 根据来源参数返回对应的页面
  const fromParam = route.query.from;
  if (fromParam === 'pages') {
    // 从 pages 页面来的，返回 pages 页面
    const businessCode = route.query.businessCode as string;
    if (businessCode) {
      router.push('/dynamicBusiness/' + businessCode + '/pages');
    } else {
      router.push('/dynamicBusiness/portal');
    }
  } else {
    // 默认返回门户页面
    router.push('/dynamicBusiness/portal');
  }
};

/**
 * 处理取消
 */
const handleCancel = () => {
  dialogVisible.value = false;
  clearErrors();
};

// 分类体系相关函数已提取到 useCategorySystem hook
// 请使用 hook 中的 ensureTopLevelCategories 函数

/**
 * 统一错误处理
 * 
 * @param error 错误对象
 * @param context 错误上下文
 */
const handleError = (error: any, context: string) => {
  console.error('[TemplateConfigurator] ' + context + ':', {
    error,
    errorType: typeof error,
    errorMessage: error?.message,
    errorResponse: error?.response,
    errorData: error?.data,
    errorCode: error?.code,
    errorStatus: error?.response?.status,
    errorStatusText: error?.response?.statusText,
    errorResponseData: error?.response?.data,
    errorStack: error?.stack,
    backendError: error?.backendError,
    originalError: error?.originalError
  });
  
  // 如果是 HTTP 错误，尝试提取后端返回的具体错误信息
  if (error?.response?.data) {
    const backendError = error.response.data;
    console.error('[TemplateConfigurator] 📋 后端错误详情:', {
      code: backendError.code,
      msg: backendError.msg,
      data: backendError.data,
      fullResponse: backendError
    });
    
    // 如果有后端错误信息，创建一个增强的错误对象
    if (backendError.msg) {
      const enhancedError = {
        ...error,
        message: backendError.msg,
        backendMessage: backendError.msg,
        backendCode: backendError.code
      };
      ErrorHandler.handle(enhancedError, 'template-apply-failed');
      return;
    }
  }
  
  // 如果有 backendError（从 applyTemplateToBackend 传递的）
  if (error?.backendError) {
    console.error('[TemplateConfigurator] 📋 后端错误（已增强）:', error.backendError);
    ErrorHandler.handle(error, 'template-apply-failed');
    return;
  }
  
  ErrorHandler.handle(error, 'template-apply-failed');
};

/**
 * 验证表单
 * 
 * @returns 验证是否通过
 */
const validateForm = async (): Promise<boolean> => {
  const valid = await validate();
  console.log('[TemplateConfigurator] 表单验证结果:', valid, {
    errors: errors.value,
    errorsCount: errors.value.length
  });
  
  if (!valid) {
    // 收集所有错误信息
    const errorMessages: string[] = [];
    const errorMap = new Map<string, string[]>();
    
    errors.value.forEach(error => {
      const fieldName = error.field;
      if (!errorMap.has(fieldName)) {
        errorMap.set(fieldName, []);
      }
      errorMap.get(fieldName)!.push(error.message);
    });
    
    // 按字段分组显示错误
    errorMap.forEach((messages, fieldName) => {
      const fieldLabel = getFieldLabel(fieldName);
      const uniqueMessages = Array.from(new Set(messages));
      uniqueMessages.forEach(msg => {
        errorMessages.push(fieldLabel + ': ' + msg);
      });
    });
    
    // 显示详细的错误提示
    if (errorMessages.length > 0) {
      // 构建错误列表 HTML
      const errorListItems = errorMessages.map(msg => {
        // 转义 HTML 特殊字符，防止 XSS
        const escapedMsg = msg
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
        return '<li style="margin-bottom: 5px;">' + escapedMsg + '</li>';
      }).join('');
      
      // 使用 ElMessageBox 显示错误列表（支持多行）
      const errorHtml = '<div style="text-align: left; line-height: 1.8;">' +
        '<p style="margin-bottom: 10px; font-weight: bold; color: #f56c6c;">请修正以下错误：</p>' +
        '<ul style="margin: 0; padding-left: 20px;">' +
        errorListItems +
        '</ul>' +
        '</div>';
      
      await ElMessageBox.alert(
        errorHtml,
        '配置验证失败',
        {
          type: 'error',
          dangerouslyUseHTMLString: true,
          confirmButtonText: '我知道了',
          customClass: 'validation-error-dialog'
        }
      ).catch(() => {
        // 用户点击确认后关闭对话框
      });
      
      // 同时使用 ElMessage 显示简要提示
      const errorCount = errorMessages.length;
      ElMessage.error({
        message: '配置验证失败，共发现 ' + errorCount + ' 个错误，请查看详细提示',
        duration: 5000,
        showClose: true
      });
    } else {
      // 如果没有具体错误信息，显示通用错误
      ErrorHandler.handle(
        new Error('配置验证失败，请检查所有字段'),
        'config-validation-failed'
      );
    }
    
    return false;
  }
  return true;
};

/**
 * 获取字段的中文标签
 */
const getFieldLabel = (fieldName: string): string => {
  const labelMap: Record<string, string> = {
    'pageName': '页面名称',
    'businessType': '数据业务类型',
    'tabs': 'Tab列表',
    'fields': '显示字段'
  };
  
  // 处理嵌套字段，如 tabs[0].name
  if (fieldName.startsWith('tabs[')) {
    const match = fieldName.match(/tabs\[(\d+)\]\.(\w+)/);
    if (match) {
      const index = parseInt(match[1]) + 1;
      const subField = match[2];
      const subFieldLabel: Record<string, string> = {
        'name': 'Tab名称',
        'pattern': '架构模式'
      };
      const subFieldLabelText = subFieldLabel[subField] || subField;
      const result = 'Tab ' + index + ' - ' + subFieldLabelText;
      return result;
    }
    return 'Tab配置';
  }
  
  return labelMap[fieldName] || fieldName;
};

/**
 * 生成并验证配置
 * 
 * @returns 生成的页面配置，如果失败返回 null
 */
const generateAndValidateConfig = (): PageConfig | null => {
  // 生成配置
  const pageConfig = generatePageConfig(formData.value, props.menuId);
  if (!pageConfig) {
    ErrorHandler.showSimpleError('生成配置失败，请检查配置');
    return null;
  }

  // 如果存在从已有页面复用的 initialViews，则在生成的视图配置上补齐分类体系信息
  if (props.initialViews && props.initialViews.length > 0) {
    const viewById = new Map<string, ExistingViewConfig>();
    const viewByName = new Map<string, ExistingViewConfig>();
    props.initialViews.forEach((v) => {
      if (v.id) {
        viewById.set(String(v.id), v);
      }
      if (v.viewName) {
        viewByName.set(v.viewName, v);
      }
    });

    pageConfig.views.forEach((view) => {
      const fromId = viewById.get(String(view.id));
      const fromName = viewByName.get(view.name);
      const source = fromId || fromName;
      if (source) {
        (view as any).topLevelCategoryId = source.topLevelCategoryId ?? (view as any).topLevelCategoryId;
        (view as any).categorySystemName = source.categorySystemName ?? (view as any).categorySystemName;
        // 复用视图的右侧业务对象配置：如果来源视图有配置，则使用来源视图的配置
        if (source.rightContentBusinessType) {
          (view as any).rightContentBusinessType = source.rightContentBusinessType;
        }
        // 复用视图字段配置：如果生成的视图未设置 fields，则使用来源视图字段
        if ((!view.fields || view.fields.length === 0) && source.fields && source.fields.length > 0) {
          view.fields = source.fields.slice();
        }
        // 复用视图默认显示字段配置：如果来源视图有配置，则使用来源视图的配置
        if ((source as any).defaultDisplayFields && Array.isArray((source as any).defaultDisplayFields)) {
          (view as any).defaultDisplayFields = (source as any).defaultDisplayFields.slice();
        }
      }
    });

    console.log('[TemplateConfigurator] 已根据 initialViews 补齐视图分类体系信息:', {
      views: pageConfig.views.map(v => ({
        id: v.id,
        name: v.name,
        topLevelCategoryId: (v as any).topLevelCategoryId,
        categorySystemName: (v as any).categorySystemName
      }))
    });
  }

  // 验证生成的配置
  try {
    const isValid = validatePageConfig(pageConfig);
    if (!isValid) {
      ErrorHandler.showSimpleError('配置验证失败，请检查配置');
      return null;
    }
  } catch (error: any) {
    console.error('[TemplateConfigurator] 配置验证错误详情:', {
      error,
      errorMessage: error?.message || '配置验证失败，请检查配置'
    });
    ErrorHandler.handle(error, 'config-validation-failed');
    return null;
  }

  return pageConfig;
};

/**
 * 应用模板到后端
 * 
 * @param pageConfig 页面配置（包含已设置 topLevelCategoryId 的 views）
 * @returns API 响应
 */
const applyTemplateToBackend = async (pageConfig: PageConfig) => {
  applying.value = true;

  // 判断是否为编辑模式
  const isEditMode = !!(props.configId && props.menuId);
  
  // 编辑模式：使用现有的 menuId；创建模式：使用 0 表示自动创建菜单
  const menuId = isEditMode ? props.menuId! : 0;
  
  // ⚠️ 重要：从 pageConfig.views 构建 tabs，确保包含 topLevelCategoryId、categorySystemName 和 rightContentBusinessType
  // 因为 ensureTopLevelCategories 修改的是 pageConfig.views，而不是 formData.value.tabs
  const tabs = pageConfig.views.map(view => ({
    id: view.id,
    name: view.name,
    pattern: view.pattern,
    leftTreeBusinessType: view.leftTreeBusinessType,
    rightContentBusinessType: view.rightContentBusinessType|| pageConfig.businessType , // 新增：右侧内容业务类型--（(1.27晚，whq注释,加了个businessType，是为了能够在绑定关联数据时，将这些右侧数据为绑定业务的分类视角收集起来，不然左侧分类没法选）
    displayOrder: view.displayOrder,
    // ✅ 关键：包含 topLevelCategoryId 和 categorySystemName
    topLevelCategoryId: view.topLevelCategoryId,
    categorySystemName: view.categorySystemName,
    defaultDisplayFields: view.defaultDisplayFields || undefined, // 包含默认显示字段配置
    aliasOption: Array.isArray((view as any).aliasOption) ? (view as any).aliasOption : undefined // 列别名配置
  }));
  
  // ⚠️ 重要：完全使用 pageConfig 中的值，不使用 formData，确保使用经过验证和处理后的配置
  // fields 从 pageConfig.views[0].fields 获取（所有视图共享相同的字段列表）
  // parentMenuId 优先使用表单中的值，如果没有则使用 props 中的值
  const fields = pageConfig.views[0]?.fields || []
  const finalFields = (fields && fields.length > 0)
    ? fields
    : (formData.value.fields || [])

  const requestData: any = {
    menuId: menuId,
    parentMenuId: formData.value.parentMenuId || props.parentMenuId || undefined,
    templateId: props.template?.templateId || '',
    pageName: pageConfig.pageName, // ✅ 使用 pageConfig.pageName
    businessType: pageConfig.businessType, // ✅ 使用 pageConfig.businessType
    pageIcon: formData.value.pageIcon || undefined, // 可选页面图标
    tabs: tabs, // ✅ 已使用 pageConfig.views 构建
  }
  
  // 只有当 fields 不为空时才添加到请求数据中
  // 后端验证：如果提供了 fields 数组，它不能为空
  // 所以如果 fields 为空，就不发送这个字段
  if (finalFields && finalFields.length > 0) {
    requestData.fields = finalFields
  }
  
  console.log('[applyTemplateToBackend] 📤 准备发送请求到后端:', {
    isEditMode,
    configId: props.configId,
    menuId,
    parentMenuId: props.parentMenuId,
    requestData: {
      ...requestData,
      businessType: requestData.businessType, // 重点：确保 businessType 正确传递
      tabs: tabs.map(t => ({
        id: t.id,
        name: t.name,
        pattern: t.pattern,
        leftTreeBusinessType: t.leftTreeBusinessType,
        rightContentBusinessType: t.rightContentBusinessType, // 新增
        displayOrder: t.displayOrder,
        topLevelCategoryId: t.topLevelCategoryId,
        categorySystemName: t.categorySystemName,
        defaultDisplayFields: t.defaultDisplayFields // 新增：默认显示字段
      })),
      fieldsCount: requestData.fields?.length || 0
    },
    apiUrl: '/system/page-config/apply-template',
    businessTypeCheck: {
      pageConfigBusinessType: pageConfig.businessType,
      requestDataBusinessType: requestData.businessType,
      usingPageConfig: pageConfig.businessType === requestData.businessType,
      note: '✅ 完全使用 pageConfig 中的值，不再依赖 formData'
    }
  });
  
  try {
    console.log('[applyTemplateToBackend] 📡 发起 API 请求...');
    const response = await applyTemplate(requestData);
    
    console.log('[applyTemplateToBackend] ✅ API 请求成功:', {
      responseType: typeof response,
      hasData: !!response?.data,
      responseKeys: response ? Object.keys(response) : [],
      responseData: response?.data,
      menuId: response.data?.menuId,
      menuCreated: response.data?.menuCreated,
      menuPath: response.data?.menuPath,
      fullResponse: response
    });
    
    return response;
  } catch (error: any) {
    console.error('[applyTemplateToBackend] ❌ API 请求失败 - 详细错误信息:', {
      error,
      errorType: typeof error,
      errorConstructor: error?.constructor?.name,
      errorMessage: error?.message,
      errorName: error?.name,
      errorCode: error?.code,
      errorStack: error?.stack,
      // HTTP 错误相关
      hasResponse: !!error?.response,
      errorResponse: error?.response,
      errorStatus: error?.response?.status,
      errorStatusText: error?.response?.statusText,
      errorHeaders: error?.response?.headers,
      errorResponseData: error?.response?.data,
      // 后端错误详情
      backendErrorCode: error?.response?.data?.code,
      backendErrorMessage: error?.response?.data?.msg,
      backendErrorData: error?.response?.data?.data,
      // 请求信息
      requestData: {
        ...requestData,
        tabsCount: tabs.length,
        tabsSummary: tabs.map(t => ({
          id: t.id,
          name: t.name,
          pattern: t.pattern,
          leftTreeBusinessType: t.leftTreeBusinessType,
          rightContentBusinessType: t.rightContentBusinessType, // 新增
          hasTopLevelCategoryId: !!t.topLevelCategoryId,
          topLevelCategoryId: t.topLevelCategoryId
        }))
      }
    });
    
    // 如果有后端返回的错误信息，在错误消息中包含它
    const backendMsg = error?.response?.data?.msg
    const backendCode = error?.response?.data?.code
    const errorStatus = error?.response?.status
    
    if (backendMsg) {
      console.error('[applyTemplateToBackend] 后端错误消息:', {
        code: backendCode,
        msg: backendMsg,
        status: errorStatus,
        fullResponse: error?.response?.data
      })
      // 创建一个包含后端错误信息的新错误
      const enhancedError = new Error(backendMsg)
      ;(enhancedError as any).originalError = error
      ;(enhancedError as any).backendError = error.response.data
      ;(enhancedError as any).backendCode = backendCode
      throw enhancedError
    }
    
    // 重新抛出原始错误
    throw error;
  }
};

/**
 * 刷新菜单和路由
 * 
 * 当创建新菜单时，需要：
 * 1. 清除菜单缓存
 * 2. 重新获取用户信息（包含菜单数据）
 * 3. 等待后端数据同步
 * 4. 重新生成路由
 * 5. 动态添加路由到 Vue Router
 */
const refreshMenuAndRoutes = async (): Promise<void> => {
  try {
    console.log('[TemplateConfigurator] 开始刷新菜单和路由...');
    
    // 步骤1: 删除菜单缓存
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS);
    wsCache.delete(CACHE_KEY.USER);
    
    // 步骤2: 重新获取用户信息（会更新菜单）
    await userStore.setUserInfoAction();
    
    // 步骤3: 等待后端数据同步完成（确保新创建的菜单已经同步到后端）
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 步骤4: 验证菜单数据是否包含新创建的菜单
    const roleRouters = wsCache.get(CACHE_KEY.ROLE_ROUTERS);
    if (!roleRouters || !Array.isArray(roleRouters)) {
      console.warn('[TemplateConfigurator] 菜单数据未找到，等待后重试...');
      await new Promise(resolve => setTimeout(resolve, 500));
      await userStore.setUserInfoAction();
    }
    
    // 步骤5: 重新生成路由
    await permissionStore.generateRoutes();
    
    // 步骤6: 等待 Vue 更新完成
    await nextTick();
    
    // 步骤7: 动态添加路由
    const routes = permissionStore.getAddRouters;
    routes.forEach((route) => {
      router.addRoute(route as any);
    });
    
    // 步骤8: 等待路由注册完成
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 300));
    
    console.log('[TemplateConfigurator] 菜单和路由刷新完成');
  } catch (error: any) {
    console.warn('[TemplateConfigurator] 刷新菜单和路由时出错:', error);
    // 即使刷新失败，也继续执行后续流程
  }
};

/**
 * 询问用户是否继续添加页面或进入新页面
 * 
 * @param menuPath 菜单路径
 * @param menuId 菜单ID
 */
const askUserContinueOrNavigate = async (menuPath: string, menuId: number): Promise<void> => {
  const confirmMessage = '页面创建成功！菜单路径: ' + menuPath + '\n\n是否继续添加新页面？';
  
  try {
    await ElMessageBox.confirm(
      confirmMessage,
      '创建成功',
      {
        confirmButtonText: '继续添加',
        cancelButtonText: '进入新页面',
        type: 'success',
        distinguishCancelAndClose: true,
      }
    );
    // 用户选择继续添加
    emit('success', {
      menuId,
      path: menuPath,
      continue: true,
    });
  } catch (action) {
    // 用户选择进入新页面或关闭
    // 如果路径不是以 /dynamicBusiness 开头，添加前缀
    // let path = menuPath
    // if (!path.startsWith('/dynamicBusiness')) {
    //   if (path.startsWith('/')) {
    //     path = '/dynamicBusiness' + path
    //   } else {
    //     path = '/dynamicBusiness/' + path
    //   }
    // }
    router.push(menuPath);
  }
};

/**
 * 处理应用模板的结果
 * 
 * @param response API 响应
 */
const handleApplyResult = async (response: any): Promise<void> => {
  if (response.data.menuCreated) {
    // 创建了新菜单：刷新菜单和路由
    await refreshMenuAndRoutes();
    
    // 询问用户是否继续添加
    await askUserContinueOrNavigate(
      response.data.menuPath || '',
      response.data.menuId
    );
  } else {
    // 更新现有配置（含图标等）：刷新菜单和路由，使左侧菜单图标等即时更新
    await refreshMenuAndRoutes();
    ErrorHandler.showSuccess('页面配置更新成功！');
    emit('success', {
      menuId: response.data.menuId,
      path: response.data.menuPath || '',
      continue: false,
    });
  }
};

/**
 * 处理应用模板（重构版）
 * 
 * 流程：
 * 1. 验证表单
 * 2. 生成并验证配置
 * 3. 确保分类体系
 * 4. 应用模板到后端
 * 5. 处理结果
 */
const handleApply = async () => {
  console.log('[handleApply] 🚀 开始应用模板流程:', {
    timestamp: new Date().toISOString(),
    props: {
      menuId: props.menuId,
      configId: props.configId,
      parentMenuId: props.parentMenuId,
      businessType: props.businessType,
      templateId: props.template?.templateId
    },
    note: '将使用 pageConfig 中的值，不再依赖 formData'
  });

  try {
    // 步骤1: 验证表单
    console.log('[handleApply] 📋 步骤1: 开始验证表单');
    if (!await validateForm()) {
      console.log('[handleApply] ❌ 步骤1: 表单验证失败，终止流程');
      return;
    }
    console.log('[handleApply] ✅ 步骤1: 表单验证通过');

    // 步骤2: 生成并验证配置
    console.log('[handleApply] 📋 步骤2: 开始生成并验证配置');
    const pageConfig = generateAndValidateConfig();
    if (!pageConfig) {
      console.log('[handleApply] ❌ 步骤2: 配置生成或验证失败，终止流程');
      return;
    }
    console.log('[handleApply] ✅ 步骤2: 配置生成并验证完成:', {
      pageName: pageConfig.pageName,
      businessType: pageConfig.businessType,
      viewsCount: pageConfig.views.length,
      views: pageConfig.views.map(v => ({
        id: v.id,
        name: v.name,
        pattern: v.pattern,
        topLevelCategoryId: v.topLevelCategoryId,
        categorySystemName: v.categorySystemName
      }))
    });

    // 步骤3: 确保分类体系
    console.log('[handleApply] 📋 步骤3: 开始确保分类体系');
    // ✅ 使用 pageConfig.businessType，而不是 formData.value.businessType
    // ✅ 编辑模式时传递 menuId，用于排除当前页面的分类
    // 目前 ensureTopLevelCategories 仅接受 pageConfig 和 businessTypeCode 两个参数
    await ensureTopLevelCategories(pageConfig, pageConfig.businessType);
    console.log('[handleApply] ✅ 步骤3: 分类体系确保完成，最终配置:', {
      views: pageConfig.views.map(v => ({
        id: v.id,
        name: v.name,
        pattern: v.pattern,
        topLevelCategoryId: v.topLevelCategoryId,
        categorySystemName: v.categorySystemName
      }))
    });

    // 步骤4: 应用模板到后端
    console.log('[handleApply] 📋 步骤4: 开始应用模板到后端');
    console.log('[handleApply] 📤 准备发送到后端的数据:', {
      pageConfig: {
        pageName: pageConfig.pageName,
        businessType: pageConfig.businessType,
        viewsCount: pageConfig.views.length,
        fieldsCount: pageConfig.views[0]?.fields?.length || 0
      },
      views: pageConfig.views.map(v => ({
        id: v.id,
        name: v.name,
        pattern: v.pattern,
        topLevelCategoryId: v.topLevelCategoryId,
        categorySystemName: v.categorySystemName,
        hasFields: !!v.fields && v.fields.length > 0
      })),
      note: '✅ 完全使用 pageConfig 中的值，不再依赖 formData'
    });
    const response = await applyTemplateToBackend(pageConfig);
    console.log('[handleApply] ✅ 步骤4: 模板应用完成:', {
      menuId: response.data.menuId,
      menuCreated: response.data.menuCreated,
      menuPath: response.data.menuPath
    });

    // 步骤5: 处理结果
    console.log('[handleApply] 📋 步骤5: 开始处理结果');
    await handleApplyResult(response);
    console.log('[handleApply] ✅ 步骤5: 结果处理完成');

    // 关闭对话框
    console.log('[handleApply] ✅ 所有步骤完成，关闭对话框');
    dialogVisible.value = false;
  } catch (error: any) {
    console.error('[handleApply] ❌ 应用模板流程失败:', {
      error: error?.message || error,
      errorDetails: error,
      errorStack: error?.stack
    });
    handleError(error, '应用模板失败');
  } finally {
    applying.value = false;
    console.log('[handleApply] 🏁 应用模板流程结束');
  }
};

// 监听表单变化并即时重新校验（针对选项 B：输入即重新校验）
watch(
  () => formData.value.pageName,
  async (newVal) => {
    if (newVal && errors.value.some(e => e.field === 'pageName')) {
      const pageNameErrors = await validatePageName();
      // 更新错误列表：移除旧的 pageName 错误，加入新的（如果有）
      errors.value = errors.value.filter(e => e.field !== 'pageName').concat(pageNameErrors);
    }
  }
);

watch(
  () => formData.value.tabs,
  async (newTabs) => {
    if (newTabs?.length > 0 && errors.value.some(e => e.field === 'tabs')) {
      const tabsErrors = await validateTabs();
      errors.value = errors.value.filter(e => e.field !== 'tabs').concat(tabsErrors);
    }
  },
  { deep: true }
);

// 监听模板变化，初始化表单
watch(
  () => props.template,
  () => {
    if (props.template && dialogVisible.value) {
      initFormData();
    }
  },
  { immediate: true }
);

// 监听配置ID变化，初始化表单（编辑模式）
watch(
  () => props.configId,
  () => {
    if (props.configId && dialogVisible.value) {
      initFormData();
    }
  },
  { immediate: true }
);

// 监听对话框打开，初始化表单
watch(dialogVisible, (newVal) => {
  if (newVal) {
    if (props.configId) {
      // 编辑模式：从配置ID加载
      initFormData();
    } else if (props.template) {
      // 创建模式：从模板初始化
      initFormData();
    }
  }
});
</script>

<style scoped lang="scss">
.configurator-layout {
  display: flex;
  gap: 24px;
  height: calc(100vh - 200px);
  min-height: 600px;

  .config-panel {
    flex: 1;
    overflow-y: auto;
    padding-right: 12px;

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-thumb {
      background-color: #dcdfe6;
      border-radius: 3px;

      &:hover {
        background-color: #c0c4cc;
      }
    }
  }

  .preview-panel {
    flex: 1;
    overflow: hidden;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.el-dialog__body) {
  padding: 20px;
}

:deep(.el-dialog__footer) {
  padding: 16px 20px;
  border-top: 1px solid #e4e7ed;
}

.dialog-header {
  display: flex;
  align-items: center;
  gap: 12px;

  .back-button {
    padding: 0;
    font-size: 14px;
    color: var(--el-text-color-primary);
    
    &:hover {
      color: var(--el-color-primary);
    }
  }

  .dialog-title {
    font-size: 18px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
}
</style>
