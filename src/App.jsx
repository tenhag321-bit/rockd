import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/layout/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import Modal from "./components/Modal";

import { AppContext } from "./context/AppContext";
import { AuthProvider } from "./context/AuthContext";
import { ModalProvider } from "./context/ModalContext";
import { ThemeProvider } from "./context/ThemeContext";

import { isConfigured, configErrorMessage } from "./lib/supabaseClient";

// Lazy-loaded pages: keeps heavy chunks (recharts, papaparse) out of the initial bundle
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Budgets = lazy(() => import("./pages/Budgets"));
const Goals = lazy(() => import("./pages/Goals"));
const Settings = lazy(() => import("./pages/Settings"));
const Transaction = lazy(() => import("./pages/Transaction"));
const InsightsDashboard = lazy(() => import("./pages/InsightsDashboard"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const Profile = lazy(() => import("./pages/Profile"));
const Preferences = lazy(() => import("./pages/Preferences"));
const SignIn = lazy(() => import("./pages/SignIn"));
const SignUp = lazy(() => import("./pages/SignUp"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

function PageLoader() {
  return (
    <div
      aria-busy="true"
      style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh" }}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
    </div>
  );
}

function ConfigError() {
  return (
    <div
      style={{
        padding: "2rem",
        maxWidth: "600px",
        margin: "40px auto",
        fontFamily: "system-ui, sans-serif",
        lineHeight: 1.5,
      }}
    >
      <h1 style={{ color: "#ef4444", fontSize: "1.5rem", marginBottom: "1rem" }}>
        Configuration Error
      </h1>
      <p style={{ marginBottom: "1rem" }}>{configErrorMessage}</p>
      <div
        style={{
          background: "#1e293b",
          color: "#f8fafc",
          padding: "1rem",
          borderRadius: "8px",
          fontSize: "0.9rem",
        }}
      >
        <p style={{ margin: "0 0 0.5rem 0", fontWeight: "bold" }}>To fix this:</p>
        <ol style={{ margin: 0, paddingLeft: "1.5rem" }}>
          <li>Create a <code>.env</code> file in the root of the project</li>
          <li>Add your Supabase URL and Anon Key</li>
          <li>Restart the development server</li>
        </ol>
      </div>
    </div>
  );
}

export default function App() {
  if (!isConfigured) {
    return <ConfigError />;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContext>
          <ModalProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Public auth routes */}
                  <Route
                    path="/signin"
                    element={
                      <GuestRoute>
                        <SignIn />
                      </GuestRoute>
                    }
                  />
                  <Route
                    path="/signup"
                    element={
                      <GuestRoute>
                        <SignUp />
                      </GuestRoute>
                    }
                  />
                  <Route path="/reset-password" element={<ResetPassword />} />

                  {/* Protected routes */}
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <Layout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Dashboard />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="budgets" element={<Budgets />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="transaction" element={<Transaction />} />
                    <Route path="insights" element={<InsightsDashboard />} />
                    <Route path="goals" element={<Goals />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="preferences" element={<Preferences />} />
                    <Route path="help" element={<HelpCenter />} />
                  </Route>

                  {/* Catch-all */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
            <Modal />
          </ModalProvider>
        </AppContext>
      </AuthProvider>
    </ThemeProvider>
  );
}