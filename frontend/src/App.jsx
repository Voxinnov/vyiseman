import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Staff from './pages/Staff';
import Accounts from './pages/Accounts';
import InOutRegister from './pages/InOutRegister';
import Settings from './pages/Settings';
import Attendance from './pages/Attendance';
import ApplicationDetails from './pages/ApplicationDetails';
import Reports from './pages/Reports';
import LeadsReport from './pages/reports/LeadsReport';
import FinancialReport from './pages/reports/FinancialReport';
import StaffReport from './pages/reports/StaffReport';
import AttendanceReport from './pages/reports/AttendanceReport';
import Profile from './pages/Profile';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/leads" element={<Leads />} />
        <Route path="/applications/:id" element={<ApplicationDetails />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/leads" element={<LeadsReport />} />
        <Route path="/reports/financial" element={<FinancialReport />} />
        <Route path="/reports/staff" element={<StaffReport />} />
        <Route path="/reports/attendance" element={<AttendanceReport />} />
        <Route path="/accounts" element={<Accounts />} />
        <Route path="/in-out" element={<InOutRegister />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/profile" element={<Profile />} />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
