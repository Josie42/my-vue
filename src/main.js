// 项目入口文件：创建 Vue 应用，挂载 Pinia，并渲染 App.vue
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')
