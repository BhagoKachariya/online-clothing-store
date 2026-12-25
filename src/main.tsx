import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
const Router = import.meta.env.VITE_PREVIEW ? MemoryRouter : BrowserRouter
import App from './App'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import { AuthProvider } from './context/AuthContext'
import { CustomerAuthProvider } from './context/CustomerAuthContext'
import { ProductsAdminProvider } from './context/ProductsAdminContext'
import { ToastProvider } from './components/Admin/ui'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/figtree'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <AuthProvider>
          <CustomerAuthProvider>
            <ProductsAdminProvider>
              <CartProvider>
                <WishlistProvider>
                  <App />
                </WishlistProvider>
              </CartProvider>
            </ProductsAdminProvider>
          </CustomerAuthProvider>
        </AuthProvider>
      </ToastProvider>
    </Router>
  </React.StrictMode>
)
