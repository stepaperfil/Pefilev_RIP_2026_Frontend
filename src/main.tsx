import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { createBrowserRouter, createHashRouter, Navigate, RouterProvider } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/common.css'
import './styles/life_cycle_stages_style.css'
import './styles/life_cycle_stage_style.css'
import './styles/tabbar.css'
import './styles/bootstrap_fix.css'
import './styles/lab6.css'
import './styles/adaptive.css'
import { AppLayout } from './AppLayout'
import { ROUTES } from './Routes'
import TilesPage from './pages/TilesPage/TilesPage'
import FeedPage from './pages/FeedPage/FeedPage'
import LoginPage from './pages/LoginPage/LoginPage'
import AddStagePage from './pages/AddStagePage/AddStagePage'
import { store } from './store'

import { pagesDemo } from './modules/buildMode'

const createRouter = pagesDemo ? createHashRouter : createBrowserRouter
const router = createRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to={ROUTES.TILES} replace /> },
      { path: ROUTES.TILES, element: <TilesPage /> },
      { path: ROUTES.FEED, element: <FeedPage /> },
      { path: `${ROUTES.FEED}/:id`, element: <FeedPage /> },
      { path: ROUTES.ADD, element: pagesDemo ? <Navigate to={ROUTES.TILES} replace /> : <AddStagePage /> },
      { path: ROUTES.LOGIN, element: pagesDemo ? <Navigate to={ROUTES.TILES} replace /> : <LoginPage /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(console.error)
}
