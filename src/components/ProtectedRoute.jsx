import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({
  children,
  allowedRoles,
}) => {
  const {
    user,
    role,
    authorized,
    loading,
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

  if (!user || !authorized) {
    return <Navigate to="/login" replace />;
  }

  // If this route has role restrictions,
  // check whether the user's role is allowed.
  if (
    allowedRoles &&
    !allowedRoles.includes(role)
  ) {
    return <Navigate to="/clients" replace />;
  }

  return children;
};

export default ProtectedRoute;