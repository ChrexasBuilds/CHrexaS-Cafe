import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Menu, X, ShoppingBag, User, LogOut, Shield } from "lucide-react";
import { CartSidebar } from "./CartSidebar";

export const Navbar = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { items } = useSelector((state) => state.cart);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  const activeClassName = "text-primary font-semibold border-b-2 border-primary pb-1";
  const inactiveClassName = "text-charcoal hover:text-primary font-medium transition duration-200 pb-1";

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full z-40 transition-all duration-300 ${
          isScrolled
            ? "bg-white shadow-md py-2 px-4 md:px-8 border-b border-gray-100"
            : "bg-white/95 backdrop-blur-md py-4 px-4 md:px-8 border-b border-gray-200"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl font-black font-poppins tracking-wider text-primary">
              CHREXAS<span className="text-secondary"> CAFE</span>
            </span>
          </Link>

          {/* Collapsed Navbar Mode (scroll > 100px): Logo + Cart only on mobile/desktop */}
          {!isScrolled ? (
            <>
              {/* Desktop Nav Links */}
              <nav className="hidden md:flex items-center space-x-8">
                <NavLink to="/menu" className={({ isActive }) => (isActive ? activeClassName : inactiveClassName)}>
                  Menu
                </NavLink>
                <NavLink to="/offers" className={({ isActive }) => (isActive ? activeClassName : inactiveClassName)}>
                  Offers
                </NavLink>
                <NavLink to="/about" className={({ isActive }) => (isActive ? activeClassName : inactiveClassName)}>
                  About Us
                </NavLink>
                <NavLink to="/contact" className={({ isActive }) => (isActive ? activeClassName : inactiveClassName)}>
                  Contact
                </NavLink>
              </nav>

              {/* Right Side Icons */}
              <div className="hidden md:flex items-center space-x-6">
                {/* Cart Toggle */}
                <button
                  onClick={() => setIsCartOpen(true)}
                  className="relative p-2 text-charcoal hover:text-primary transition-colors"
                  aria-label="Open Cart"
                >
                  <ShoppingBag size={24} />
                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full animate-bounce">
                      {totalItems}
                    </span>
                  )}
                </button>

                {/* Profile / Login */}
                {user ? (
                  <div className="flex items-center space-x-4">
                    {user.role === "admin" && (
                      <Link
                        to="/admin"
                        className="flex items-center space-x-1 text-secondary hover:text-secondary-dark font-medium border border-secondary px-3 py-1.5 rounded-lg transition"
                      >
                        <Shield size={16} />
                        <span>Admin</span>
                      </Link>
                    )}
                    <Link to="/profile" className="flex items-center space-x-2 text-charcoal hover:text-primary transition">
                      {user.profilePicUrl ? (
                        <img src={user.profilePicUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover border-2 border-primary" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center border-2 border-primary">
                          {user.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}
                        </div>
                      )}
                      <span className="font-semibold hidden lg:inline max-w-[120px] truncate">{user.name}</span>
                    </Link>
                  </div>
                ) : (
                  <Link
                    to="/auth"
                    className="bg-primary text-white py-2 px-6 rounded-xl font-medium hover:bg-primary-dark transition duration-300 shadow-lg shadow-primary/20"
                  >
                    Login
                  </Link>
                )}
              </div>

              {/* Mobile Hamburger & Cart */}
              <div className="flex items-center space-x-4 md:hidden">
                <button
                  onClick={() => setIsCartOpen(true)}
                  className="relative p-2 text-charcoal hover:text-primary transition-colors"
                  aria-label="Open Cart"
                >
                  <ShoppingBag size={24} />
                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                      {totalItems}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-2 text-charcoal hover:text-primary transition-colors"
                >
                  {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
              </div>
            </>
          ) : (
            /* COMPACT LOGO + CART ONLY ON SCROLL */
            <div className="flex items-center space-x-6">
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 text-charcoal hover:text-primary transition-colors flex items-center space-x-1"
                aria-label="Open Cart"
              >
                <ShoppingBag size={22} className="text-primary" />
                {totalItems > 0 ? (
                  <span className="bg-primary text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {totalItems} Items
                  </span>
                ) : (
                  <span className="text-sm font-medium text-gray-500">Cart Empty</span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Mobile Slide-in Drawer when NOT scrolled */}
        {!isScrolled && isMobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 py-4 px-4 space-y-4 absolute top-full left-0 w-full shadow-lg z-50 animate-in slide-in-from-top duration-300">
            <nav className="flex flex-col space-y-3">
              <Link
                to="/menu"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-charcoal font-medium text-lg hover:text-primary transition py-1"
              >
                Menu
              </Link>
              <Link
                to="/offers"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-charcoal font-medium text-lg hover:text-primary transition py-1"
              >
                Offers
              </Link>
              <Link
                to="/about"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-charcoal font-medium text-lg hover:text-primary transition py-1"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-charcoal font-medium text-lg hover:text-primary transition py-1"
              >
                Contact
              </Link>
            </nav>

            <div className="pt-4 border-t border-gray-100 flex flex-col space-y-3">
              {user ? (
                <>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center">
                      {user.name ? user.name.charAt(0).toUpperCase() : <User size={18} />}
                    </div>
                    <div>
                      <p className="font-semibold text-charcoal">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-center space-x-2 bg-secondary text-white py-2 rounded-xl font-medium hover:bg-secondary-dark transition"
                    >
                      <Shield size={18} />
                      <span>Go to Admin Panel</span>
                    </Link>
                  )}
                  <Link
                    to="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-center space-x-2 bg-gray-100 text-charcoal py-2 rounded-xl font-medium hover:bg-gray-200 transition"
                  >
                    <User size={18} />
                    <span>My Profile & Orders</span>
                  </Link>
                </>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="bg-primary text-white text-center py-2.5 rounded-xl font-medium hover:bg-primary-dark transition shadow-lg shadow-primary/10"
                >
                  Login / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Cart Sidebar */}
      <CartSidebar isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
};
