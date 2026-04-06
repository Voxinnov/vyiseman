import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { OrganizationProvider } from './context/OrganizationContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Staff from './pages/Staff';
import AccountsOverview from './pages/AccountsOverview';
import InOutRegister from './pages/InOutRegister';
import Settings from './pages/Settings';
import Attendance from './pages/Attendance';
import ApplicationDetails from './pages/ApplicationDetails';
import Reports from './pages/Reports';
import Students from './pages/Students';
import LeadsReport from './pages/reports/LeadsReport';
import FinancialReport from './pages/reports/FinancialReport';
import StaffReport from './pages/reports/StaffReport';
import AttendanceReport from './pages/reports/AttendanceReport';
import Profile from './pages/Profile';
import Ledgers from './pages/Ledgers';
import Journal from './pages/Journal';
import Vouchers from './pages/Vouchers';
import LedgerStatement from './pages/LedgerStatement';
import Banks from './pages/Banks';
import Chat from './pages/Chat';
import OrganizationSettings from './pages/OrganizationSettings';
import Courses from './pages/Courses';
import StatusSettings from './pages/StatusSettings';
import Cash from './pages/Cash';
import SuperAdmin from './pages/SuperAdmin';
import SubscriptionNotice from './pages/SubscriptionNotice';

import ProtectedRoute from './components/ProtectedRoute';

function App() {
    return (
        <OrganizationProvider>
            <Router>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    
                    <Route path="/dashboard" element={
                        <ProtectedRoute perm="dashboard_view">
                            <Dashboard />
                        </ProtectedRoute>
                    } />

                    <Route path="/super-admin" element={
                        <ProtectedRoute superAdminOnly={true}>
                            <SuperAdmin />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/chat" element={
                        <ProtectedRoute perm="chat_view">
                            <Chat />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/organization-settings" element={
                        <ProtectedRoute>
                            <OrganizationSettings />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/leads" element={
                        <ProtectedRoute perm="leads_view">
                            <Leads />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/students" element={
                        <ProtectedRoute perm="students_view">
                            <Students />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/applications/:id" element={
                        <ProtectedRoute perm="leads_view">
                            <ApplicationDetails />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/staff" element={
                        <ProtectedRoute perm="reports_staff_list">
                            <Staff />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/reports" element={
                        <ProtectedRoute perm="reports_overview_view">
                            <Reports />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/reports/leads" element={
                        <ProtectedRoute perm="reports_leads_view">
                            <LeadsReport />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/reports/financial" element={
                        <ProtectedRoute perm="reports_financial_view">
                            <FinancialReport />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/reports/staff" element={
                        <ProtectedRoute perm="reports_staff_list">
                            <StaffReport />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/reports/attendance" element={
                        <ProtectedRoute perm="reports_attendance_view">
                            <AttendanceReport />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/accounts" element={
                        <ProtectedRoute perm="accounts_overview_view">
                            <AccountsOverview />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/ledgers" element={
                        <ProtectedRoute perm="accounts_ledger_view">
                            <Ledgers />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/ledgers/:id" element={
                        <ProtectedRoute perm="accounts_ledger_statement">
                            <LedgerStatement />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/vouchers" element={
                        <ProtectedRoute perm="accounts_vouchers_view">
                            <Vouchers />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/journal" element={
                        <ProtectedRoute perm="accounts_daybook_view">
                            <Journal />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/in-out" element={
                        <ProtectedRoute perm="inout_view">
                            <InOutRegister />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/attendance" element={
                        <ProtectedRoute perm="attendance_view">
                            <Attendance />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/banks" element={
                        <ProtectedRoute perm="banks_view">
                            <Banks />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/cash" element={
                        <ProtectedRoute perm="cash_view">
                            <Cash />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/courses" element={
                        <ProtectedRoute perm="courses_view">
                            <Courses />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/statuses" element={
                        <ProtectedRoute perm="roles_manage">
                            <StatusSettings />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/settings" element={
                        <ProtectedRoute perm="roles_manage">
                            <Settings />
                        </ProtectedRoute>
                    } />
                    
                    <Route path="/profile" element={
                        <ProtectedRoute>
                            <Profile />
                        </ProtectedRoute>
                    } />

                    <Route path="/subscription-notice" element={<SubscriptionNotice />} />
                    {/* Default redirect */}
                    <Route path="/" element={<Navigate to="/login" replace />} />
                </Routes>
            </Router>
        </OrganizationProvider>
    );
}

export default App;
