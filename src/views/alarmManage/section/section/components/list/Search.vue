<template>
  <el-form :inline="true" :model="formData" class="search-form">
    <el-form-item :label="t('tunnel.section.search')">
      <el-input
        v-model="formData.keyword"
        :placeholder="t('tunnel.section.searchPlaceholder')"
        clearable
        @keyup.enter="handleSearch"
      >
        <template #suffix>
          <el-icon class="el-input__icon">
            <Search />
          </el-icon>
        </template>
      </el-input>
    </el-form-item>

    <el-form-item :label="t('tunnel.section.status')">
      <el-select
        v-model="formData.status"
        :placeholder="t('tunnel.section.status')"
        clearable
      >
        <el-option
          v-for="item in statusOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </el-form-item>

    <el-form-item>
      <el-button type="primary" :icon="Search" @click="handleSearch">
        {{ t('common.search') }}
      </el-button>
      <el-button :icon="Refresh" @click="handleReset">
        {{ t('common.reset') }}
      </el-button>
    </el-form-item>
  </el-form>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Search, Refresh } from '@element-plus/icons-vue'
import type { QueryParams, StatusOption } from '../types'

const { t } = useI18n()

const props = defineProps<{
  modelValue: Partial<QueryParams>
  statusOptions: StatusOption[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: Partial<QueryParams>): void
  (e: 'search'): void
  (e: 'reset'): void
}>()

const formData = ref<Partial<QueryParams>>({
  keyword: '',
  status: undefined
})

// 监听props变化更新formData
watch(
  () => props.modelValue,
  (val) => {
    formData.value = { ...val }
  },
  { immediate: true, deep: true }
)

// 搜索
const handleSearch = () => {
  emit('update:modelValue', { ...formData.value, pageNo: 1 })
  emit('search')
}

// 重置
const handleReset = () => {
  formData.value = {
    keyword: '',
    status: undefined
  }
  emit('reset')
}
</script>

<style scoped>
.search-form {
  margin-bottom: 20px;
}
</style>
