import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Leads from "./pages/Leads";
import Content from "./pages/Content";
import Tasks from "./pages/Tasks";
import Financials from "./pages/Finance";
import Team from "./pages/Team";
import SOPs from "./pages/SOPs";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const {
    user,
    authorized,
    loading,
    role,
  } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#25000E]">
        <p className="text-[#F8F3E7]">
          Loading...
        </p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>

        {/* LOGIN */}
        <Route
          path="/login"
          element={
            user && authorized ? (
              <Navigate
                to={
                  role === "EDITOR"
                    ? "/clients"
                    : "/"
                }
                replace
              />
            ) : (
              <Login />
            )
          }
        />

        {/* PROTECTED APP */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >

          {/* DASHBOARD */}
          <Route
            path="/"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* CLIENTS */}
          <Route
            path="/clients"
            element={
              <ProtectedRoute
                allowedRoles={["ADMIN", "EDITOR"]}
              >
                <Clients />
              </ProtectedRoute>
            }
          />

          {/* LEADS */}
          <Route
            path="/leads"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <Leads />
              </ProtectedRoute>
            }
          />

          {/* CONTENT */}
          <Route
            path="/content"
            element={
              <ProtectedRoute
                allowedRoles={["ADMIN", "EDITOR"]}
              >
                <Content />
              </ProtectedRoute>
            }
          />

          {/* TASKS */}
          <Route
            path="/tasks"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <Tasks />
              </ProtectedRoute>
            }
          />

          {/* FINANCE
              Payments + Expenses */}
          <Route
            path="/payments"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <Financials />
              </ProtectedRoute>
            }
          />

          {/* TEAM */}
          <Route
            path="/team"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <Team />
              </ProtectedRoute>
            }
          />

          {/* SOPS */}
          <Route
            path="/sops"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <SOPs />
              </ProtectedRoute>
            }
          />

        </Route>

        {/* FALLBACK */}
        <Route
          path="*"
          element={
            <Navigate
              to={
                role === "EDITOR"
                  ? "/clients"
                  : "/"
              }
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;