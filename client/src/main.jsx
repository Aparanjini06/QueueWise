import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthContext.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import LandingPage from './features/public/LandingPage.jsx';
import RegisterPage from './features/patients/RegisterPage.jsx';
import TrackPage from './features/queue/TrackPage.jsx';
import StaffLayout from './features/staff/StaffLayout.jsx';
import { PublicLayout } from './components/ui.jsx';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Route>
          <Route path="/staff" element={<StaffLayout view="dashboard" />} />
          <Route path="/staff/queue" element={<StaffLayout view="queue" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
