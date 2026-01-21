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
import ConfigForm from './ConfigForm.vue';
import TemplatePreview from './TemplatePreview.vue';
import { useTemplatePreview, type ConfigFormData } from '../hooks/useTemplatePreview';
import { useConfigValidator } from '../hooks/useConfigValidator';
import { useConfigGenerator } from '../hooks/useConfigGenerator';
import { ErrorHandler } from '../utils/errorHandler';
import { applyTemplate } from '@/api/system/pageTemplate';
import type { PageTemplate } from '@/api/system/pageTemplate/types';
import { CACHE_KEY, useCache } from '@/hooks/web/useCache';
import { usePermissionStoreWithOut } from '@/store/modules/permission';
import { useUserStoreWithOut } from '@/store/modules/user';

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
  tabs: [],
  fields: [],
});

// 应用状态
const applying = ref(false);

// 初始化状态
const initializing = ref(false);

// 使用 Hooks
const { validate, clearErrors, getErrorsObject } = useConfigValidator(formData);
const { preview } = useTemplatePreview(formData);
const { generatePageConfig, validatePageConfig } = useConfigGenerator();

// 获取错误对象（兼容旧接口）
const errorsObj = computed(() => getErrorsObject());

// Initializes form data from the template or existing config
const initFormData = async () => {
  console.log('[TemplateConfigurator] initFormData called');
  
  initializing.value = true;
  
  try {
    // 编辑模式：从配置ID加载现有配置
    if (props.configId) {
      await loadExistingConfig();
      return;
    }
    
    // 创建模式：从模板初始化
    if (!props.template) {
      await new Promise(resolve => setTimeout(resolve, 300));
      if (!props.template) {
        initializing.value = false;
        return;
      }
    }

    // Extract data from template configuration
    const config = props.template.config;
    console.log('[TemplateConfigurator] config:', config);

    formData.value = {
      pageName: config.pageName || '',
      businessType: props.businessType || config.businessType || '',
      tabs: config.views?.map((view: any, index: number) => {
        const tabId = view.id || `tab-${index}`;
        console.log('[TemplateConfigurator] Creating tab:', { tabId, viewName: view.name });
        return {
          id: tabId,
          name: view.name || '',
          pattern: view.pattern || 'A',
          leftTreeBusinessType: view.leftTreeBusinessType,
          displayOrder: view.displayOrder ?? index,
        };
      }) || [],
      fields: config.views?.[0]?.fields || config.fields || [],
    };

    console.log('[TemplateConfigurator] formData initialized:', formData.value);
    clearErrors();
  } finally {
    initializing.value = false;
  }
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
    
    // 将配置数据转换为表单数据格式
    formData.value = {
      pageName: configData.pageName || '',
      businessType: props.businessType || configData.businessType || '',
      tabs: (configData.views || []).map((view: any, index: number) => {
        return {
          id: view.id || `tab-${index}`,
          name: view.name || '',
          pattern: view.pattern || 'A',
          leftTreeBusinessType: view.leftTreeBusinessType || '',
          displayOrder: view.displayOrder ?? index,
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
      router.push(`/dynamicBusiness/${businessCode}/pages`);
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

/**
 * 处理应用模板（优化版）
 */
const handleApply = async () => {
  try {
    // 1. 验证表单
    const valid = await validate();
    console.log('[TemplateConfigurator] validate result:', valid);
    if (!valid) {
      ErrorHandler.handle(
        new Error('配置验证失败'),
        'config-validation-failed'
      );
      return;
    }

    // 2. 生成配置
    const pageConfig = generatePageConfig(formData.value, props.menuId);
    if (!pageConfig) {
      ErrorHandler.showSimpleError('生成配置失败，请检查配置');
      return;
    }

    // 3. 验证生成的配置
    if (!validatePageConfig(pageConfig)) {
      ErrorHandler.showSimpleError('配置验证失败，请检查配置');
      return;
    }

    // 4. 应用模板
    applying.value = true;

    // 判断是否为编辑模式
    const isEditMode = !!(props.configId && props.menuId);
    
    // 编辑模式：使用现有的 menuId；创建模式：使用 0 表示自动创建菜单
    const menuId = isEditMode ? props.menuId! : 0;
    
    console.log('[TemplateConfigurator] 应用模板 - 编辑模式:', isEditMode, 'configId:', props.configId, 'menuId:', menuId, 'parentMenuId:', props.parentMenuId);
    
    const response = await applyTemplate({
      menuId: menuId, // 编辑模式时使用现有 menuId，创建模式时使用 0 表示自动创建菜单
      parentMenuId: props.parentMenuId || undefined, // 父菜单ID，用于创建子菜单
      templateId: props.template?.templateId || '',
      pageName: formData.value.pageName,
      businessType: formData.value.businessType,
      tabs: formData.value.tabs,
      fields: formData.value.fields,
    });

    // 5. 如果创建了新菜单，刷新本地菜单
    if (response.data.menuCreated) {
      try {
        console.log('[TemplateConfigurator] 页面创建成功，开始刷新菜单...');
        
        // 删除菜单缓存
        wsCache.delete(CACHE_KEY.ROLE_ROUTERS);
        wsCache.delete(CACHE_KEY.USER);
        
        // 重新获取用户信息（会更新菜单）
        await userStore.setUserInfoAction();
        
        // 等待后端数据同步完成（确保新创建的菜单已经同步到后端）
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 验证菜单数据是否包含新创建的菜单
        const roleRouters = wsCache.get(CACHE_KEY.ROLE_ROUTERS);
        if (!roleRouters || !Array.isArray(roleRouters)) {
          console.warn('[TemplateConfigurator] 菜单数据未找到，等待后重试...');
          await new Promise(resolve => setTimeout(resolve, 500));
          await userStore.setUserInfoAction();
        }
        
        // 重新生成路由
        await permissionStore.generateRoutes();
        
        // 等待 Vue 更新完成
        await nextTick();
        
        // 动态添加路由
        const routes = permissionStore.getAddRouters;
        routes.forEach((route) => {
          router.addRoute(route as any);
        });
        
        // 等待路由注册完成
        await nextTick();
        await new Promise(resolve => setTimeout(resolve, 300));
        
        console.log('[TemplateConfigurator] 菜单刷新完成');
      } catch (error: any) {
        console.warn('[TemplateConfigurator] 刷新菜单时出错:', error);
        // 即使刷新菜单失败，也继续执行后续流程
      }
      
      // 使用 ElMessageBox 询问用户是否继续添加页面
      const { ElMessageBox } = await import('element-plus');
      const menuPath = response.data.menuPath || '';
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
          menuId: response.data.menuId,
          path: menuPath,
          continue: true,
        });
      } catch (action) {
        // 用户选择进入新页面或关闭

        router.push(menuPath);
        // emit('success', {
        //   menuId: response.data.menuId,
        //   path: menuPath,
        //   continue: false,
        // });
      }
    } else {
      ErrorHandler.showSuccess('页面配置更新成功！');
      emit('success', {
        menuId: response.data.menuId,
        path: response.data.menuPath || '',
        continue: false,
      });
    }

    // 6. 关闭对话框
    dialogVisible.value = false;
  } catch (error: any) {
    console.error('应用模板失败:', error);
    ErrorHandler.handle(error, 'template-apply-failed');
  } finally {
    applying.value = false;
  }
};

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
