import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Leaderboard from './pages/Leaderboard';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import AdminLocations from './pages/AdminLocations';
import AdminTrainers from './pages/AdminTrainers';
import TrainerDashboard from './pages/TrainerDashboard';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Layout() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/admin/login" element={<Login role="admin" />} />
            <Route path="/trainer/login" element={<Login role="trainer" />} />
            <Route
              path="/admin"
              element={(
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/admin/locations"
              element={(
                <ProtectedRoute role="admin">
                  <AdminLocations />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/admin/trainers"
              element={(
                <ProtectedRoute role="admin">
                  <AdminTrainers />
                </ProtectedRoute>
              )}
            />
            <Route
              path="/trainer"
              element={(
                <ProtectedRoute role="trainer">
                  <TrainerDashboard />
                </ProtectedRoute>
              )}
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
