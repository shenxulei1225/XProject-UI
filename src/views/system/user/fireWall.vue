<template>
  <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
    <el-table-column type="selection" width="55" />
    <el-table-column label="用户编号" align="center" key="id" prop="id" />
    <el-table-column
      label="用户名称"
      align="center"
      prop="username"
      :show-overflow-tooltip="true"
    />
    <el-table-column
      label="用户昵称"
      align="center"
      prop="nickname"
      :show-overflow-tooltip="true"
    />
    <el-table-column
      label="部门"
      align="center"
      key="deptName"
      prop="deptName"
      :show-overflow-tooltip="true"
    />
    <el-table-column label="手机号码" align="center" prop="mobile" width="120" />
    <el-table-column label="状态" key="status">
      <template #default="scope">
        <el-switch
          v-model="scope.row.status"
          :active-value="0"
          :inactive-value="1"
          @change="handleStatusChange(scope.row)"
          :disabled="!checkPermi(['system:user:update'])"
        />
      </template>
    </el-table-column>
    <el-table-column
      label="创建时间"
      align="center"
      prop="createTime"
      :formatter="dateFormatter"
      width="180"
    />
    <!-- <el-table-column label="操作" align="center" width="160">
      <template #default="scope">
        <div class="flex items-center justify-center">
          <el-button
            type="primary"
            link
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['system:user:update']"
          >
            <Icon icon="ep:edit" />修改
          </el-button>
          <el-dropdown
            @command="(command) => handleCommand(command, scope.row)"
            v-hasPermi="[
              'system:user:delete',
              'system:user:update-password',
              'system:permission:assign-user-role'
            ]"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="handleDelete" v-if="checkPermi(['system:user:delete'])">
                  <Icon icon="ep:delete" />删除
                </el-dropdown-item>
                <el-dropdown-item
                  command="handleResetPwd"
                  v-if="checkPermi(['system:user:update-password'])"
                >
                  <Icon icon="ep:key" />重置密码
                </el-dropdown-item>
                <el-dropdown-item
                  command="handleRole"
                  v-if="checkPermi(['system:permission:assign-user-role'])"
                >
                  <Icon icon="ep:circle-check" />分配角色
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </template>
    </el-table-column> -->
  </el-table>

  <Pagination
    :total="total"
    v-model:page="queryParams.pageNo"
    v-model:limit="queryParams.pageSize"
    @pagination="getList"
  />

  <!-- 添加或修改用户对话框 -->
  <UserForm ref="formRef" @success="getList" />
  <!-- 用户导入对话框 -->
  <UserImportForm ref="importFormRef" @success="getList" />
  <!-- 分配角色 -->
  <UserAssignRoleForm ref="assignRoleFormRef" @success="getList" />
</template>
<script lang="ts" setup>
// 可以监听 checkInfo 的变化
import { watch } from 'vue'
import * as UserApi from '@/api/system/user'
import { checkPermi } from '@/utils/permission'
import UserForm from './UserForm.vue'

defineOptions({ name: 'FireWallTable' })

// 使用 defineProps 定义 props
const props = defineProps<{ checkInfo?: boolean }>()
const message = useMessage() // 消息弹窗
const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref([]) // 列表的数

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  username: undefined,
  mobile: undefined,
  status: undefined,
  deptId: undefined,
  createTime: []
})

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await UserApi.getUserPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 操作分发 */
const handleCommand = (command: string, row: UserApi.UserVO) => {
  switch (command) {
    case 'handleDelete':
      handleDelete(row.id)
      break
    case 'handleResetPwd':
      handleResetPwd(row)
      break
    case 'handleRole':
      handleRole(row)
      break
    default:
      break
  }
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await UserApi.deleteUser(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: UserApi.UserVO[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await UserApi.deleteUserList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 重置密码 */
const handleResetPwd = async (row: UserApi.UserVO) => {
  try {
    // 重置的二次确认
    const result = await message.prompt(
      '请输入"' + row.username + '"的新密码',
      t('common.reminder')
    )
    const password = result.value
    // 发起重置
    await UserApi.resetUserPassword(row.id, password)
    message.success('修改成功，新密码是：' + password)
  } catch {}
}

/** 分配角色 */
const assignRoleFormRef = ref()
const handleRole = (row: UserApi.UserVO) => {
  assignRoleFormRef.value.open(row)
}

watch(
  () => props.checkInfo,
  (newVal) => {
    getList()
  },
  { immediate: true }
)

/** 初始化 */
onMounted(() => {
  getList()
})
</script>
<style scoped></style>
