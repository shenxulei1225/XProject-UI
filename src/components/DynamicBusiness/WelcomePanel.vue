<template>
  <div class="welcome-panel">
    <div class="welcome-icon">{{ icon }}</div>
    <div class="welcome-title">{{ title }}</div>
    <div v-if="subtitle" class="welcome-subtitle">{{ subtitle }}</div>
    <div class="welcome-hint">{{ hint }}</div>
    <template v-if="actions.length > 0">
      <ul class="welcome-actions">
        <li v-for="(action, index) in actions" :key="index">{{ action }}</li>
      </ul>
    </template>
    <el-divider />
    <div class="welcome-tips">
      <div class="tip-title">💡 使用提示：</div>
      <ul class="tip-list">
        <li v-for="(tip, index) in tips" :key="index">{{ tip }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  icon: string
  title: string
  subtitle?: string
  hint: string
  actions?: string[]
  tips: string[]
}>()

withDefaults(defineProps<{
  icon: string
  title: string
  subtitle?: string
  hint: string
  actions?: string[]
  tips: string[]
}>(), {
  actions: () => []
})
</script>

<style scoped>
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
</style>
