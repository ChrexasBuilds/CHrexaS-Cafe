import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { setCategories, setMenuItems } from "../store/menuSlice";
import {
  setOrderMode,
  setDeliveryAddress,
  setPickupTime,
  setDineInGuests,
  setSpecialDineInRequest,
} from "../store/orderModeSlice";
import { applyCoupon } from "../store/cartSlice";
import { QuickViewModal } from "../components/QuickViewModal";
import { CardSkeleton } from "../components/Skeleton";
import {
  MapPin,
  Clock,
  Users,
  Compass,
  Star,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  MessageCircle,
  Phone,
  Sparkles,
  Smartphone,
  Download,
  Check,
  Share,
} from "lucide-react";
import toast from "react-hot-toast";
import { isAddressInUmbraj } from "../utils/address";

// Helper for fetching Firestore documents with a timeout (prevents hanging offline requests)
const getDocsWithTimeout = async (q, timeoutMs = 2500) => {
  return Promise.race([
    getDocs(q),
    new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore request timeout")), timeoutMs))
  ]);
};

export default function Home() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state
  const { categories, menuItems, settings, categoriesFetchedAt, menuItemsFetchedAt } = useSelector(
    (state) => state.menu
  );
  const orderMode = useSelector((state) => state.orderMode);

  // Local state
  const [banners, setBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [coupons, setCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);

  // Active banner slide
  const [activeSlide, setActiveSlide] = useState(0);
  const bannerInterval = useRef(null);

  // Active coupon slide
  const [couponSlide, setCouponSlide] = useState(0);

  // Active review slide
  const [reviewSlide, setReviewSlide] = useState(0);

  // Quick view item state
  const [selectedQuickViewItem, setSelectedQuickViewItem] = useState(null);

  // Floating button state
  const [showBackToTop, setShowBackToTop] = useState(false);

  // PWA Installer states
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone (installed) mode
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (!deferredPrompt) {
      toast.success("To install: Tap your browser's menu (three dots) and select 'Add to Home screen' or 'Install app'.", { duration: 6000 });
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast.success("Thank you for installing CHrexas Cafe!");
    }
  };

  // Fetch Banners, Coupons, Reviews, and Menu cache
  useEffect(() => {
    fetchBanners();
    fetchCoupons();
    fetchReviews();
    checkAndFetchMenuCache();

    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearInterval(bannerInterval.current);
    };
  }, []);

  // Banner autoplay
  useEffect(() => {
    if (banners.length > 0) {
      clearInterval(bannerInterval.current);
      bannerInterval.current = setInterval(() => {
        setActiveSlide((prev) => (prev + 1) % banners.length);
      }, 5000);
    }
  }, [banners]);

  const fetchBanners = async () => {
    setBannersLoading(true);
    const fallbackBanners = [
      {
        imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200",
        title: "Freshly Baked Pizzas",
        subtitle: "Try our new double cheese garlic specials. Handcrafted with love.",
        linkUrl: "/menu",
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1200",
        title: "Juicy Charcoal Burgers",
        subtitle: "Get free fries & dip on your first takeaway order. Limited time only.",
        linkUrl: "/menu",
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1200",
        title: "Authentic Smoked BBQ Platter",
        subtitle: "Dine-in specials prepared by our top chef. Best taste guaranteed.",
        linkUrl: "/menu",
      },
    ];

    try {
      const q = query(collection(db, "banners"), where("isActive", "==", true), orderBy("sortOrder", "asc"));
      const snap = await getDocsWithTimeout(q);
      const list = snap.docs.map((d) => d.data());
      if (list.length > 0) {
        setBanners(list);
      } else {
        setBanners(fallbackBanners);
      }
    } catch (e) {
      console.error("Error loading banners, loading fallback defaults:", e);
      setBanners(fallbackBanners);
    } finally {
      setBannersLoading(false);
    }
  };

  const fetchCoupons = async () => {
    setCouponsLoading(true);
    try {
      const q = query(collection(db, "coupons"), where("isActive", "==", true), limit(10));
      const snap = await getDocsWithTimeout(q);
      const list = snap.docs.map((d) => d.data());
      setCoupons(list);
    } catch (e) {
      console.error("Error loading coupons:", e);
    } finally {
      setCouponsLoading(false);
    }
  };

  const fetchReviews = async () => {
    setReviewsLoading(true);
    try {
      const q = query(collection(db, "reviews"), where("isApproved", "==", true), orderBy("createdAt", "desc"), limit(10));
      const snap = await getDocsWithTimeout(q);
      const list = snap.docs.map((d) => d.data());
      setReviews(list);
    } catch (e) {
      console.error("Error loading reviews:", e);
    } finally {
      setReviewsLoading(false);
    }
  };

  const checkAndFetchMenuCache = async () => {
    const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache expiry
    const now = Date.now();

    const needCategories = !categoriesFetchedAt || now - categoriesFetchedAt > CACHE_DURATION;
    const needMenuItems = !menuItemsFetchedAt || now - menuItemsFetchedAt > CACHE_DURATION;

    if (needCategories || needMenuItems) {
      setMenuLoading(true);
      try {
        if (needCategories) {
          const catSnap = await getDocsWithTimeout(
            query(collection(db, "categories"), where("isActive", "==", true), orderBy("sortOrder", "asc"))
          );
          const catList = catSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          dispatch(setCategories({ categories: catList, timestamp: now }));
        }

        if (needMenuItems) {
          const itemSnap = await getDocsWithTimeout(
            query(collection(db, "menuItems"), where("isDeleted", "==", false), where("isAvailable", "==", true))
          );
          const itemList = itemSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          dispatch(setMenuItems({ menuItems: itemList, timestamp: now }));
        }
      } catch (e) {
        console.error("Error loading categories or menu items:", e);
      } finally {
        setMenuLoading(false);
      }
    }
  };

  // Order mode handler
  const handleModeChange = (mode) => {
    dispatch(setOrderMode(mode));
    toast.success(`Switched ordering mode to ${mode === "dineIn" ? "Dine-In" : mode}`, {
      duration: 1500,
    });
  };

  // Apply Coupon
  const handleApplyCoupon = (coupon) => {
    dispatch(applyCoupon(coupon));
    toast.success(`Coupon "${coupon.code}" selected! Will apply at checkout.`, {
      icon: "🎉",
    });
  };

  // Navigation filtering
  const handleCategoryClick = (categoryName) => {
    navigate(`/menu?category=${encodeURIComponent(categoryName)}`);
  };

  // Scroll to top handler
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Bestsellers list
  const bestsellers = menuItems
    .filter((item) => item.isFeatured)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 10);

  // Formatted price helper
  const formatPrice = (paise) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  return (
    <div className="relative font-inter bg-gray-50 pb-16">
      {/* 3.2 HERO BANNER SECTION */}
      <section className="relative h-[450px] md:h-[550px] overflow-hidden bg-charcoal">
        {bannersLoading ? (
          <div className="w-full h-full bg-gray-900 skeleton"></div>
        ) : (
          banners.map((slide, idx) => (
            <div
              key={idx}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                idx === activeSlide ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            >
              {/* Overlay background */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent z-10" />
              <img
                src={slide.imageUrl}
                alt={slide.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 z-20 flex flex-col justify-center px-4 md:px-16 lg:px-24 max-w-4xl text-white">
                <span className="text-secondary font-bold text-xs md:text-sm tracking-widest uppercase mb-3 flex items-center gap-1.5 font-poppins">
                  <Sparkles size={16} /> fresh & delicious
                </span>
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black font-poppins mb-4 tracking-wide leading-tight drop-shadow-md">
                  {slide.title}
                </h1>
                <p className="text-sm md:text-lg text-gray-300 mb-8 max-w-2xl leading-relaxed drop-shadow">
                  {slide.subtitle}
                </p>
                <div>
                  <Link
                    to={slide.linkUrl || "/menu"}
                    className="inline-flex items-center space-x-2 bg-primary hover:bg-primary-dark text-white font-bold py-3 px-8 rounded-xl transition duration-300 shadow-xl shadow-primary/30"
                  >
                    <span>Order Now</span>
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}

        {/* Carousel Indicators */}
        {banners.length > 1 && (
          <div className="absolute bottom-6 right-6 z-20 flex space-x-2">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                  idx === activeSlide ? "bg-primary w-6" : "bg-white/50"
                }`}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3.3 ORDER MODE SELECTOR (Persistent widget card overlaying banner bottom) */}
      <div className="max-w-4xl mx-auto px-4 -mt-16 md:-mt-24 relative z-30">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 md:p-8">
          <div className="text-center mb-5">
            <h2 className="text-xl md:text-2xl font-black font-poppins text-charcoal">
              Order Online From CHrexas Cafe
            </h2>
            <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wider">
              💵 Cash on Delivery Only &bull; Express Preparation
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex border-b border-gray-100 mb-6 bg-gray-50 p-1.5 rounded-2xl">
            <button
              onClick={() => handleModeChange("delivery")}
              className={`flex-1 flex items-center justify-center space-x-2 py-3.5 rounded-xl font-bold text-xs md:text-sm transition font-poppins ${
                orderMode.mode === "delivery"
                  ? "bg-primary text-white shadow-lg shadow-primary/20"
                  : "text-charcoal hover:bg-gray-150"
              }`}
            >
              <span>🛵 Delivery</span>
            </button>
            <button
              onClick={() => handleModeChange("takeaway")}
              className={`flex-1 flex items-center justify-center space-x-2 py-3.5 rounded-xl font-bold text-xs md:text-sm transition font-poppins ${
                orderMode.mode === "takeaway"
                  ? "bg-primary text-white shadow-lg shadow-primary/20"
                  : "text-charcoal hover:bg-gray-150"
              }`}
            >
              <span>🏃 Takeaway</span>
            </button>
            <button
              onClick={() => handleModeChange("dineIn")}
              className={`flex-1 flex items-center justify-center space-x-2 py-3.5 rounded-xl font-bold text-xs md:text-sm transition font-poppins ${
                orderMode.mode === "dineIn"
                  ? "bg-primary text-white shadow-lg shadow-primary/20"
                  : "text-charcoal hover:bg-gray-150"
              }`}
            >
              <span>🍽️ Dine-In</span>
            </button>
          </div>

          {/* Mode Inputs */}
          <div>
            {orderMode.mode === "delivery" && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-charcoal flex items-center space-x-1.5 uppercase tracking-wider">
                  <MapPin size={14} className="text-primary" />
                  <span>Enter Delivery Address</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={orderMode.deliveryAddress}
                    onChange={(e) => dispatch(setDeliveryAddress(e.target.value))}
                    placeholder="Type flat, building, street, landmark manually..."
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary text-charcoal"
                  />
                  <button
                    onClick={() => {
                      const addr = (orderMode.deliveryAddress || "").trim();
                      if (!addr) {
                        toast.error("Please enter your delivery address");
                        return;
                      }
                      if (!isAddressInUmbraj(addr)) {
                        toast.error("We only deliver to Umbraj (415109). Please enter a valid address.");
                        return;
                      }
                      navigate("/menu");
                    }}
                    className="bg-secondary hover:bg-secondary-dark text-white font-bold py-3 px-6 rounded-xl text-sm transition shadow-lg shadow-secondary/10 whitespace-nowrap"
                  >
                    Explore Menu
                  </button>
                </div>
              </div>
            )}

            {orderMode.mode === "takeaway" && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-charcoal flex items-center space-x-1.5 uppercase tracking-wider">
                  <Clock size={14} className="text-primary" />
                  <span>Pickup Time Preference</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  <input
                    type="time"
                    value={orderMode.pickupTime}
                    onChange={(e) => dispatch(setPickupTime(e.target.value))}
                    placeholder="Choose time (e.g. 20 minutes from now)"
                    className="w-full sm:flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary text-charcoal"
                  />
                  <span className="text-xs text-gray-500 font-semibold italic text-center">
                    Default pickup in 20 minutes
                  </span>
                  <button
                    onClick={() => navigate("/menu")}
                    className="w-full sm:w-auto bg-secondary hover:bg-secondary-dark text-white font-bold py-3 px-6 rounded-xl text-sm transition"
                  >
                    Go To Menu
                  </button>
                </div>
              </div>
            )}

            {orderMode.mode === "dineIn" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-charcoal flex items-center space-x-1.5 uppercase tracking-wider">
                    <Users size={14} className="text-primary" />
                    <span>Number of Guests</span>
                  </label>
                  <select
                    value={orderMode.dineInGuests}
                    onChange={(e) => dispatch(setDineInGuests(Number(e.target.value)))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary text-charcoal"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold text-charcoal flex items-center space-x-1.5 uppercase tracking-wider">
                    <span>Dine-In Special Notes</span>
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={orderMode.specialDineInRequest || ""}
                      onChange={(e) => dispatch(setSpecialDineInRequest(e.target.value))}
                      placeholder="e.g. Birthday celebrations, window side seat request..."
                      className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary text-charcoal"
                    />
                    <button
                      onClick={() => navigate("/menu")}
                      className="bg-secondary hover:bg-secondary-dark text-white font-bold py-3 px-6 rounded-xl text-sm transition whitespace-nowrap"
                    >
                      Start Order
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3.4 OFFERS & COUPONS CAROUSEL */}
      {coupons.length > 0 && (
        <section className="mt-16 max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-black font-poppins text-charcoal">Mega Offers & Deals</h2>
              <p className="text-xs text-gray-400 font-medium">Grab the best promo codes for your next order</p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCouponSlide((prev) => Math.max(0, prev - 1))}
                disabled={couponSlide === 0}
                className="p-2 rounded-full border border-gray-200 bg-white text-charcoal hover:bg-primary hover:text-white transition disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-charcoal"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setCouponSlide((prev) => Math.min(coupons.length - 1, prev + 1))}
                disabled={couponSlide >= coupons.length - 1}
                className="p-2 rounded-full border border-gray-200 bg-white text-charcoal hover:bg-primary hover:text-white transition disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-charcoal"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${couponSlide * 280}px)` }}
            >
              {coupons.map((coupon) => (
                <div
                  key={coupon.code}
                  className="w-[260px] flex-shrink-0 bg-white border border-gray-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition mr-5 flex flex-col justify-between border-t-4 border-secondary"
                >
                  <div>
                    <span className="text-[10px] bg-secondary/15 text-secondary font-black px-2.5 py-1 rounded-full uppercase tracking-wider font-poppins">
                      CODE: {coupon.code}
                    </span>
                    <h3 className="font-bold font-poppins text-charcoal text-base mt-3 leading-snug">
                      {coupon.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-2 leading-relaxed line-clamp-2">
                      {coupon.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <div>
                      <p className="text-[9px] text-gray-400 font-semibold uppercase">Min Order</p>
                      <p className="text-xs font-bold text-charcoal">{formatPrice(coupon.minOrderAmount)}</p>
                    </div>
                    <button
                      onClick={() => handleApplyCoupon(coupon)}
                      className="bg-primary hover:bg-primary-dark text-white text-xs font-bold py-2 px-4 rounded-xl transition"
                    >
                      Grab Deal
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3.5 MENU CATEGORY QUICK ACCESS (Icon Grid) */}
      <section className="mt-20 max-w-7xl mx-auto px-4 md:px-8">
        <div className="text-center mb-10">
          <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Explore menu</span>
          <h2 className="text-3xl font-black font-poppins text-charcoal mt-1">Browse By Categories</h2>
          <div className="w-16 h-1 bg-primary mx-auto mt-3 rounded-full" />
        </div>

        {menuLoading && categories.length === 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-28 bg-white rounded-2xl border border-gray-100 skeleton"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => handleCategoryClick(cat.name)}
                className="bg-white border border-gray-100 rounded-3xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:shadow-lg hover:border-primary/20 transition-all duration-300 group"
              >
                <div className="w-14 h-14 rounded-full overflow-hidden bg-primary/5 flex items-center justify-center group-hover:scale-110 transition duration-300">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover" />
                  ) : (
                    <Compass size={24} className="text-primary" />
                  )}
                </div>
                <span className="text-xs font-bold font-poppins text-charcoal mt-3 group-hover:text-primary transition duration-200">
                  {cat.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3.6 BESTSELLER SECTION */}
      <section className="mt-20 max-w-7xl mx-auto px-4 md:px-8">
        <div className="flex justify-between items-end mb-8 border-b border-gray-100 pb-4">
          <div>
            <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Chef's choice</span>
            <h2 className="text-3xl font-black font-poppins text-charcoal mt-1">Our Bestsellers</h2>
          </div>
          <Link
            to="/menu"
            className="flex items-center space-x-1.5 text-primary hover:text-primary-dark font-bold text-sm transition"
          >
            <span>See Full Menu</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {menuLoading && bestsellers.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestsellers.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-gray-200/60 transition-all duration-300 group cursor-pointer"
                onClick={() => setSelectedQuickViewItem(item)}
              >
                <div className="relative h-48 bg-gray-50 overflow-hidden">
                  {item.images && item.images.length > 0 ? (
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-lg">
                      {item.name}
                    </div>
                  )}


                </div>

                <div className="p-5 flex-grow flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold font-poppins text-charcoal text-base group-hover:text-primary transition truncate">
                        {item.name}
                      </h3>
                      <span className="font-black text-primary text-base pl-2">
                        {formatPrice(
                          item.discountedPrice !== null && item.discountedPrice !== undefined
                            ? item.discountedPrice
                            : item.price
                        )}
                      </span>
                    </div>

                    {/* Rating stars */}
                    <div className="flex items-center space-x-1 mt-1">
                      <div className="flex text-amber-400">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={12}
                            fill={star <= Math.round(item.rating || 0) ? "currentColor" : "none"}
                            className="text-amber-400"
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-charcoal">{item.rating || "0.0"}</span>
                    </div>

                    <p className="text-xs text-gray-500 mt-3 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
                    {item.discountedPrice && (
                      <span className="text-xs text-gray-400 line-through">
                        {formatPrice(item.price)}
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedQuickViewItem(item);
                      }}
                      className="bg-primary group-hover:bg-primary-dark text-white text-xs font-bold py-2 px-4 rounded-xl transition duration-300 ml-auto"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3.7 HOW IT WORKS SECTION */}
      <section className="mt-24 py-16 bg-charcoal text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-12">
            <span className="text-secondary font-bold text-xs uppercase tracking-widest font-poppins">Order lifecycle</span>
            <h2 className="text-3xl font-black font-poppins mt-1">How CHrexas Cafe Works</h2>
            <div className="w-16 h-1 bg-secondary mx-auto mt-3 rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/5 rounded-3xl p-6 border border-white/5 text-center space-y-4 hover:bg-white/10 transition">
              <div className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center text-xl font-bold mx-auto">
                1
              </div>
              <h3 className="text-lg font-bold font-poppins text-secondary">Browse & Customise</h3>
              <p className="text-sm text-gray-400 leading-relaxed font-inter">
                Choose your favorite meals from our extensive menu and customize add-ons, sizes, and spice levels.
              </p>
            </div>
            <div className="bg-white/5 rounded-3xl p-6 border border-white/5 text-center space-y-4 hover:bg-white/10 transition">
              <div className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center text-xl font-bold mx-auto">
                2
              </div>
              <h3 className="text-lg font-bold font-poppins text-secondary">Choose Ordering Context</h3>
              <p className="text-sm text-gray-400 leading-relaxed font-inter">
                Decide whether you want Home Delivery (type your address), Takeaway (choose pick up time) or Dine-In pre-orders.
              </p>
            </div>
            <div className="bg-white/5 rounded-3xl p-6 border border-white/5 text-center space-y-4 hover:bg-white/10 transition">
              <div className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center text-xl font-bold mx-auto">
                3
              </div>
              <h3 className="text-lg font-bold font-poppins text-secondary">Cash on Delivery (COD)</h3>
              <p className="text-sm text-gray-400 leading-relaxed font-inter">
                Complete checkout easily. Pay in cash directly at your doorstep, counter, or table. Absolutely secure!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3.8 TESTIMONIALS / REVIEWS SECTION */}
      {reviews.length > 0 && (
        <section className="mt-20 max-w-5xl mx-auto px-4 text-center">
          <div className="mb-10">
            <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Customer love</span>
            <h2 className="text-3xl font-black font-poppins text-charcoal mt-1">What Customers Say</h2>
          </div>

          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 relative max-w-3xl mx-auto">
            <div className="text-5xl text-primary/10 absolute top-6 left-6 font-serif">“</div>
            <div className="relative z-10 space-y-4">
              <div className="flex justify-center text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={16}
                    fill={star <= reviews[reviewSlide].rating ? "currentColor" : "none"}
                    className="text-amber-400"
                  />
                ))}
              </div>
              <p className="text-base text-gray-600 italic leading-relaxed font-inter">
                {reviews[reviewSlide].text}
              </p>
              <div>
                <h4 className="font-bold text-charcoal font-poppins">{reviews[reviewSlide].userName}</h4>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  Ordered: {reviews[reviewSlide].menuItemName}
                </p>
              </div>
            </div>

            <div className="flex justify-center space-x-2 mt-8">
              {reviews.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setReviewSlide(idx)}
                  className={`w-2.5 h-2.5 rounded-full transition ${
                    idx === reviewSlide ? "bg-primary w-5" : "bg-gray-200"
                  }`}
                  aria-label={`Review ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3.9 PWA APP INSTALL SECTION */}
      <section className="mt-24 max-w-7xl mx-auto px-4 md:px-8">
        <div className="bg-gradient-to-r from-primary to-primary-dark rounded-[40px] p-8 md:p-16 flex flex-col md:flex-row items-center justify-between text-white relative overflow-hidden shadow-2xl">
          <div className="space-y-6 md:max-w-xl">
            <span className="bg-white/15 text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider font-poppins flex items-center space-x-1.5 w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span>Progressive Web App (PWA) Mode</span>
            </span>
            <h2 className="text-3xl md:text-5xl font-black font-poppins leading-tight animate-fade-in">
              Install CHrexas Cafe Directly On Your Phone
            </h2>
            <p className="text-sm text-gray-200 leading-relaxed font-inter">
              Add CHrexas Cafe to your Home Screen in 1-click! Enjoy a super-fast, premium ordering experience without using Google Play Store or Apple App Store.
            </p>
            <ul className="space-y-2.5 text-sm text-gray-200 font-inter">
              <li className="flex items-center space-x-2.5">
                <span className="p-0.5 bg-white/10 rounded-full text-secondary flex items-center justify-center"><Check size={12} strokeWidth={3} /></span>
                <span><strong>No App Stores Required</strong> — Installs in seconds directly via browser</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <span className="p-0.5 bg-white/10 rounded-full text-secondary flex items-center justify-center"><Check size={12} strokeWidth={3} /></span>
                <span><strong>Super Lightweight</strong> — Zero storage waste, saves data & memory</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <span className="p-0.5 bg-white/10 rounded-full text-secondary flex items-center justify-center"><Check size={12} strokeWidth={3} /></span>
                <span><strong>Offline Availability</strong> — Load menu categories & track orders offline</span>
              </li>
            </ul>
            <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {isInstalled ? (
                <div className="bg-green-600/30 border border-green-500/50 px-5 py-3 rounded-2xl flex items-center space-x-2.5">
                  <span className="text-green-400">✔</span>
                  <span className="text-sm font-bold font-poppins uppercase tracking-wider">Running official App Mode</span>
                </div>
              ) : (
                <button
                  onClick={handleInstallClick}
                  className="bg-secondary hover:bg-secondary-dark text-white font-bold py-3.5 px-8 rounded-2xl transition duration-300 shadow-xl shadow-secondary/25 text-sm uppercase tracking-wider flex items-center space-x-2"
                >
                  <Download size={16} />
                  <span>Install Web App</span>
                </button>
              )}
              {!isInstalled && (
                <button
                  onClick={() => setShowIosGuide(true)}
                  className="text-xs font-bold text-gray-300 hover:text-white underline transition py-2"
                >
                  Using iPhone/Safari? Tap here
                </button>
              )}
            </div>
          </div>
          
          {/* Mockup Phone */}
          <div className="hidden lg:block relative mr-8 shrink-0">
            <div className="w-[240px] h-[480px] bg-charcoal rounded-[40px] border-[8px] border-gray-800 shadow-2xl overflow-hidden flex flex-col justify-between">
              <div className="h-6 bg-gray-850 flex items-center justify-center px-4">
                <div className="w-16 h-4 bg-black rounded-full" />
              </div>
              <div className="flex-1 bg-white p-4 flex flex-col justify-between items-center text-center">
                <div className="my-auto space-y-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-3xl mx-auto shadow-inner">
                    🟢
                  </div>
                  <div>
                    <p className="text-charcoal font-black font-poppins text-base mt-2">CHrexas Cafe</p>
                    <p className="text-[10px] text-gray-400 mt-1">100% Vegetarian Cafe</p>
                  </div>
                  <div className="inline-block bg-green-50 border border-green-200 text-green-800 px-3 py-1 rounded-full text-[9px] font-bold">
                    ✓ Installed Web App
                  </div>
                </div>
                <div className="w-full bg-primary text-white py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider mt-4">
                  Order COD Now
                </div>
              </div>
              <div className="h-4 bg-gray-800" />
            </div>
          </div>
        </div>
      </section>

      {/* iOS Safari PWA Installation Instructions Modal */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
            onClick={() => setShowIosGuide(false)}
          />
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative z-10 text-charcoal space-y-6">
            <button
              onClick={() => setShowIosGuide(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-charcoal p-1 rounded-full hover:bg-gray-100 transition"
            >
              ✕
            </button>
            <div className="text-center space-y-2">
              <span className="text-4xl">📱</span>
              <h3 className="text-lg font-black font-poppins">Install on iOS (Safari)</h3>
              <p className="text-xs text-gray-500 font-inter leading-relaxed">
                Apple requires installing Progressive Web Apps manually via Safari's Share menu. Follow these quick steps:
              </p>
            </div>
            
            <div className="space-y-4 font-inter">
              <div className="flex items-start space-x-3 text-xs">
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">1</span>
                <p className="pt-0.5">
                  Tap the <strong>Share</strong> button <span className="inline-block bg-gray-100 p-1.5 rounded-lg text-primary text-[10px] font-semibold"><Share size={12} className="inline mr-0.5" /> Share</span> in Safari's bottom navigation bar.
                </p>
              </div>
              <div className="flex items-start space-x-3 text-xs">
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">2</span>
                <p className="pt-0.5">
                  Scroll down the share options list and select <strong>"Add to Home Screen"</strong>.
                </p>
              </div>
              <div className="flex items-start space-x-3 text-xs">
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0">3</span>
                <p className="pt-0.5">
                  Tap <strong>"Add"</strong> in the top-right corner to place the app on your home screen.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIosGuide(false)}
              className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-xl transition text-xs uppercase tracking-wider font-poppins"
            >
              Got it, thanks!
            </button>
          </div>
        </div>
      )}

      {/* 3.10 STORE INFO STRIP */}
      <section className="mt-24 max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-6">
          <div>
            <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Our kitchen</span>
            <h2 className="text-3xl font-black font-poppins text-charcoal mt-1">Visit Our Cafe</h2>
            <div className="w-12 h-1 bg-primary mt-3 rounded-full" />
          </div>

          <p className="text-sm text-gray-500 leading-relaxed font-inter">
            Drop by for a cup of freshly brewed coffee or order online for premium fast delivery. We are open all days of the week!
          </p>

          <div className="space-y-4 font-inter text-sm text-charcoal font-medium">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                <MapPin size={18} />
              </div>
              <span>{settings?.address || "Near IDBI Bank, Umbraj, Maharashtra - 415109"}</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                <Phone size={18} />
              </div>
              <span>{settings?.phone || "+91 84828 65983"}</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                <Clock size={18} />
              </div>
              <span>Daily: 09:00 AM - 10:00 PM</span>
            </div>
          </div>
        </div>

        {/* Google Map iframe */}
        <div className="rounded-3xl overflow-hidden shadow-lg border border-gray-100 h-[300px] md:h-[350px]">
          <iframe
            src={
              settings?.googleMapsEmbedUrl ||
              "https://maps.google.com/maps?q=CHREXAS+Cafe+Umbraj&output=embed"
            }
            title="CHrexas Cafe Location Map"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {/* Floating Buttons: WhatsApp & Back to top */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col space-y-3">
        {showBackToTop && (
          <button
            onClick={scrollToTop}
            className="p-3 bg-charcoal text-white hover:bg-primary transition shadow-xl rounded-full focus:outline-none hover:scale-105 duration-200"
            aria-label="Back to Top"
          >
            <ArrowUp size={20} />
          </button>
        )}
        <a
          href={`https://wa.me/${settings?.whatsappNumber || "918482865983"}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-3 bg-green-600 text-white hover:bg-green-700 transition shadow-xl rounded-full focus:outline-none hover:scale-105 duration-200"
          aria-label="Contact on WhatsApp"
        >
          <MessageCircle size={20} />
        </a>
      </div>

      {/* Customize Quick View Modal */}
      {selectedQuickViewItem && (
        <QuickViewModal
          item={selectedQuickViewItem}
          isOpen={!!selectedQuickViewItem}
          onClose={() => setSelectedQuickViewItem(null)}
        />
      )}
    </div>
  );
}
