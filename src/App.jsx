import React, { useEffect, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { Toaster } from "react-hot-toast";
import { auth, db } from "./firebase";
import { setUser, clearUser, setLoading } from "./store/authSlice";
import { setSettings } from "./store/menuSlice";

// Components
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ProtectedRoute } from "./components/RouteGuard";

// Lazy Loaded Pages
const Home = lazy(() => import("./pages/Home"));
const Menu = lazy(() => import("./pages/Menu"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderConfirmed = lazy(() => import("./pages/OrderConfirmed"));
const OrderTracking = lazy(() => import("./pages/OrderTracking"));
const Profile = lazy(() => import("./pages/Profile"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Offers = lazy(() => import("./pages/Offers"));
const AuthPage = lazy(() => import("./pages/Auth"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));

export default function App() {
  const dispatch = useDispatch();
  const settings = useSelector((state) => state.menu.settings);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    // 1. Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      dispatch(setLoading(true));
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            dispatch(
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName || userData.name,
                photoURL: firebaseUser.photoURL || userData.profilePicUrl,
                ...userData,
              })
            );
          } else {
            // Document might not exist if user is registering.
            // Register flow will create the Firestore doc.
            dispatch(
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                role: "customer",
                isBlocked: false,
              })
            );
          }
        } catch (e) {
          console.error("Error fetching user data from firestore:", e);
        }
      } else {
        dispatch(clearUser());
      }
    });

    // 2. Settings Loader
    const loadSettings = async () => {
      try {
        const configRef = doc(db, "settings", "config");
        const configSnap = await getDoc(configRef);
        if (configSnap.exists()) {
          dispatch(
            setSettings({
              settings: configSnap.data(),
              timestamp: Date.now(),
            })
          );
        }
      } catch (e) {
        console.error("Error loading restaurant settings:", e);
      }
    };

    loadSettings();
    return () => unsubscribe();
  }, [dispatch]);

  // Loading spinner during app loading
  const pageLoading = (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-charcoal font-medium animate-pulse">Loading Page...</p>
      </div>
    </div>
  );

  // Check Maintenance Mode
  const isMaintenance = settings?.isMaintenanceMode === true;
  const isAdmin = user?.role === "admin";

  if (isMaintenance && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 text-center">
        <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl max-w-lg w-full border-t-8 border-primary">
          <div className="text-6xl mb-6 animate-bounce">🚧</div>
          <h1 className="text-3xl font-black font-poppins text-charcoal mb-4">We are Closed for Maintenance</h1>
          <p className="text-gray-600 mb-8 leading-relaxed font-inter">
            {settings?.restaurantName || "CHrexas Cafe"} is currently updating its kitchen or menu systems.
            We will be back online shortly to serve you fresh food! Please call us if you have questions.
          </p>
          {settings?.phone && (
            <a
              href={`tel:${settings.phone.replace(/\s+/g, "")}`}
              className="inline-block bg-primary text-white py-3 px-8 rounded-xl font-bold hover:bg-primary-dark transition shadow-lg shadow-primary/25"
            >
              Call Us: {settings.phone}
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        {/* Padding-top to avoid header overlap */}
        <main className="flex-grow pt-[80px]">
          <Suspense fallback={pageLoading}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/offers" element={<Offers />} />
              <Route path="/auth" element={<AuthPage />} />

              {/* Protected Customer Routes */}
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <Checkout />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/order-confirmed/:orderId"
                element={
                  <ProtectedRoute>
                    <OrderConfirmed />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/track-order/:orderId"
                element={
                  <ProtectedRoute>
                    <OrderTracking />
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

              {/* Protected Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
      
      {/* Toast Notifications */}
      <Toaster position="bottom-center" reverseOrder={false} />
    </Router>
  );
}
