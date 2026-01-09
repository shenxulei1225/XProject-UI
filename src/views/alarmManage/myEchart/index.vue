<template>
  <div class="container">
    <div class="chart-iframe-box" style="width: 100%; height: 100%;background-color: rgba(0, 0, 0, 0.5);">
      <iframe :src="proportionSrc" frameborder="0" style="width: 100%; height: 100%;"></iframe>
    </div>
    <!-- <el-row >
      <el-col :span="16">
      </el-col>
    </el-row> -->
    <!-- <el-row :gutter="20" >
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
    </el-row> -->
  </div>
</template>
<script setup>

const proportionSrc = new URL('./echartHTML/设备离线率.html', import.meta.url).href
// const proportionSrc = new URL('./echartHTML/long-horizontal-chart.html', import.meta.url).href
// const proportionSrc = new URL('./echartHTML/data-monitor-item.html', import.meta.url).href
// const proportionSrc = new URL('./echartHTML/data-monitor-all.html', import.meta.url).href
// const proportionSrc = new URL('./proportionV22.html', import.meta.url).href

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
    display: flex;
    flex-direction: column;
  }

  .chart-iframe {
    /* flex: 1;
    width: 100%;
    border: none;
    background: transparent; */
    background-color: rgba(0, 0, 0, 0.5);
  }

  .row-space {
    margin-top: 12px;
  }
</style>