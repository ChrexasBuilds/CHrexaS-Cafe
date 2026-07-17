import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "../firebase";
import { setUser, setLoading } from "../store/authSlice";
import { Mail, Lock, User as UserIcon, ArrowRight, KeyRound } from "lucide-react";
import toast from "react-hot-toast";

export default function Auth() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  // Redux state
  const { user, loading: authLoading } = useSelector((state) => state.auth);

  // Auth View tabs: 'login' | 'register' | 'forgot'
  const [activeTab, setActiveTab] = useState("login");

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoadingState] = useState(false);

  // Redirect path: check if user came from checkout or profile, else home
  const from = location.state?.from?.pathname || "/";

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  // Create or sync user profile in Firestore users/{uid}
  const syncUserInFirestore = async (firebaseUser, customName = null) => {
    const userDocRef = doc(db, "users", firebaseUser.uid);
    const snap = await getDoc(userDocRef);

    if (!snap.exists()) {
      // First time user registration
      const newUserData = {
        name: customName || firebaseUser.displayName || "CHrexas Cafe Customer",
        email: firebaseUser.email,
        profilePicUrl: firebaseUser.photoURL || null,
        role: "customer", // Default customer role
        isBlocked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userDocRef, newUserData);
      dispatch(setUser({ uid: firebaseUser.uid, ...newUserData }));
    } else {
      // Sync local Redux state with Firestore
      const dbData = snap.data();
      if (dbData.isBlocked) {
        toast.error("Your account has been suspended by the administrator");
        return false;
      }
      dispatch(setUser({ uid: firebaseUser.uid, ...dbData }));
    }
    return true;
  };

  // -------------------------------------------------------------
  // PRIMARY METHOD: Google OAuth
  // -------------------------------------------------------------
  const handleGoogleLogin = async () => {
    setLoadingState(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const isAllowed = await syncUserInFirestore(result.user);
      if (isAllowed) {
        toast.success(`Welcome, ${result.user.displayName}!`, { icon: "👋" });
        navigate(from, { replace: true });
      }
    } catch (err) {
      console.error("Google sign in failure:", err);
      toast.error(err.message || "Failed to log in with Google");
    } finally {
      setLoadingState(false);
    }
  };

  // -------------------------------------------------------------
  // SECONDARY METHODS: Email / Password
  // -------------------------------------------------------------
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please fill in email and password");
      return;
    }

    setLoadingState(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const isAllowed = await syncUserInFirestore(result.user);
      if (isAllowed) {
        toast.success("Logged in successfully!");
        navigate(from, { replace: true });
      }
    } catch (err) {
      console.error("Email login failure:", err);
      toast.error("Invalid email or password");
    } finally {
      setLoadingState(false);
    }
  };

  const handleEmailRegister = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoadingState(true);
    try {
      // 1. Create Auth user
      const result = await createUserWithEmailAndPassword(auth, email, password);

      // 2. Set profile displayName
      await updateProfile(result.user, { displayName: name });

      // 3. Create document in Firestore users/{uid}
      await syncUserInFirestore(result.user, name);

      toast.success("Account registered successfully!");
      navigate(from, { replace: true });
    } catch (err) {
      console.error("Email registration failure:", err);
      if (err.code === "auth/email-already-in-use") {
        toast.error("This email is already in use");
      } else {
        toast.error(err.message || "Failed to register account");
      }
    } finally {
      setLoadingState(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    setLoadingState(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success("Password reset email sent! Check your inbox.");
      setActiveTab("login");
    } catch (err) {
      console.error("Password reset failure:", err);
      toast.error("Failed to send password reset email. Check details.");
    } finally {
      setLoadingState(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 font-inter">
      <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        
        {/* Tab switch headers */}
        {activeTab !== "forgot" && (
          <div className="flex border-b border-gray-100 bg-gray-50 p-1.5 rounded-2xl">
            <button
              onClick={() => setActiveTab("login")}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition ${
                activeTab === "login"
                  ? "bg-primary text-white shadow shadow-primary/10"
                  : "text-gray-500 hover:text-charcoal hover:bg-gray-100"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setActiveTab("register")}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition ${
                activeTab === "register"
                  ? "bg-primary text-white shadow shadow-primary/10"
                  : "text-gray-500 hover:text-charcoal hover:bg-gray-100"
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Tab content view 1: SIGN IN */}
        {activeTab === "login" && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-black font-poppins text-charcoal">Welcome Back</h2>
              <p className="text-xs text-gray-400 mt-1">Log in to manage orders and checkout instantly</p>
            </div>

            {/* Google OAuth primary button */}
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-3 bg-gray-50 border border-gray-200 hover:bg-gray-100/80 text-charcoal font-semibold py-3 rounded-xl transition text-xs shadow-sm"
            >
              <svg className="w-[18px] h-[18px] text-primary" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 5.92 1 12s4.92 11 11.24 11c6.6 0 11-4.64 11-11.19 0-.75-.08-1.32-.18-1.81H12.24z"/>
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center justify-between text-xs text-gray-300 font-semibold my-2">
              <div className="flex-1 h-px bg-gray-150" />
              <span className="px-3 uppercase">or</span>
              <div className="flex-1 h-px bg-gray-150" />
            </div>

            {/* Email form */}
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("forgot")}
                className="text-xs font-bold text-primary hover:underline block text-right mt-1"
              >
                Forgot Password?
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition text-xs flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Log In to Account</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Tab content view 2: REGISTER */}
        {activeTab === "register" && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-black font-poppins text-charcoal">Create Account</h2>
              <p className="text-xs text-gray-400 mt-1">Register to start ordering CHrexas Cafe deliciousness</p>
            </div>

            {/* Google OAuth primary button */}
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-3 bg-gray-50 border border-gray-200 hover:bg-gray-100/80 text-charcoal font-semibold py-3 rounded-xl transition text-xs shadow-sm"
            >
              <svg className="w-[18px] h-[18px] text-primary" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 5.92 1 12s4.92 11 11.24 11c6.6 0 11-4.64 11-11.19 0-.75-.08-1.32-.18-1.81H12.24z"/>
              </svg>
              <span>Sign Up with Google</span>
            </button>

            <div className="flex items-center justify-between text-xs text-gray-300 font-semibold my-2">
              <div className="flex-1 h-px bg-gray-150" />
              <span className="px-3 uppercase">or</span>
              <div className="flex-1 h-px bg-gray-150" />
            </div>

            <form onSubmit={handleEmailRegister} className="space-y-4">
              <div className="relative">
                <UserIcon className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <div className="relative">
                <Mail className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (Min 6 Characters)"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition text-xs flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Create Free Account</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Tab content view 3: FORGOT PASSWORD */}
        {activeTab === "forgot" && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-black font-poppins text-charcoal">Reset Password</h2>
              <p className="text-xs text-gray-400 mt-1">We'll send a password recovery email to your address</p>
            </div>

            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 text-gray-400" size={16} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition text-xs flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <KeyRound size={14} />
                    <span>Send Reset Email</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("login")}
                className="text-xs font-bold text-gray-400 hover:text-primary transition hover:underline block text-center w-full mt-2"
              >
                Back to Sign In
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
