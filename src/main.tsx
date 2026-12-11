import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, redirect, RouterProvider } from 'react-router'
import { restoreSession } from './auth/session'
import './index.css'
import { AppLayout } from './layout/AppLayout'
import { OwnerOnly } from './components/OwnerOnly'
import { AccountPage } from './pages/AccountPage'
import { CouponsPage } from './pages/CouponsPage'
import { CustomerPage } from './pages/CustomerPage'
import { CustomersPage } from './pages/CustomersPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MessagesPage } from './pages/MessagesPage'
import { Placeholder } from './pages/Placeholder'
import { TeamPage } from './pages/TeamPage'

async function requireSession() {
  if (!(await restoreSession())) throw redirect('/login')
  return null
}

async function redirectIfSignedIn() {
  const user = await restoreSession()
  if (user) throw redirect(user.role === 'CASHIER' ? '/caja' : '/')
  return null
}

const loading = <p className="loading">Cargando…</p>

const router = createBrowserRouter([
  { path: '/login', loader: redirectIfSignedIn, element: <LoginPage />, hydrateFallbackElement: loading },
  {
    path: '/',
    loader: requireSession,
    element: <AppLayout />,
    hydrateFallbackElement: loading,
    children: [
      {
        index: true,
        element: (
          <OwnerOnly title="Inicio">
            <HomePage />
          </OwnerOnly>
        ),
      },
      {
        path: 'caja',
        // Lazy: the QR reader outweighs the rest of the panel and only this page uses it.
        lazy: async () => ({ Component: (await import('./pages/CashierPage')).CashierPage }),
      },
      {
        path: 'clientes',
        element: (
          <OwnerOnly title="Clientes">
            <CustomersPage />
          </OwnerOnly>
        ),
      },
      {
        path: 'clientes/:id',
        element: (
          <OwnerOnly title="Clientes">
            <CustomerPage />
          </OwnerOnly>
        ),
      },
      {
        path: 'tarjeta',
        element: (
          <Placeholder
            title="Mi tarjeta"
            description="Logo, colores, cuántos sellos se necesitan y cuál es el premio. Incluye el QR de inscripción."
          />
        ),
      },
      {
        path: 'cupones',
        element: (
          <OwnerOnly title="Cupones">
            <CouponsPage />
          </OwnerOnly>
        ),
      },
      {
        path: 'mensajes',
        element: (
          <OwnerOnly title="Mensajes">
            <MessagesPage />
          </OwnerOnly>
        ),
      },
      {
        path: 'equipo',
        element: (
          <OwnerOnly title="Equipo">
            <TeamPage />
          </OwnerOnly>
        ),
      },
      { path: 'cuenta', element: <AccountPage /> },
    ],
  },
])

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
