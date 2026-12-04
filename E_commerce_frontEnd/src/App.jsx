import './App.css';
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Header from './components/Header';
import Home from './components/Home';
import ProductPage from './components/ProductPage';
import Cart from './components/Cart';
import Account from './components/Account';
import AjouterProduct1 from './components/AjouterProduct1';
import NotFound from './components/NotFound';
import AuthModal from './components/AuthModal';
import AdminLayout from './components/admin/AdminLayout';
import AdminRoute from './components/AdminRoute';
import AnnouncementBar from './components/AnnouncementBar';
import ThemeCustomizer from './components/ThemeCustomizer';
import { AuthProvider } from './context/AuthContext';
import { ProductProvider } from './context/ProductContext';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <ProductProvider>
          <AnnouncementBar />
          <Header />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/account" element={<Account />} />
            <Route path="/theme" element={<ThemeCustomizer />} />
            <Route
              path="/addProduct"
              element={
                <AdminRoute>
                  <AjouterProduct1 />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/*"
              element={
                <AdminRoute>
                  <AdminLayout />
                </AdminRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <AuthModal />
        </ProductProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
