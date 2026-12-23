import { lazy, Suspense } from 'react'
import { HashRouter, Link, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import AssignmentPage from './pages/AssignmentPage'
import Track from './pages/Track'
import { ToastHost } from './lib/toast'

const Admin = lazy(() => import('./pages/Admin'))

function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-indigo-200 border-t-indigo-600" />
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <ToastHost />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/assignment/:id" element={<AssignmentPage />} />
          <Route path="/track" element={<Track />} />
        </Route>
        <Route
          path="/admin"
          element={
            <Suspense fallback={<Loading />}>
              <Admin />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Layout>
              <div className="py-24 text-center">
                <p className="text-6xl">🔍</p>
                <h1 className="mt-4 text-xl font-bold">صفحه پیدا نشد</h1>
                <Link to="/" className="mt-3 inline-block text-indigo-600 hover:underline">
                  بازگشت به صفحه اصلی
                </Link>
              </div>
            </Layout>
          }
        />
      </Routes>
    </HashRouter>
  )
}
