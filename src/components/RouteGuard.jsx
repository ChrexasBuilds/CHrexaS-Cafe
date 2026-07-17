import React from "react";
import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";

export const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useSelector((state) => state.auth);
  const settings = useSelector((state) => state.menu.settings);
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-charcoal font-medium animate-pulse">Loading CHrexas Cafe...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Redirect to login page, saving the location they tried to go to
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (adminOnly && user.role !== "admin") {
    // If route requires admin and user is not admin, redirect to home
    return <Navigate to="/" replace />;
  }

  if (!adminOnly && user.isBlocked) {
    // Blocked users cannot place orders or view details
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border-t-4 border-primary">
          <div className="text-5xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-charcoal mb-2 font-poppins">Account Blocked</h2>
          <p className="text-gray-600 mb-6">Your account has been suspended by the administrator. If you believe this is an error, please contact support.</p>
          <a href={`tel:${settings?.phone || "+91 84828 65983"}`} className="inline-block bg-primary text-white py-3 px-6 rounded-xl font-medium hover:bg-primary-dark transition duration-300">
            Call Support
          </a>
        </div>
      </div>
    );
  }

  return children;
};
