<template>
  <div class="report-form">
    <el-row :gutter="20">
      <template v-for="(item, itemIndex) in formProp" :key="itemIndex">
        <el-col :span="item.row ?? 12" >
          <div class="form-row">
            <!-- 输入框 -->
            <template v-if="item.type == 'input'">
              <div class="form-label">{{ item.label }}:</div>
              <el-input v-model="formData[item.prop]" :placeholder="item.placeholder??'请输入'"/>
            </template>
            <!-- 下拉选择 -->
            <template v-if="item.type == 'select'">
              <div class="form-label">{{ item.label }}:</div>
              <el-select v-model="formData[item.prop]" :placeholder="item.placeholder" class="form-select">
                <el-option v-for="option in item.options" :key="option.value" :label="option.label"
                  :value="option.value" />
              </el-select>
            </template>
            <!-- 时间选择 -->
            <template v-if="item.type == 'dateTime'">
              <div class="form-label">{{ item.label }}:</div>
              <el-date-picker v-model="formData[item.prop]" type="datetime" placeholder="选择日期时间"
                class="form-select" />
            </template>
            <!-- 单选 -->
            <template v-if="item.type == 'radio'">
              <div class="form-label">{{ item.label }}</div>
              <div class="radioOptionBox">
                <template v-for="(o,optionIndex) in item.options" :key="optionIndex">
                    <!-- <img :src="o.value == item.value?Selected:unSelected" alt="" style="width: 10px;margin-right: 5px;"/> -->
                    <img :src="optionIndex == 0?Selected:unSelected" alt="" class="selectImg" />
                    <span class="radioLabel">{{o.label}}</span>
                </template>
              </div>
            </template>
          </div>
        </el-col>
      </template>
    </el-row>

  </div>
</template>
<script setup>
import Selected from "@/assets/imgs/Selected.svg";
import unSelected from "@/assets/imgs/unSelected.svg";

const formData = ref({});
const { formProp } = defineProps({
  formProp: {
    type: Array,
    required: true
  }
})
</script>
<style lang="scss" scoped>
.report-form {
  width: 100%;

  .form-row {
    width: 100%;
    margin-bottom: 24px;

    .form-label {
      display: block;
      margin-bottom: 8px;
      font-size: 14px;
      color: #fff;
    }

    .form-select {
      width: 100%;
    }
    .selectImg{
      width: 10px;
      margin-right: 5px;
    }
    .radioLabel{
      color:#fff;
      margin-right: 25px;
    }
  }



}

</style>
<style lang="scss">
.form-row {
  
   .el-select__wrapper{
      //  border-color: red;
      background-color: transparent;
   }
   .el-input__wrapper{
      background-color: transparent;
   }
   .el-tooltip__trigger{
       border-color: red;
      background-color: transparent;
   }
   .el-select__selected-item{
       border: none;
      color:#eee!important;
      background-color: transparent;
   }
   .el-input__inner{
      color:#eee!important;
   }
  //  //输入框
  //  .el-input__inner{
  //      color:#eee!important;
  //      border-color: #00fff6!important;
  //     background-color: transparent;
  //  }
  //  //聚焦时的样式
  //  .el-select .el-input.is-focus .el-input__inner{
  //      border-color: #0B61AA!important;
  //     background-color: transparent; 
  //  }
  //  //下拉框选中
  //  .el-select-dropdown__item{
  //      color: #eee!important;
  //  }
  //  //鼠标经过下拉框
  //  .el-select-dropdown__item.hover, 
  //  .el-select-dropdown__item:hover{
  //      color:#00D3E9!important;
  //      background-color: #0F3360!important;
  //   }

}
</style>