import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import ChatbotWidget from './components/ChatbotWidget';

// Pages publiques
import Home from './pages/public/Home';
import Catalogue from './pages/public/Catalogue';
import BookDetail from './pages/public/BookDetail';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import Contact from './pages/public/Contact';

// Pages étudiant
import StudentDashboard from './pages/student/Dashboard';
import StudentLoans from './pages/student/Loans';
import StudentHistory from './pages/student/History';
import StudentProfile from './pages/student/Profile';

// Pages admin
import AdminDashboard from './pages/admin/Dashboard';
import AdminBooks from './pages/admin/Books';
import AdminCategories from './pages/admin/Categories';
import AdminStudents from './pages/admin/Students';
import AdminReservations from './pages/admin/Reservations';
import AdminLoans from './pages/admin/Loans';
import AdminMessages from './pages/admin/Messages';

export default function App() {
  const location = useLocation();

  return (
    <div className="app-shell">
      <Navbar />
      <ToastContainer />

      <main className="main-content page-transition" key={location.pathname}>
        <Routes>
          {/* Zone publique */}
          <Route path="/" element={<Home />} />
          <Route path="/catalogue" element={<Catalogue />} />
          <Route path="/catalogue/:id" element={<BookDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/contact" element={<Contact />} />

          {/* Espace étudiant (protégé) */}
          <Route
            path="/etudiant/dashboard"
            element={
              <ProtectedRoute role="etudiant">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/etudiant/emprunts"
            element={
              <ProtectedRoute role="etudiant">
                <StudentLoans />
              </ProtectedRoute>
            }
          />
          <Route
            path="/etudiant/historique"
            element={
              <ProtectedRoute role="etudiant">
                <StudentHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/etudiant/profil"
            element={
              <ProtectedRoute role="etudiant">
                <StudentProfile />
              </ProtectedRoute>
            }
          />

          {/* Espace administrateur (protégé) */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/livres"
            element={
              <ProtectedRoute role="admin">
                <AdminBooks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute role="admin">
                <AdminCategories />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/etudiants"
            element={
              <ProtectedRoute role="admin">
                <AdminStudents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reservations"
            element={
              <ProtectedRoute role="admin">
                <AdminReservations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/emprunts"
            element={
              <ProtectedRoute role="admin">
                <AdminLoans />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/messages"
            element={
              <ProtectedRoute role="admin">
                <AdminMessages />
              </ProtectedRoute>
            }
          />

          {/* Redirection par défaut */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />
      <ChatbotWidget />
    </div>
  );
}
