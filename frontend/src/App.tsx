import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { Layout } from '@/components/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LicenseGuard } from '@/components/LicenseGuard';
import { Login } from '@/pages/Login';
import { Activation } from '@/pages/Activation';
import { LicenseManager } from '@/pages/LicenseManager';
import { SecretLicensePanel } from '@/pages/SecretLicensePanel';
import { Dashboard } from '@/pages/Dashboard';
import { Bookings } from '@/pages/Bookings';
import { Customers } from '@/pages/Customers';
import { UpcomingTrips } from '@/pages/UpcomingTrips';
import { Packages } from '@/pages/Packages';
import { Buses } from '@/pages/Buses';
import { PartnersManagement } from '@/pages/PartnersManagement';
import { Treasury } from '@/pages/Treasury';
import { AccountingSystem } from '@/pages/AccountingSystem';
import { Payments } from '@/pages/Payments';
import { Settings } from '@/pages/Settings';
import { Notifications } from '@/pages/Notifications';
import { Reports } from '@/pages/Reports';
import { Visas } from '@/pages/Visas';
import { Tasks } from '@/pages/Tasks';
import { Commissions } from '@/pages/Commissions';
import { CRM } from '@/pages/CRM';
import { Leads } from '@/pages/Leads';
import { UpcomingFollowUps } from '@/pages/UpcomingFollowUps';
import { SalesManagement } from '@/pages/SalesManagement';
import { FlightsManagement } from '@/pages/FlightsManagement';
import { SystemHealth } from '@/pages/SystemHealth';
import { EmployeesStats } from '@/pages/EmployeesStats';
import { PilgrimageManagement } from '@/pages/PilgrimageManagement';
import B2BBookings from '@/pages/B2BBookings';
import { CustomerBusBookings } from '@/pages/CustomerBusBookings';
import { HotelManagement } from '@/pages/HotelManagement';
import { AfterSalesService } from '@/pages/AfterSalesService';
import { ModificationsTracking } from '@/pages/ModificationsTracking';
import { InternalTrips } from '@/pages/InternalTrips';
import { Companies } from '@/pages/Companies';
import IndividualRoomBookings from '@/pages/IndividualRoomBookings';


function App() {
  const { isAuthenticated } = useAuthStore();

  return (
    <Routes>
      {/* Secret License Panel (no auth, no license check - password protected) */}
      <Route path="/secret-license-admin-panel" element={<SecretLicensePanel />} />

      {/* Activation Page (no license check) */}
      <Route path="/activation" element={<Activation />} />

      {/* Login Page */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
      />

      {/* Protected Routes (with License Guard) */}
      <Route
        element={
          <LicenseGuard>
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          </LicenseGuard>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route
          path="/bookings"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <Bookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/upcoming"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <UpcomingTrips />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <ProtectedRoute requiredModule="customers" requiredAction="view">
              <Customers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/crm"
          element={
            <ProtectedRoute requiredModule="customers" requiredAction="view">
              <CRM />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leads"
          element={
            <ProtectedRoute requiredModule="customers" requiredAction="view">
              <Leads />
            </ProtectedRoute>
          }
        />
        <Route
          path="/follow-ups"
          element={
            <ProtectedRoute requiredModule="customers" requiredAction="view">
              <UpcomingFollowUps />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sales-management"
          element={
            <ProtectedRoute requiredModule="customers" requiredAction="view">
              <SalesManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/flights"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <FlightsManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/b2b-bookings"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <B2BBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <Companies />
            </ProtectedRoute>
          }
        />
        <Route
          path="/packages"
          element={
            <ProtectedRoute requiredModule="packages" requiredAction="view">
              <Packages />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hotel-management"
          element={
            <ProtectedRoute requiredModule="hotels" requiredAction="view">
              <HotelManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/individual-room-bookings"
          element={
            <ProtectedRoute requiredModule="hotels" requiredAction="view">
              <IndividualRoomBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/after-sales"
          element={
            <ProtectedRoute requiredModule="customers" requiredAction="view">
              <AfterSalesService />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buses"
          element={
            <ProtectedRoute requiredModule="buses" requiredAction="view">
              <Buses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer-bus-bookings"
          element={
            <ProtectedRoute requiredModule="buses" requiredAction="view">
              <CustomerBusBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/partners-management"
          element={
            <ProtectedRoute requiredModule="partners" requiredAction="view">
              <PartnersManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <ProtectedRoute requiredModule="payments" requiredAction="view">
              <Payments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/petty-cash"
          element={
            <ProtectedRoute requiredModule="payments" requiredAction="view">
              <Treasury />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accounting"
          element={
            <ProtectedRoute requiredModule="treasury" requiredAction="view">
              <AccountingSystem />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute requiredModule="reports" requiredAction="view">
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute requiredModule="settings" requiredAction="view">
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/modifications-tracking"
          element={
            <ProtectedRoute requiredModule="settings" requiredAction="view">
              <ModificationsTracking />
            </ProtectedRoute>
          }
        />
        <Route
          path="/internal-trips"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <InternalTrips />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/visas"
          element={
            <ProtectedRoute requiredModule="visas" requiredAction="view">
              <Visas />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks"
          element={
            <ProtectedRoute>
              <Tasks />
            </ProtectedRoute>
          }
        />
        <Route
          path="/commissions"
          element={
            <ProtectedRoute requiredModule="partners" requiredAction="view">
              <Commissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/system-health"
          element={
            <ProtectedRoute requiredModule="settings" requiredAction="view">
              <SystemHealth />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employees-stats"
          element={
            <ProtectedRoute requiredModule="users" requiredAction="view">
              <EmployeesStats />
            </ProtectedRoute>
          }
        />
        <Route
          path="/license-manager"
          element={
            <ProtectedRoute requiredModule="settings" requiredAction="create">
              <LicenseManager />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pilgrimage"
          element={
            <ProtectedRoute requiredModule="bookings" requiredAction="view">
              <PilgrimageManagement />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="/unauthorized" element={<div>غير مصرح لك</div>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

