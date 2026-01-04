<template>
  <div class="proTableContentHeight">
    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="false"
      rowKey="id"
      @add="handleAdd"
      @search="handleSearch"
      @reset="handleReset"
    >
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          size="small"
          @click="handleEdit(row)"
        >
          编辑
        </el-button>
      </template>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'

defineOptions({ name: 'CustomerList' })

const loading = ref(false)
const list = ref([
  {
    id: 1,
    customerName: '成都燃气集团',
    customerCode: 'C001',
    contactPhone: '028-12345678',
    companyAddress: '成都市锦江区锦华路88号',
    customerType: '企业客户',
    createTime: '2024-01-15 10:30:00'
  },
  {
    id: 2,
    customerName: '成都自来水公司',
    customerCode: 'C002',
    contactPhone: '028-87654321',
    companyAddress: '成都市武侯区一环路南四段100号',
    customerType: '企业客户',
    createTime: '2024-02-20 14:20:00'
  },
  {
    id: 3,
    customerName: '成都热力公司',
    customerCode: 'C003',
    contactPhone: '028-12345679',
    companyAddress: '成都市成华区建设路200号',
    customerType: '企业客户',
    createTime: '2024-03-10 09:15:00'
  },
  {
    id: 4,
    customerName: '中国电信成都分公司',
    customerCode: 'C004',
    contactPhone: '028-98765432',
    companyAddress: '成都市高新区天府大道500号',
    customerType: '企业客户',
    createTime: '2024-04-05 16:45:00'
  },
  {
    id: 5,
    customerName: '国家电网成都供电公司',
    customerCode: 'C005',
    contactPhone: '028-12345680',
    companyAddress: '成都市青羊区人民中路259号',
    customerType: '企业客户',
    createTime: '2024-05-12 11:30:00'
  }
])

const columns = ref<ProColumn[]>([
  {
    prop: 'customerCode',
    label: '客户编号',
    width: 120,
    align: 'center'
  },
  {
    prop: 'customerName',
    label: '客户名称',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'contactPhone',
    label: '联系电话',
    width: 150,
    align: 'center'
  },
  {
    prop: 'companyAddress',
    label: '公司地址',
    minWidth: 250,
    showOverflowTooltip: true
  },
  {
    prop: 'customerType',
    label: '客户类型',
    width: 120,
    search: true,
    searchType: 'select',
    placeholder: '请选择客户类型',
    options: [
      { label: '企业客户', value: '企业客户' },
      { label: '个人客户', value: '个人客户' }
    ],
    align: 'center'
  },
  {
    prop: 'createTime',
    label: '创建时间',
    width: 180,
    align: 'center'
  },
  {
    prop: 'action',
    label: '操作',
    width: 100,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

// 新增按钮点击事件（不做响应）
const handleAdd = () => {
  // 点击不做响应
}

// 编辑按钮点击事件（不做响应）
const handleEdit = (_row: any) => {
  // 点击不做响应
}

// 搜索事件（不做响应）
const handleSearch = (_params: any) => {
  // 点击不做响应
}

// 重置事件（不做响应）
const handleReset = () => {
  // 点击不做响应
}
</script>

<style scoped lang="scss">
.proTableContentHeight {
  height: calc(100vh - 70px);
}
</style>
