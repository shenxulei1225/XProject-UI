<template>
  <div class="container">
    <el-row :gutter="20" >
      <el-col :span="12">
        <Circular />
      </el-col>
      <el-col :span="12">
        <HorizontalBar />
      </el-col>
      <el-col :span="12" class="row-space">
        <Proportion />
      </el-col>
      <el-col :span="12" class="row-space">
        <HorizontalBarV2 />
      </el-col>
    </el-row>
  </div>
</template>
<script setup>

import Circular from './Circular.vue'
import HorizontalBar from './HorizontalBar.vue'
import HorizontalBarV2 from './HorizontalBarV2.vue'
import Proportion from './Proportion.vue'


</script>

<style>

  .container {
    background-image: url('@/assets/imgs/bg.jpg');
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    width: 100%;
    height: 100vh;
    padding: 10px;
  }

  .row-space {
    margin-top: 12px;
  }
</style>