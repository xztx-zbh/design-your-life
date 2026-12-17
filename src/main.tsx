import ReactDOM from 'react-dom/client'
import './styles/base.css'
import './styles/ui.css'
import { App } from './App'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('#root not found')

ReactDOM.createRoot(rootElement).render(<App />)
