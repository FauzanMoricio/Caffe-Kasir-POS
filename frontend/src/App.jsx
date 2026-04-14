import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/LandingPage';
import AllMenusPage from './pages/AllMenusPage';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';

// Admin
import Dashboard from './pages/admin/Dashboard';
import MenusPage from './pages/admin/MenusPage';
import CategoriesPage from './pages/admin/CategoriesPage';
import InventoryPage from './pages/admin/InventoryPage';
import TransactionsPage from './pages/admin/TransactionsPage';
import ShiftsPage from './pages/admin/ShiftsPage';
import UsersPage from './pages/admin/UsersPage';
import AuditLogPage from './pages/admin/AuditLogPage';
import ChatbotKnowledgePage from './pages/admin/ChatbotKnowledgePage';

// Kasir
import POSLayout from './pages/kasir/POSLayout';
import KasirHistory from './pages/kasir/KasirHistory';
import KasirShift from './pages/kasir/KasirShift';
import ChatbotWidget from './components/ChatbotWidget';

function ProtectedRoute({ allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'kasir') return <Navigate to="/kasir" replace />;
    return <Navigate to="/" replace />;
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Outlet />
      </main>
      <ChatbotWidget />
    </div>
  );
}

function AuthRoute() {
  const { user } = useAuth();
  if (user) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'kasir') return <Navigate to="/kasir" replace />;
  }
  return <Login />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/menu" element={<AllMenusPage />} />
          <Route path="/login" element={<AuthRoute />} />

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/menus" element={<MenusPage />} />
            <Route path="/admin/categories" element={<CategoriesPage />} />
            <Route path="/admin/inventory" element={<InventoryPage />} />
            <Route path="/admin/transactions" element={<TransactionsPage />} />
            <Route path="/admin/shifts" element={<ShiftsPage />} />
            <Route path="/admin/users" element={<UsersPage />} />
            <Route path="/admin/audit" element={<AuditLogPage />} />
            <Route path="/admin/knowledge" element={<ChatbotKnowledgePage />} />
          </Route>

          {/* Kasir Routes */}
          <Route element={<ProtectedRoute allowedRoles={['kasir']} />}>
            <Route path="/kasir" element={<POSLayout />} />
            <Route path="/kasir/history" element={<KasirHistory />} />
            <Route path="/kasir/shift" element={<KasirShift />} />
          </Route>

          {/* Default */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
