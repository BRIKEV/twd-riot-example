import '@riotjs/hot-reload'
import { component } from 'riot'
import App from './app.riot'
import './index.css'

const root = document.getElementById('app')
if (root) component(App)(root)
