import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { Header } from './components/Header.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { OfflineBanner } from './components/OfflineBanner.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { Login } from './pages/Login.jsx';
import { ChangePassword } from './pages/ChangePassword.jsx';
import { Home } from './pages/Home.jsx';
import { MyDocuments } from './pages/MyDocuments.jsx';
import { FamilyShared } from './pages/FamilyShared.jsx';
import { Upload } from './pages/Upload.jsx';
import { Help } from './pages/Help.jsx';
import { OfflineVault } from './pages/OfflineVault.jsx';
import { Profile } from './pages/Profile.jsx';
import { Admin } from './pages/Admin.jsx';
import { PublicShare } from './pages/PublicShare.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-[100dvh] bg-[#FBF8F1] text-[#1A1F36]">
          <Header />
          <OfflineBanner />
          <main className="pb-24 sm:pb-12">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/s/:token" element={<PublicShare />} />

              <Route
                path="/change-password"
                element={
                  <ProtectedRoute>
                    <ChangePassword />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Home />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/documents"
                element={
                  <ProtectedRoute>
                    <MyDocuments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family"
                element={
                  <ProtectedRoute>
                    <FamilyShared />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/upload"
                element={
                  <ProtectedRoute>
                    <Upload />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/help"
                element={
                  <ProtectedRoute>
                    <Help />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/offline"
                element={
                  <ProtectedRoute allowOffline>
                    <OfflineVault />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <Admin />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <MobileBottomNav />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
