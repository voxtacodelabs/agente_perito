import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { PublicHeader } from "./components/PublicHeader";
import { SiteFooter } from "./components/SiteFooter";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { DashboardLayout } from "./components/DashboardLayout";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { KnowledgeBase } from "./pages/KnowledgeBase";
import { Plans } from "./pages/Plans";
import { Contact } from "./pages/Contact";
import { DashboardChat } from "./pages/DashboardChat";
import { DashboardCalculator } from "./pages/DashboardCalculator";
import { DashboardBilling } from "./pages/DashboardBilling";

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      {children}
      <SiteFooter />
    </>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => window.scrollTo(0, 0), [pathname]);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<PublicLayout><Landing /></PublicLayout>} />
          <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
          <Route path="/cadastro" element={<PublicLayout><Signup /></PublicLayout>} />
          <Route path="/base-de-conhecimento" element={<PublicLayout><KnowledgeBase /></PublicLayout>} />
          <Route path="/planos" element={<PublicLayout><Plans /></PublicLayout>} />
          <Route path="/contato" element={<PublicLayout><Contact /></PublicLayout>} />

          <Route
            path="/dashboard/chat"
            element={
              <ProtectedRoute>
                <PublicHeader />
                <DashboardLayout>
                  <DashboardChat />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/calculadora"
            element={
              <ProtectedRoute>
                <PublicHeader />
                <DashboardLayout>
                  <DashboardCalculator />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/planos"
            element={
              <ProtectedRoute>
                <PublicHeader />
                <DashboardLayout>
                  <DashboardBilling />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
