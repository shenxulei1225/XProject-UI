<template>
  <!-- 自定义弹窗组件 -->
  <div v-if="isDialogShow" class="custom-dialog-wrapper">
    
    <!-- 弹窗主体 -->
    <div class="dialog-container">
      <div class="dialog-header">
        <span class="dialog-title">信息接报和研判</span>
        <button class="close-button" @click="isDialogShow = false">×</button>
      </div>
      
      <div class="dialog-body">
        <FormItem :formProp="formProp"/>
      </div>
      
      <div class="dialog-footer">
        <el-button @click="isDialogShow = false" style="background-color: transparent;color:#eee">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ElSelect, ElOption, ElButton } from 'element-plus';
import FormItem from './formItem.vue';
import {listData2} from '../data.js';
// 控制弹窗显示状态
const isDialogShow = ref(true);

// 表单数据绑定
const formData = ref({
  eventType: '',
  responseLevel: '',
  discoveryTime: '',
  discoveryPerson: ''
});

const formProp = ref(listData2)

// 确定按钮逻辑
const handleConfirm = () => {
  // 可在此处添加表单校验、接口请求等逻辑
  console.log('提交的信息：', formData.value);
  isDialogShow.value = false;
};
</script>

<style lang="scss" scoped>
.custom-dialog-wrapper {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2000;
}



.dialog-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 500px;
 
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
  
  background-color: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  // border-bottom: 1px solid #444;

  .dialog-title {
    font-size: 16px;
    font-weight: bold;
    color: #fff;
  }

  .close-button {
    background: none;
    border: none;
    color: #aaa;
    font-size: 24px;
    cursor: pointer;
    padding: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;

    &:hover {
      color: #fff;
    }
  }
}

.dialog-body {
  padding: 15px 20px;
}

.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 15px 20px;
}


</style>