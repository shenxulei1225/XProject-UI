<template>
  <div class="template-preview">
    <div class="preview-header">
      <h3>实时预览</h3>
      <el-tag v-if="preview.businessType" type="info">
        业务类型: {{ preview.businessType }}
      </el-tag>
    </div>

    <div class="preview-content">
      <!-- 页面名称预览 -->
      <div class="preview-section">
        <div class="page-title">
          {{ preview.pageName || '页面名称' }}
        </div>
      </div>

      <!-- Tab 结构预览 -->
      <div class="preview-section">
        <div class="tabs-preview">
          <div
            v-for="(tab, index) in preview.tabs"
            :key="index"
            class="tab-item"
            :class="{ 'is-default': index === 0 }"
          >
            <span class="tab-name">{{ tab.name }}</span>
            <el-tag v-if="index === 0" size="small" type="success">默认</el-tag>
            <el-tag size="small" type="info">{{ tab.pattern }}</el-tag>
            <span v-if="tab.businessType" class="tab-business-type">
              ({{ tab.businessType }})
            </span>
          </div>
          <div v-if="preview.tabs.length === 0" class="empty-tabs">
            暂无 Tab 配置
          </div>
        </div>
      </div>

      <!-- 页面布局预览 -->
      <div class="preview-section">
        <div class="layout-preview">
          <div class="layout-left">
            <div class="tree-placeholder">
              <el-icon><FolderOpened /></el-icon>
              <span>分类树</span>
            </div>
          </div>
          <div class="layout-right">
            <div class="table-placeholder">
              <div class="table-header">
                <div
                  v-for="field in preview.fields"
                  :key="field"
                  class="table-column"
                >
                  {{ field }}
                </div>
                <div v-if="preview.fields.length === 0" class="empty-fields">
                  暂无字段配置
                </div>
              </div>
              <div class="table-body">
                <div class="table-row" v-for="i in 3" :key="i">
                  <div
                    v-for="field in preview.fields"
                    :key="field"
                    class="table-cell"
                  >
                    <div class="cell-placeholder"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { FolderOpened } from '@element-plus/icons-vue'

/**
 * 预览数据接口
 */
export interface PreviewData {
  pageName?: string
  businessType?: string
  tabs: Array<{
    name: string
    pattern: string
    businessType?: string
  }>
  fields: string[]
}

interface Props {
  preview: PreviewData
}

defineProps<Props>()
</script>

<style scoped lang="scss">
.template-preview {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
  border-radius: 4px;
  overflow: hidden;

  .preview-header {
    padding: 16px;
    background-color: #fff;
    border-bottom: 1px solid #e4e7ed;
    display: flex;
    justify-content: space-between;
    align-items: center;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: #303133;
    }
  }

  .preview-content {
    flex: 1;
    padding: 16px;
    overflow-y: auto;
  }

  .preview-section {
    margin-bottom: 16px;
    background-color: #fff;
    border-radius: 4px;
    padding: 16px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

    &:last-child {
      margin-bottom: 0;
    }
  }

  .page-title {
    font-size: 20px;
    font-weight: 500;
    color: #303133;
    text-align: center;
    padding: 8px 0;
  }

  .tabs-preview {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;

    .tab-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background-color: #f5f7fa;
      border: 1px solid #dcdfe6;
      border-radius: 4px;
      transition: all 0.3s;

      &.is-default {
        border-color: #67c23a;
        background-color: #f0f9ff;
      }

      .tab-name {
        font-size: 14px;
        color: #303133;
        font-weight: 500;
      }

      .tab-business-type {
        font-size: 12px;
        color: #909399;
      }
    }

    .empty-tabs {
      width: 100%;
      text-align: center;
      padding: 24px 0;
      color: #909399;
      font-size: 14px;
    }
  }

  .layout-preview {
    display: flex;
    gap: 16px;
    min-height: 300px;

    .layout-left {
      width: 200px;
      flex-shrink: 0;
      border: 1px dashed #dcdfe6;
      border-radius: 4px;
      padding: 16px;

      .tree-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        color: #909399;
        font-size: 14px;

        .el-icon {
          font-size: 32px;
          margin-bottom: 8px;
        }
      }
    }

    .layout-right {
      flex: 1;
      border: 1px dashed #dcdfe6;
      border-radius: 4px;
      overflow: hidden;

      .table-placeholder {
        .table-header {
          display: flex;
          background-color: #f5f7fa;
          border-bottom: 1px solid #dcdfe6;
          padding: 12px 16px;
          gap: 16px;

          .table-column {
            flex: 1;
            font-size: 14px;
            font-weight: 500;
            color: #303133;
          }

          .empty-fields {
            width: 100%;
            text-align: center;
            color: #909399;
          }
        }

        .table-body {
          .table-row {
            display: flex;
            padding: 12px 16px;
            gap: 16px;
            border-bottom: 1px solid #f0f0f0;

            &:last-child {
              border-bottom: none;
            }

            .table-cell {
              flex: 1;

              .cell-placeholder {
                height: 20px;
                background-color: #f5f7fa;
                border-radius: 2px;
              }
            }
          }
        }
      }
    }
  }
}
</style>
