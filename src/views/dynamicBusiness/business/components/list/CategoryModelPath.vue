<template>
  <div v-if="row.categoryToModelPaths && row.categoryToModelPaths.length > 0" style="color: #606266;">
    <div v-for="(path, index) in row.categoryToModelPaths" :key="index" style="margin-bottom: 4px;">
      <template v-if="path.includes(' > ')">
        <span>{{ path.split(' > ')[0] }}</span>
        <span style="margin: 0 4px;">></span>
        <el-tag type="primary" size="small" style="margin-left: 0;">
          <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
          {{ path.split(' > ')[1] }}
        </el-tag>
      </template>
      <template v-else>
        <el-tag type="primary" size="small">
          <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
          {{ path }}
        </el-tag>
      </template>
    </div>
  </div>
  <span v-else-if="row.categoryToModelPath" style="color: #606266;">
    <template v-if="row.categoryToModelPath.includes(' > ')">
      <span>{{ row.categoryToModelPath.split(' > ')[0] }}</span>
      <span style="margin: 0 4px;">></span>
      <el-tag type="primary" size="small" style="margin-left: 0;">
        <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
        {{ row.categoryToModelPath.split(' > ')[1] }}
      </el-tag>
    </template>
    <template v-else>
      <el-tag type="primary" size="small">
        <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
        {{ row.categoryToModelPath }}
      </el-tag>
    </template>
  </span>
  <span v-else style="color: #909399;">-</span>
</template>

<script setup lang="ts">
/**
 * 分类到模型路径显示组件
 */
defineProps<{
  row: any
}>()
</script>
