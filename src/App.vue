<script setup lang="ts">
import {ref} from 'vue'
const menus='项目导入 基础信息 工程重命名 后端配置 登录页设计 系统主题 首页定制 系统精简 配置模板 项目生成 操作日志 关于软件'.split(' ')
const current=ref(0)
</script>
<template><header>若依框架定制工具</header><aside><button v-for="(name,i) in menus" @click="current=i">{{name}}</button></aside><h2>{{menus[current]}}</h2></template>
<style>header{background:#215cde;color:white;padding:20px}aside{float:left;width:200px}button{display:block;width:100%;padding:12px}</style>
