import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {createApp} from 'vue'
import App from './App.vue'
const app=createApp(App)
app.config.errorHandler=(error)=>window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection',{promise:Promise.resolve(),reason:error}))
app.mount('#app')
