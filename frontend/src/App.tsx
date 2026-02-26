import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Layout, Menu, Button, message, Spin } from 'antd';
import { LogoutOutlined, DashboardOutlined, ShoppingCartOutlined, AppstoreOutlined, TagsOutlined, BarcodeOutlined, UsergroupAddOutlined, LineChartOutlined, SettingOutlined, UserOutlined, SwapOutlined, FileTextOutlined } from '@ant-design/icons';
import Login from './pages/Login';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Users from './pages/Users';
import Roles from './pages/Roles';
import Warehouses from './pages/Warehouses';
import WarehouseStock from './pages/WarehouseStock';
import Customers from './pages/Customers';
import CashSessions from './pages/CashSessions';
import InventoryMovements from './pages/InventoryMovements';
import PurchaseOrders from './pages/PurchaseOrders';
import Receivables from './pages/Receivables';
import ReceivablesDetail from './pages/ReceivablesDetail';
import Home from './pages/Home';
import api from './services/api';
import { CashProvider } from './context/CashContext';
import { SettingsProvider } from './context/SettingsContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import CashControls from './components/CashControls';

const { Header, Content, Sider } = Layout;

// Placeholder for protected route wrapper
// Placeholder for protected route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactElement }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex justify-center items-center h-screen"><Spin size="large" /></div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [checkingBackend, setCheckingBackend] = useState(false);
  const { logout, hasPermission } = useAuth(); // Use AuthContext

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const checkConnection = async () => {
    setCheckingBackend(true);
    try {
      await api.get('/'); // Check root endpoint
      message.success('Conexión Exitosa');
    } catch (e) {
      message.error('Fallo en la Conexión con el Backend');
    } finally {
      setCheckingBackend(false);
    }
  }

  useEffect(() => {
    checkConnection();
  }, []);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible>
        <div className="text-white p-4 font-bold text-lg text-center">Gravity POS</div>
        <Menu theme="dark" mode="inline" defaultSelectedKeys={['1']} onClick={({ key }) => {
          if (key === '1') navigate('/');
          if (key === '2') navigate('/sales');
          if (key === '3') navigate('/suppliers');
          if (key === '4') navigate('/categories');
          if (key === '5') navigate('/products');
          if (key === '6') navigate('/purchases');
          if (key === '9') navigate('/users');
          if (key === '10') navigate('/roles');
          if (key === '11') navigate('/warehouses');
          if (key === '12') navigate('/customers');
          if (key === '13') navigate('/cash-sessions');
          if (key === '14') navigate('/inventory-movements');
        }}>
          <Menu.Item key="1" icon={<DashboardOutlined />}>Tablero</Menu.Item>

          {hasPermission('sales.create') && (
            <Menu.Item key="2" icon={<ShoppingCartOutlined />}>Ventas</Menu.Item>
          )}

          {hasPermission('sales.read') && (
            <Menu.Item key="16" icon={<FileTextOutlined />} onClick={() => navigate('/receivables')}>Cuentas por Cobrar</Menu.Item>
          )}

          {hasPermission('sales.create') && (
            <Menu.Item key="12" icon={<UsergroupAddOutlined />} onClick={() => navigate('/customers')}>Clientes</Menu.Item>
          )}

          {(hasPermission('purchases.read') || hasPermission('purchases.create')) && (
            <Menu.SubMenu key="sub3" icon={<ShoppingCartOutlined />} title="Compras">
              {(hasPermission('purchases.create') || hasPermission('suppliers.read')) && (
                <Menu.Item key="3" icon={<UsergroupAddOutlined />} onClick={() => navigate('/suppliers')}>Proveedores</Menu.Item>
              )}

              {(hasPermission('purchases.create') || hasPermission('purchases.read')) && (
                <Menu.Item key="15" icon={<FileTextOutlined />} onClick={() => navigate('/purchase-orders')}>Órdenes de Compra</Menu.Item>
              )}

              {(hasPermission('purchases.create') || hasPermission('purchases.read')) && (
                <Menu.Item key="6" icon={<ShoppingCartOutlined />} onClick={() => navigate('/purchases')}>Entradas de Mercancía</Menu.Item>
              )}
            </Menu.SubMenu>
          )}

          {hasPermission('reports.read') && (
            <Menu.Item key="7" icon={<LineChartOutlined />} onClick={() => navigate('/reports')}>Reportes</Menu.Item>
          )}

          {hasPermission('cash.read') && (
            <Menu.Item key="13" icon={<SettingOutlined />} onClick={() => navigate('/cash-sessions')}>Caja</Menu.Item>
          )}

          {(hasPermission('users.read') || hasPermission('roles.read')) && (
            <Menu.SubMenu key="sub2" icon={<UserOutlined />} title="Usuarios">
              {hasPermission('users.read') && <Menu.Item key="9">Usuarios</Menu.Item>}
              {hasPermission('roles.read') && <Menu.Item key="10">Roles</Menu.Item>}
            </Menu.SubMenu>
          )}

          {hasPermission('settings.manage') && (
            <Menu.Item key="8" icon={<SettingOutlined />} onClick={() => navigate('/settings')}>Configuración</Menu.Item>
          )}

          {(hasPermission('products.read') || hasPermission('inventory.read')) && (
            <Menu.SubMenu key="sub1" icon={<AppstoreOutlined />} title="Inventario">
              {(hasPermission('inventory.read') || hasPermission('products.read')) && <Menu.Item key="4" icon={<TagsOutlined />}>Categorías</Menu.Item>}
              {hasPermission('products.read') && <Menu.Item key="5" icon={<BarcodeOutlined />}>Productos</Menu.Item>}
              {hasPermission('warehouses.read') && <Menu.Item key="11" icon={<AppstoreOutlined />}>Almacenes</Menu.Item>}
              {hasPermission('inventory.read') && <Menu.Item key="14" icon={<SwapOutlined />} onClick={() => navigate('/inventory-movements')}>Movimientos</Menu.Item>}
            </Menu.SubMenu>
          )}
        </Menu>
      </Sider>
      <Layout>
        <Header className="bg-white flex justify-between items-center px-4 shadow">
          <h2 className="text-xl font-semibold m-0">Tablero</h2>
          <div className="flex items-center">
            <CashControls />
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>Salir</Button>
          </div>
        </Header>
        <Content className="m-4 p-4 bg-white rounded shadow">
          {children}
          <div className="mt-4">
            {checkingBackend ? <Spin /> : <span className="text-green-600">Sistema en Línea</span>}
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <CashProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Home />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sales"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Sales />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/suppliers"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Suppliers />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/purchases"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Purchases />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Reports />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Users />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/roles"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Roles />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Settings />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/categories"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Categories />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/warehouses"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Warehouses />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/warehouses/:id/stock"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <WarehouseStock />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customers"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Customers />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cash-sessions"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <CashSessions />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inventory-movements"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <InventoryMovements />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/purchase-orders"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <PurchaseOrders />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/products"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Products />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receivables"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <Receivables />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receivables/:customerId"
                element={
                  <ProtectedRoute>
                    <DashboardLayout>
                      <ReceivablesDetail />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </CashProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
