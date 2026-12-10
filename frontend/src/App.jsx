import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './components/DashboardLayout';

// Public pages
import { HomePage } from './pages/public/HomePage';
import { TrackCourierPage } from './pages/public/TrackCourierPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';

// Admin pages
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ManageCouriersPage } from './pages/admin/ManageCouriersPage';
import { ManageCustomersPage } from './pages/admin/ManageCustomersPage';
import { ManageBranchesPage } from './pages/admin/ManageBranchesPage';
import { ManageAgentsPage } from './pages/admin/ManageAgentsPage';
import { ManagePaymentsPage } from './pages/admin/ManagePaymentsPage';
import { ReportsPage } from './pages/admin/ReportsPage';

// Customer pages
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { BookCourierPage } from './pages/customer/BookCourierPage';
import { MyBookingsPage } from './pages/customer/MyBookingsPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';

// Agent pages
import { AgentDashboardPage } from './pages/agent/AgentDashboardPage';
import { AssignedDeliveriesPage } from './pages/agent/AssignedDeliveriesPage';
import { UpdateDeliveryStatusPage } from './pages/agent/UpdateDeliveryStatusPage';
import { DeliveryHistoryPage } from './pages/agent/DeliveryHistoryPage';

function CustomerTrackPage() {
  return (
    <DashboardLayout title="Track Courier">
      <TrackCourierPage embedded />
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/track" element={<TrackCourierPage />} />
            <Route path="/track/:trackingNumber" element={<TrackCourierPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/couriers"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageCouriersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageCustomersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/branches"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageBranchesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/agents"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageAgentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManagePaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />

            {/* Customer Routes */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/book"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <BookCourierPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/bookings"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/track"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerTrackPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/profile"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Delivery Agent Routes */}
            <Route
              path="/agent/dashboard"
              element={
                <ProtectedRoute allowedRoles={['agent']}>
                  <AgentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agent/deliveries"
              element={
                <ProtectedRoute allowedRoles={['agent']}>
                  <AssignedDeliveriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agent/update-status"
              element={
                <ProtectedRoute allowedRoles={['agent']}>
                  <UpdateDeliveryStatusPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agent/history"
              element={
                <ProtectedRoute allowedRoles={['agent']}>
                  <DeliveryHistoryPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
