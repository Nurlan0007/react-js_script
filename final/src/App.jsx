import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import RootLayout from './components/RootLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';

// Every page except Home is code-split and loaded on first visit (React.lazy + Suspense in RootLayout).
const About = lazy(() => import('./pages/About.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Signup = lazy(() => import('./pages/Signup.jsx'));
const ProductsList = lazy(() => import('./pages/ProductsList.jsx'));
const ProductDetails = lazy(() => import('./pages/ProductDetails.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const AccountLayout = lazy(() => import('./pages/account/AccountLayout.jsx'));
const Profile = lazy(() => import('./pages/account/Profile.jsx'));
const Favorites = lazy(() => import('./pages/account/Favorites.jsx'));
const Setups = lazy(() => import('./pages/account/Setups.jsx'));
const SetupDetails = lazy(() => import('./pages/account/SetupDetails.jsx'));
const Orders = lazy(() => import('./pages/account/Orders.jsx'));
const OrderDetails = lazy(() => import('./pages/account/OrderDetails.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

/**
 * Route tree
 *   /                      RootLayout (navbar, footer)
 *   ├─ index               Home
 *   ├─ about, login, signup
 *   ├─ products            catalog          products/:id   details (dynamic)
 *   ├─ cart                guest or user cart
 *   ├─ dashboard
 *   ├─ checkout            🔒
 *   ├─ account             🔒 AccountLayout (tabs)
 *   │   ├─ index           Profile
 *   │   ├─ favorites
 *   │   ├─ setups          Secondary entity management   setups/:setupId
 *   │   └─ orders          Purchases                     orders/:orderId
 *   └─ *                   404
 */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />

        <Route path="products">
          <Route index element={<ProductsList />} />
          <Route path=":id" element={<ProductDetails />} />
        </Route>

        <Route path="cart" element={<Cart />} />
        <Route path="dashboard" element={<Dashboard />} />

        <Route element={<ProtectedRoute />}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="account" element={<AccountLayout />}>
            <Route index element={<Profile />} />
            <Route path="favorites" element={<Favorites />} />
            <Route path="setups" element={<Setups />} />
            <Route path="setups/:setupId" element={<SetupDetails />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:orderId" element={<OrderDetails />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
