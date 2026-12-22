import './App.css';
import Register from './features/user/register';
import Login from './features/user/login';
import ForgotPassword from './features/user/ForgotPassword';
import ResetPassword from './features/user/ResetPassword';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { skipToken } from '@reduxjs/toolkit/query';
import { useEffect } from 'react';
import { useGetCurrentUserProfileQuery } from './features/user/userSlice';
import { setAuthInitialized, setToken } from './features/user/authSlice';
import { useDispatch, useSelector } from 'react-redux';

import Layout from './components/cpmponents/layout';
import Home from './components/Home';
import Gallery from './components/gallery/Gallery';
import About from './components/about/About';
import Faq from './components/faq/Faq';
import AllProduct from './features/product/allProduct';
import ProductDetail from './features/product/ProductDetail';
import BundleManager from './features/product/BundleManager';
import CaeateProduct from "./features/product/CreateProduct"
import UpdateProduct from "./features/product/updateProduct"
import GetBasket from './features/basket/getBasket';
import AdminProducts from './features/product/adminProducts';
import AdminUserList from './features/user/AdminUserList';
import UserProfile from './features/user/UserProfile';
import NotFound from './components/cpmponents/NotFound';
import Accessibility from './components/cpmponents/Accessibility';
import Privacy from './components/cpmponents/Privacy';
import Terms from './components/cpmponents/Terms';
import RequireAuth from './components/cpmponents/RequireAuth';
import RequireAdmin from './components/cpmponents/RequireAdmin';
import QuoteRequestPage from './features/order/QuoteRequestPage';
import AdminQuotePage from './features/order/AdminQuotePage';
import MyOrdersPage from './features/order/MyOrdersPage';
import AdminOrdersPage from './features/order/AdminOrdersPage';
import PaymentSuccessPage from './features/order/PaymentSuccessPage';
import SeasonManagementPage from './features/season/SeasonManagementPage';

function App() {
  const dispatch = useDispatch();
  const isUserLoggedIn = useSelector((state) => state.auth.isUserLoggedIn);
  const hasSessionCookie = document.cookie.includes('csrfToken=');
  const profileQuery = useGetCurrentUserProfileQuery(
    isUserLoggedIn || hasSessionCookie ? undefined : skipToken
  );
  const { data: currentUser } = profileQuery;

  useEffect(() => {
    if (currentUser) dispatch(setToken({ user: currentUser }));
  }, [currentUser, dispatch]);

  useEffect(() => {
    if ((!hasSessionCookie && !isUserLoggedIn) || (!profileQuery.isLoading && !profileQuery.isUninitialized)) {
      dispatch(setAuthInitialized());
    }
  }, [dispatch, hasSessionCookie, isUserLoggedIn, profileQuery.isLoading, profileQuery.isUninitialized]);

  return (
    <div className="App">


      <Router>
        <Routes>

          <Route path='/' element={<Layout></Layout>}>
            <Route index element={<Home />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/allProduct" element={<AllProduct />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/about" element={<About />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/accessibility" element={<Accessibility />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/quote-request" element={
              <RequireAuth>
                <QuoteRequestPage />
              </RequireAuth>
            } />
            <Route path="/my-orders" element={
              <RequireAuth>
                <MyOrdersPage />
              </RequireAuth>
            } />
            <Route path="/payment-success" element={
              <RequireAuth>
                <PaymentSuccessPage />
              </RequireAuth>
            } />
            
            {/* Admin Routes - Protected */}
            <Route path="/admin-quotes" element={
              <RequireAdmin>
                <AdminQuotePage />
              </RequireAdmin>
            } />
            <Route path="/admin-orders" element={
              <RequireAdmin>
                <AdminOrdersPage />
              </RequireAdmin>
            } />
            <Route path="/adminproduct" element={
              <RequireAdmin>
                <AdminProducts />
              </RequireAdmin>
            } />
            <Route path="/adminusers" element={
              <RequireAdmin>
                <AdminUserList />
              </RequireAdmin>
            } />
            <Route path="/adProduct" element={
              <RequireAdmin>
                <CaeateProduct />
              </RequireAdmin>
            } />
            <Route path="/updateProduct" element={
              <RequireAdmin>
                <UpdateProduct />
              </RequireAdmin>
            } />
            <Route path="/bundle-manager" element={
              <RequireAdmin>
                <BundleManager />
              </RequireAdmin>
            } />
            <Route path="/admin-seasons" element={
              <RequireAdmin>
                <SeasonManagementPage />
              </RequireAdmin>
            } />
            
            {/* User Routes - Protected */}
            <Route path='/basket' element={
              <RequireAuth>
                <GetBasket />
              </RequireAuth>
            } />
            <Route path='/allProduct/basket' element={
              <RequireAuth>
                <GetBasket />
              </RequireAuth>
            } />
            <Route path='/profile' element={
              <RequireAuth>
                <UserProfile />
              </RequireAuth>
            } />
            
            {/* 404 - Catch all unmatched routes */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Router>
    </div>
  );
}

export default App;
