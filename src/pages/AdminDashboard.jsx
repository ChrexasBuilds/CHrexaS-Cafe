import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  writeBatch,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import { setSettings } from "../store/menuSlice";
import {
  LayoutDashboard,
  ShoppingBag,
  Utensils,
  Tag,
  Users,
  Image as ImageIcon,
  MessageSquare,
  Settings as SettingsIcon,
  Download,
  Check,
  X,
  Printer,
  ChevronDown,
  Plus,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
} from "lucide-react";
import toast from "react-hot-toast";
import Papa from "papaparse";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state
  const { user } = useSelector((state) => state.auth);
  const currentSettings = useSelector((state) => state.menu.settings);

  // Active Admin Tabs: 'overview' | 'orders' | 'menu' | 'coupons' | 'customers' | 'banners' | 'reviews' | 'reports' | 'settings'
  const [activeTab, setActiveTab] = useState("overview");

  // Local States - Overview Stats
  const [todayOrders, setTodayOrders] = useState([]);
  const [stats, setStats] = useState({
    pending: 0,
    accepted: 0,
    cancelled: 0,
    total: 0,
  });
  const [topItems, setTopItems] = useState([]);

  // Local States - Orders Manager
  const [orders, setOrders] = useState([]);
  const [ordersFilter, setOrdersFilter] = useState("all"); // 'all' | 'pending' | 'accepted' | 'not_available'
  const [orderSearchId, setOrderSearchId] = useState("");
  const [selectedOrderForBill, setSelectedOrderForBill] = useState(null);
  
  // Accept Order Popup Modal states
  const [acceptingOrderId, setAcceptingOrderId] = useState(null);
  const [estMinutes, setEstMinutes] = useState(30);

  // Reject Order Popup Modal states
  const [rejectingOrderId, setRejectingOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  // Local States - Menu Manager
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  
  // Menu Item Form states
  const [menuFormOpen, setMenuFormOpen] = useState(false);
  const [editingMenuItemId, setEditingMenuItemId] = useState(null);
  const [menuName, setMenuName] = useState("");
  const [menuDesc, setMenuDesc] = useState("");
  const [menuPrice, setMenuPrice] = useState("");
  const [menuDiscPrice, setMenuDiscPrice] = useState("");
  const [menuCatId, setMenuCatId] = useState("");
  const [menuIsVeg, setMenuIsVeg] = useState(true);
  const [menuIsEgg, setMenuIsEgg] = useState(false);
  const [menuIsFeatured, setMenuIsFeatured] = useState(false);
  const [menuImageFile, setMenuImageFile] = useState(null);
  const [menuUploadUrl, setMenuUploadUrl] = useState("");
  
  // Category Form states
  const [catFormOpen, setCatFormOpen] = useState(false);
  const [catName, setCatName] = useState("");

  // Local States - Coupon Manager
  const [coupons, setCoupons] = useState([]);
  const [couponFormOpen, setCouponFormOpen] = useState(false);
  const [editingCouponCode, setEditingCouponCode] = useState("");
  
  // Coupon Form fields
  const [coupCode, setCoupCode] = useState("");
  const [coupTitle, setCoupTitle] = useState("");
  const [coupDesc, setCoupDesc] = useState("");
  const [coupType, setCoupType] = useState("percent"); // 'flat' | 'percent' | 'freeDel'
  const [coupValue, setCoupValue] = useState(0);
  const [coupMaxDiscount, setCoupMaxDiscount] = useState("");
  const [coupMinOrderAmount, setCoupMinOrderAmount] = useState(0);
  const [coupApplicableOn, setCoupApplicableOn] = useState("all");
  const [coupUsageLimit, setCoupUsageLimit] = useState("");
  const [coupPerUserLimit, setCoupPerUserLimit] = useState(1);
  const [coupExpiresAt, setCoupExpiresAt] = useState("");
  const [coupIsFeatured, setCoupIsFeatured] = useState(false);

  // Local States - Customer Manager
  const [customers, setCustomers] = useState([]);

  // Local States - Banners
  const [banners, setBanners] = useState([]);
  const [bannerFormOpen, setBannerFormOpen] = useState(false);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSub, setBannerSub] = useState("");
  const [bannerImageFile, setBannerImageFile] = useState(null);

  // Local States - Reviews
  const [reviews, setReviews] = useState([]);
  const [reviewReplyId, setReviewReplyId] = useState(null);
  const [reviewReplyText, setReviewReplyText] = useState("");

  // Local States - Settings Form
  const [setRestName, setSetRestName] = useState("");
  const [setRestAddress, setSetRestAddress] = useState("");
  const [setRestPhone, setSetRestPhone] = useState("");
  const [setRestEmail, setSetRestEmail] = useState("");
  const [setRestTagline, setSetRestTagline] = useState("");
  const [setGstPercent, setSetGstPercent] = useState(5);
  const [setDeliveryFee, setSetDeliveryFee] = useState(40);
  const [setFreeDelThreshold, setSetFreeDelThreshold] = useState(300);
  const [setMaintMode, setSetMaintMode] = useState(false);
  const [setWaNum, setSetWaNum] = useState("");
  const [setMapsUrl, setSetMapsUrl] = useState("");

  // Local States - Reports filters
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");

  // Loading flags
  const [loading, setLoading] = useState(true);

  // Auth safeguard check
  useEffect(() => {
    if (!user || user.role !== "admin") {
      navigate("/");
    }
  }, [user]);

  // Load Real-time listeners on mount
  useEffect(() => {
    if (!user || user.role !== "admin") return;

    // 1. Live orders listener (limit 50 active ones)
    const ordersQuery = query(
      collection(db, "orders"),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const unsubOrders = onSnapshot(ordersQuery, (snap) => {
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setOrders(list);
    });

    // 2. Today's orders stats listener
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayQuery = query(
      collection(db, "orders"),
      where("createdAt", ">=", Timestamp.fromDate(startOfDay)),
      orderBy("createdAt", "desc")
    );
    const unsubToday = onSnapshot(todayQuery, (snap) => {
      const todayList = snap.docs.map((doc) => doc.data());
      setTodayOrders(todayList);
      
      const counts = { pending: 0, accepted: 0, cancelled: 0, total: todayList.length };
      todayList.forEach((o) => {
        if (o.status === "pending") counts.pending++;
        else if (o.status === "accepted") counts.accepted++;
        else if (o.status === "not_available") counts.cancelled++;
      });
      setStats(counts);

      // Compute top 5 items client-side
      const itemCounts = {};
      todayList.forEach((order) => {
        if (order.status === "accepted") {
          order.items.forEach((item) => {
            itemCounts[item.name] = (itemCounts[item.name] || 0) + item.quantity;
          });
        }
      });
      const topList = Object.entries(itemCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      setTopItems(topList);
    });

    // 3. Categories & Menu Items CRUD sources
    const unsubCats = onSnapshot(
      query(collection(db, "categories"), orderBy("sortOrder", "asc")),
      (snap) => {
        setCategories(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    const unsubMenu = onSnapshot(
      query(collection(db, "menuItems"), where("isDeleted", "==", false), orderBy("sortOrder", "asc")),
      (snap) => {
        setMenuItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    // 4. Coupons
    const unsubCoupons = onSnapshot(
      query(collection(db, "coupons"), orderBy("createdAt", "desc")),
      (snap) => {
        setCoupons(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    // 5. Customers
    const unsubCusts = onSnapshot(
      query(collection(db, "users"), where("role", "==", "customer")),
      (snap) => {
        setCustomers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    // 6. Banners
    const unsubBanners = onSnapshot(
      query(collection(db, "banners"), orderBy("sortOrder", "asc")),
      (snap) => {
        setBanners(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    // 7. Reviews moderator
    const unsubReviews = onSnapshot(
      query(collection(db, "reviews"), orderBy("createdAt", "desc")),
      (snap) => {
        setReviews(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    // Pre-fill settings inputs
    if (currentSettings) {
      setSetRestName(currentSettings.restaurantName || "");
      setSetRestAddress(currentSettings.address || "");
      setSetRestPhone(currentSettings.phone || "");
      setSetRestEmail(currentSettings.email || "");
      setSetRestTagline(currentSettings.tagline || "");
      setSetGstPercent(currentSettings.gstPercent || 5);
      setSetDeliveryFee((currentSettings.deliveryFee || 0) / 100);
      setSetFreeDelThreshold((currentSettings.freeDeliveryThreshold || 0) / 100);
      setSetMaintMode(currentSettings.isMaintenanceMode || false);
      setSetWaNum(currentSettings.whatsappNumber || "");
      setSetMapsUrl(currentSettings.googleMapsEmbedUrl || "");
    }

    setLoading(false);

    return () => {
      unsubOrders();
      unsubToday();
      unsubCats();
      unsubMenu();
      unsubCoupons();
      unsubCusts();
      unsubBanners();
      unsubReviews();
    };
  }, [user, currentSettings]);

  if (!user || user.role !== "admin") return null;

  const formatPrice = (paise) => {
    if (paise === null || paise === undefined || isNaN(paise)) return "Pending";
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  // -------------------------------------------------------------
  // ORDERS MANAGEMENT ACTIONS
  // -------------------------------------------------------------
  const handleAcceptOrderSubmit = async () => {
    if (!acceptingOrderId) return;
    try {
      // Transition PENDING -> ACCEPTED
      const orderRef = doc(db, "orders", acceptingOrderId);
      await updateDoc(orderRef, {
        status: "accepted",
        estimatedMinutes: Number(estMinutes),
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast.success("Order accepted!");
      setAcceptingOrderId(null);
    } catch (e) {
      console.error(e);
      toast.error("Failed to accept order");
    }
  };

  const handleRejectOrderSubmit = async () => {
    if (!rejectingOrderId || !cancelReason.trim()) {
      toast.error("Please enter a reason");
      return;
    }
    try {
      // Transition PENDING/ACCEPTED -> NOT AVAILABLE
      const orderRef = doc(db, "orders", rejectingOrderId);
      await updateDoc(orderRef, {
        status: "not_available",
        cancelReason,
        rejectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast.success("Order marked as not available!");
      setRejectingOrderId(null);
      setCancelReason("");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update status");
    }
  };

  const printBill = (order) => {
    setSelectedOrderForBill(order);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  // -------------------------------------------------------------
  // MENU MANAGEMENT CRUD ACTIONS
  // -------------------------------------------------------------
  const handleSaveMenuItem = async (e) => {
    e.preventDefault();
    if (!menuName || !menuPrice || !menuCatId) {
      toast.error("Name, price, and category are required");
      return;
    }

    try {
      const basePrice = Math.round(Number(menuPrice) * 100);
      const discPrice = menuDiscPrice ? Math.round(Number(menuDiscPrice) * 100) : null;
      const catName = categories.find((c) => c.id === menuCatId)?.name || "";

      // Generate searchKeywords token array for client/server contains queries
      const tokens = menuName.toLowerCase().split(/\s+/).filter(Boolean);

      let finalImgUrl = menuUploadUrl || "";

      // Handle Image uploads to Firebase Storage
      if (menuImageFile) {
        const fileId = editingMenuItemId || Math.random().toString(36).substring(7);
        const imgRef = ref(storage, `menuItems/${fileId}/image_0.jpg`);
        await uploadBytes(imgRef, menuImageFile);
        finalImgUrl = await getDownloadURL(imgRef);
      }

      const menuPayload = {
        name: menuName,
        slug: menuName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: menuDesc,
        categoryId: menuCatId,
        categoryName: catName,
        price: basePrice,
        discountedPrice: discPrice,
        images: finalImgUrl ? [finalImgUrl] : [],
        isVeg: true,
        isEgg: false,
        isFeatured: menuIsFeatured,
        isAvailable: true,
        isDeleted: false,
        variants: [], // Size variants can be extended
        addOns: [], // Add-ons can be extended
        spiceLevels: ["Mild", "Medium", "Spicy"],
        tags: menuIsFeatured ? ["Chef's Special", "Bestseller"] : ["New"],
        searchKeywords: tokens,
        rating: 4.5,
        reviewCount: 0,
        sortOrder: menuItems.length + 1,
        updatedAt: serverTimestamp(),
      };

      if (editingMenuItemId) {
        const docRef = doc(db, "menuItems", editingMenuItemId);
        await updateDoc(docRef, menuPayload);
        toast.success("Menu item updated!");
      } else {
        const colRef = collection(db, "menuItems");
        menuPayload.createdAt = serverTimestamp();
        await addDoc(colRef, menuPayload);
        toast.success("Menu item created!");
      }

      clearMenuForm();
      setMenuFormOpen(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save menu item");
    }
  };

  const handleEditMenuClick = (item) => {
    setEditingMenuItemId(item.id);
    setMenuName(item.name);
    setMenuDesc(item.description || "");
    setMenuPrice(item.price / 100);
    setMenuDiscPrice(item.discountedPrice ? item.discountedPrice / 100 : "");
    setMenuCatId(item.categoryId);
    setMenuIsVeg(item.isVeg);
    setMenuIsEgg(item.isEgg);
    setMenuIsFeatured(item.isFeatured);
    setMenuUploadUrl(item.images && item.images.length > 0 ? item.images[0] : "");
    setMenuFormOpen(true);
  };

  const handleDeleteMenuItem = async (itemId) => {
    if (window.confirm("Are you sure you want to delete this item? (Soft delete)")) {
      try {
        const docRef = doc(db, "menuItems", itemId);
        await updateDoc(docRef, { isDeleted: true });
        toast.success("Item deleted");
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleToggleAvailability = async (itemId, curVal) => {
    try {
      const docRef = doc(db, "menuItems", itemId);
      await updateDoc(docRef, { isAvailable: !curVal });
      toast.success("Availability updated");
    } catch (e) {
      console.error(e);
    }
  };

  const clearMenuForm = () => {
    setEditingMenuItemId(null);
    setMenuName("");
    setMenuDesc("");
    setMenuPrice("");
    setMenuDiscPrice("");
    setMenuCatId("");
    setMenuIsVeg(true);
    setMenuIsEgg(false);
    setMenuIsFeatured(false);
    setMenuImageFile(null);
    setMenuUploadUrl("");
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      const colRef = collection(db, "categories");
      await addDoc(colRef, {
        name: catName,
        slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        imageUrl: "",
        sortOrder: categories.length + 1,
        isActive: true,
        createdAt: serverTimestamp(),
      });
      toast.success("Category created!");
      setCatName("");
      setCatFormOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  // -------------------------------------------------------------
  // COUPONS CRUD ACTIONS
  // -------------------------------------------------------------
  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!coupCode || !coupTitle || !coupValue) {
      toast.error("Code, title, and value are required");
      return;
    }

    try {
      const codeKey = coupCode.toUpperCase().trim();
      const docRef = doc(db, "coupons", codeKey);

      const payload = {
        code: codeKey,
        title: coupTitle,
        description: coupDesc,
        imageUrl: null,
        type: coupType,
        value: Number(coupValue),
        maxDiscount: coupMaxDiscount ? Number(coupMaxDiscount) : null,
        minOrderAmount: Math.round(Number(coupMinOrderAmount) * 100),
        applicableOn: coupApplicableOn,
        usageLimit: coupUsageLimit ? Number(coupUsageLimit) : null,
        usageCount: 0,
        perUserLimit: Number(coupPerUserLimit),
        usedByUsers: [],
        expiresAt: Timestamp.fromDate(new Date(coupExpiresAt)),
        isActive: true,
        isFeatured: coupIsFeatured,
        createdAt: serverTimestamp(),
      };

      await setDoc(docRef, payload);
      toast.success("Coupon saved successfully!");
      clearCouponForm();
      setCouponFormOpen(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save coupon");
    }
  };

  const clearCouponForm = () => {
    setEditingCouponCode("");
    setCoupCode("");
    setCoupTitle("");
    setCoupDesc("");
    setCoupType("percent");
    setCoupValue(0);
    setCoupMaxDiscount("");
    setCoupMinOrderAmount(0);
    setCoupApplicableOn("all");
    setCoupUsageLimit("");
    setCoupPerUserLimit(1);
    setCoupExpiresAt("");
    setCoupIsFeatured(false);
  };

  // -------------------------------------------------------------
  // CUSTOMER BLOCKS
  // -------------------------------------------------------------
  const handleToggleBlockCustomer = async (userId, currentVal) => {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, { isBlocked: !currentVal });
      toast.success(currentVal ? "User Unblocked!" : "User Blocked!");
    } catch (e) {
      console.error(e);
    }
  };

  // -------------------------------------------------------------
  // REVIEWS MODERATOR
  // -------------------------------------------------------------
  const handleToggleReviewApproval = async (revId, currentVal) => {
    try {
      const docRef = doc(db, "reviews", revId);
      await updateDoc(docRef, { isApproved: !currentVal });
      toast.success(!currentVal ? "Review approved publicly" : "Review hidden");
    } catch (e) {
      console.error(e);
    }
  };

  const handleReviewReplySubmit = async (revId) => {
    if (!reviewReplyText.trim()) return;
    try {
      const docRef = doc(db, "reviews", revId);
      await updateDoc(docRef, { adminReply: reviewReplyText });
      toast.success("Reply posted!");
      setReviewReplyId(null);
      setReviewReplyText("");
    } catch (e) {
      console.error(e);
    }
  };

  // -------------------------------------------------------------
  // CONFIG SETTINGS SAVE
  // -------------------------------------------------------------
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const docRef = doc(db, "settings", "config");
      const payload = {
        restaurantName: setRestName,
        address: setRestAddress,
        phone: setRestPhone,
        email: setRestEmail,
        tagline: setRestTagline,
        gstPercent: Number(setGstPercent),
        deliveryFee: Math.round(Number(setDeliveryFee) * 100),
        freeDeliveryThreshold: Math.round(Number(setFreeDelThreshold) * 100),
        isMaintenanceMode: setMaintMode,
        whatsappNumber: setWaNum,
        googleMapsEmbedUrl: setMapsUrl,
        updatedAt: serverTimestamp(),
      };

      await setDoc(docRef, payload, { merge: true });
      dispatch(setSettings({ settings: payload, timestamp: Date.now() }));
      toast.success("Restaurant settings updated!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update settings");
    }
  };

  // -------------------------------------------------------------
  // CSV REPORTS DOWNLOAD (Client-side Papaparse generator)
  // -------------------------------------------------------------
  const handleDownloadReport = async (reportType) => {
    if (!reportStartDate || !reportEndDate) {
      toast.error("Please select a date range");
      return;
    }

    try {
      const start = Timestamp.fromDate(new Date(reportStartDate));
      const end = Timestamp.fromDate(new Date(reportEndDate + "T23:59:59"));

      // Query orders in range
      const q = query(
        collection(db, "orders"),
        where("createdAt", ">=", start),
        where("createdAt", "<=", end),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((doc) => doc.data());

      if (list.length === 0) {
        toast.error("No data found in selected range");
        return;
      }

      let csvString = "";

      if (reportType === "orders") {
        const csvData = list.map((o) => {
          const itemTotalVal = o.itemTotal || o.items.reduce((sum, item) => sum + item.totalPrice, 0);
          const discountVal = o.couponDiscount || 0;
          const subTotalVal = Math.max(0, itemTotalVal - discountVal);
          const delFeeVal = o.deliveryFee !== null && o.deliveryFee !== undefined ? o.deliveryFee : (o.orderType === "delivery" ? 4000 : 0);
          const gstVal = o.gst !== null && o.gst !== undefined ? o.gst : Math.round((subTotalVal * 5) / 100);
          const grandTotalVal = o.grandTotal || (subTotalVal + delFeeVal + gstVal);
          return {
            OrderID: o.orderId,
            Customer: o.customerName,
            Phone: o.customerPhone,
            Type: o.orderType,
            Items: o.items.map((i) => `${i.quantity}x ${i.name}`).join(" | "),
            Subtotal: itemTotalVal / 100,
            Discount: discountVal / 100,
            GST: gstVal / 100,
            GrandTotal: grandTotalVal / 100,
            Status: o.status,
            Date: o.createdAt ? new Date(o.createdAt.toMillis()).toLocaleString() : "N/A",
          };
        });
        csvString = Papa.unparse(csvData);
      } else if (reportType === "items") {
        const itemSales = {};
        list.forEach((order) => {
          if (order.status === "accepted") {
            order.items.forEach((item) => {
              if (!itemSales[item.name]) {
                itemSales[item.name] = { quantity: 0, revenue: 0 };
              }
              itemSales[item.name].quantity += item.quantity;
              itemSales[item.name].revenue += item.totalPrice;
            });
          }
        });

        const csvData = Object.entries(itemSales).map(([name, data]) => ({
          ItemName: name,
          TotalQuantitySold: data.quantity,
          TotalRevenueEarned: data.revenue / 100,
        }));
        csvString = Papa.unparse(csvData);
      }

      // Trigger browser download
      const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `${reportType}_report_${reportStartDate}_to_${reportEndDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("CSV Report downloaded!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate report");
    }
  };

  // Filter orders for displays
  const filteredOrders = orders.filter((o) => {
    if (ordersFilter === "all") return true;
    return o.status === ordersFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter">
      {/* Printable Area overlay */}
      {selectedOrderForBill && (
        <div id="print-area" className="hidden print:block p-8 bg-white text-black font-mono text-sm leading-relaxed">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold uppercase">{currentSettings?.restaurantName || "CHrexas Cafe"}</h1>
            <p className="text-xs">{currentSettings?.address || "Near IDBI Bank, Umbraj, Maharashtra - 415109"}</p>
            <p className="text-xs">Phone: {currentSettings?.phone}</p>
            <p className="text-xs mt-1">*** INVOICE / RECEIPT ***</p>
          </div>
          <div className="space-y-1 mb-4">
            <p><strong>Order ID:</strong> #{selectedOrderForBill.orderId}</p>
            <p><strong>Customer:</strong> {selectedOrderForBill.customerName}</p>
            <p><strong>Type:</strong> {selectedOrderForBill.orderType.toUpperCase()}</p>
            <p><strong>Date:</strong> {new Date(selectedOrderForBill.createdAt.toMillis()).toLocaleString()}</p>
          </div>
          <div className="border-t border-b border-black py-2 mb-4 space-y-1.5">
            {selectedOrderForBill.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{item.quantity}x {item.name} {item.variant && `(${item.variant})`}</span>
                <span>{formatPrice(item.totalPrice)}</span>
              </div>
            ))}
          </div>
          {(() => {
            const calculatedItemTotal = selectedOrderForBill.itemTotal || selectedOrderForBill.items.reduce((sum, item) => sum + item.totalPrice, 0);
            const calculatedCouponDiscount = selectedOrderForBill.couponDiscount || 0;
            const subTotalBeforeTax = Math.max(0, calculatedItemTotal - calculatedCouponDiscount);
            const calculatedDeliveryFee = selectedOrderForBill.deliveryFee !== null && selectedOrderForBill.deliveryFee !== undefined ? selectedOrderForBill.deliveryFee : (selectedOrderForBill.orderType === "delivery" ? 4000 : 0);
            const calculatedGst = selectedOrderForBill.gst !== null && selectedOrderForBill.gst !== undefined ? selectedOrderForBill.gst : Math.round((subTotalBeforeTax * 5) / 100);
            const calculatedGrandTotal = selectedOrderForBill.grandTotal || (subTotalBeforeTax + calculatedDeliveryFee + calculatedGst);
            return (
              <div className="space-y-1 text-right">
                <p>Subtotal: {formatPrice(calculatedItemTotal)}</p>
                {selectedOrderForBill.couponCode && (
                  <p>Discount ({selectedOrderForBill.couponCode}): -{formatPrice(calculatedCouponDiscount)}</p>
                )}
                <p>Delivery Fee: {formatPrice(calculatedDeliveryFee)}</p>
                <p>GST: {formatPrice(calculatedGst)}</p>
                <p className="text-base font-bold">Grand Total (COD): {formatPrice(calculatedGrandTotal)}</p>
              </div>
            );
          })()}
          <div className="text-center mt-8">
            <p className="font-bold">💵 CASH ON DELIVERY ONLY 💵</p>
            <p className="text-xs mt-2">Thank you! Please visit us again.</p>
          </div>
        </div>
      )}

      {/* Main Admin UI Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b pb-6 mb-8 gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-black font-poppins text-charcoal">Admin Dashboard</h1>
          <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wider">
            Restaurant Management Center
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start print:hidden">
        {/* Sidebar Nav */}
        <nav className="w-full lg:w-[260px] bg-white border border-gray-100 rounded-3xl p-4 shadow-sm flex flex-col space-y-1 shrink-0">
          {[
            { id: "overview", label: "Overview", icon: <LayoutDashboard size={18} /> },
            { id: "orders", label: "Live Orders", icon: <ShoppingBag size={18} /> },
            { id: "menu", label: "Menu Manager", icon: <Utensils size={18} /> },
            { id: "coupons", label: "Coupons & Offers", icon: <Tag size={18} /> },
            { id: "customers", label: "Customers", icon: <Users size={18} /> },
            { id: "banners", label: "Banners", icon: <ImageIcon size={18} /> },
            { id: "reviews", label: "Reviews Moderator", icon: <MessageSquare size={18} /> },
            { id: "reports", label: "Reports Download", icon: <Download size={18} /> },
            { id: "settings", label: "Settings Config", icon: <SettingsIcon size={18} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full py-3 px-4 rounded-xl font-bold transition flex items-center space-x-3 text-xs uppercase tracking-wider ${
                activeTab === tab.id
                  ? "bg-primary text-white shadow shadow-primary/10"
                  : "text-gray-500 hover:text-charcoal hover:bg-gray-55"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Tab content panel wrapper */}
        <div className="flex-1 w-full bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              <h2 className="text-xl font-bold font-poppins text-charcoal border-b pb-3">Today's Performance</h2>
              
              {/* Daily counts counters */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Today's Orders", val: stats.total, color: "border-primary text-primary" },
                  { label: "Pending Reviews", val: stats.pending, color: "border-amber-500 text-amber-500" },
                  { label: "Accepted Prep", val: stats.accepted, color: "border-green-600 text-green-600" },
                  { label: "Cancelled", val: stats.cancelled, color: "border-red-500 text-red-500" },
                ].map((stat, idx) => (
                  <div key={idx} className={`p-5 border rounded-2xl bg-white shadow-sm flex flex-col justify-between ${stat.color}`}>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{stat.label}</span>
                    <span className="text-3xl font-black font-poppins mt-2 leading-none">{stat.val}</span>
                  </div>
                ))}
              </div>

              {/* Bestselling grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 space-y-4">
                  <h3 className="font-bold font-poppins text-charcoal text-sm">Top 5 Selling Items (Today)</h3>
                  {topItems.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No sales recorded yet today.</p>
                  ) : (
                    <div className="space-y-3.5">
                      {topItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-xs text-charcoal">
                          <span className="font-medium">{item.name}</span>
                          <span className="font-black bg-primary/10 text-primary px-3 py-1 rounded-full">
                            {item.count} Sold
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 flex flex-col justify-center items-center text-center p-8 space-y-3">
                  <div className="text-5xl">💵</div>
                  <h3 className="font-bold font-poppins text-charcoal text-sm">Cash on Delivery Sales</h3>
                  <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
                    CHrexas Cafe operates exclusively on COD. All grand totals are collected in person by your delivery team or cashiers.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS MANAGER */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-4 gap-3">
                <h2 className="text-xl font-bold font-poppins text-charcoal">Live Orders Desk</h2>
                <div className="flex space-x-2">
                  {["all", "pending", "accepted", "not_available"].map((f) => (
                    <button
                      key={f}
                      onClick={() => setOrdersFilter(f)}
                      className={`text-[10px] font-bold px-3 py-1.5 rounded-full border transition uppercase ${
                        ordersFilter === f
                          ? "bg-primary border-primary text-white"
                          : "border-gray-200 bg-white text-gray-500"
                      }`}
                    >
                      {f === "not_available" ? "Cancelled" : f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Order Lists Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                      <th className="py-3 px-2">Order ID</th>
                      <th className="py-3 px-2">Customer</th>
                      <th className="py-3 px-2">Type</th>
                      <th className="py-3 px-2">Items</th>
                      <th className="py-3 px-2">Total</th>
                      <th className="py-3 px-2">Status</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-gray-450 italic">
                          No orders found matching search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((o) => (
                        <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                          <td className="py-3.5 px-2 font-bold text-charcoal">#{o.orderId}</td>
                          <td className="py-3.5 px-2">
                            <p className="font-semibold text-charcoal">{o.customerName}</p>
                            <p className="text-[10px] text-gray-400">{o.customerPhone}</p>
                          </td>
                          <td className="py-3.5 px-2 capitalize font-semibold">{o.orderType}</td>
                          <td className="py-3.5 px-2 max-w-[180px] truncate">
                            {o.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                          </td>
                          <td className="py-3.5 px-2 font-bold text-primary">{formatPrice(o.grandTotal)}</td>
                          <td className="py-3.5 px-2">
                            <span
                              className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                o.status === "pending"
                                  ? "bg-amber-100 text-amber-800"
                                  : o.status === "accepted"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-2 text-right space-x-1.5 whitespace-nowrap">
                            {o.status === "pending" && (
                              <>
                                <button
                                  onClick={() => setAcceptingOrderId(o.id)}
                                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-1 px-2.5 rounded-lg text-[10px] transition"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() => setRejectingOrderId(o.id)}
                                  className="bg-red-500 hover:bg-red-650 text-white font-bold py-1 px-2.5 rounded-lg text-[10px] transition"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {o.status === "accepted" && (
                              <button
                                onClick={() => setRejectingOrderId(o.id)}
                                className="bg-red-500 hover:bg-red-650 text-white font-bold py-1 px-2.5 rounded-lg text-[10px] transition animate-pulse"
                              >
                                Cancel Order
                              </button>
                            )}
                            <button
                              onClick={() => printBill(o)}
                              className="text-gray-400 hover:text-charcoal p-1 transition"
                              title="Print Invoice"
                            >
                              <Printer size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Accept Order Popup Modal (estimated time popup) */}
              {acceptingOrderId && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4">
                    <h3 className="font-bold font-poppins text-charcoal text-base">Accept Order</h3>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Estimated Prep Time (Mins)</label>
                      <input
                        type="number"
                        value={estMinutes}
                        onChange={(e) => setEstMinutes(Number(e.target.value))}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-charcoal font-semibold"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={handleAcceptOrderSubmit}
                        className="bg-green-600 text-white text-xs font-bold py-2.5 px-5 rounded-lg flex-1"
                      >
                        Confirm Accept
                      </button>
                      <button
                        onClick={() => setAcceptingOrderId(null)}
                        className="border border-gray-200 text-gray-500 text-xs font-semibold py-2.5 px-5 rounded-lg flex-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Reject Order Popup Modal (cancel reason popup) */}
              {rejectingOrderId && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4">
                    <h3 className="font-bold font-poppins text-charcoal text-base">Cancel / Reject Order</h3>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase">Reason for Cancellation</label>
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="e.g. Cheese variant sold out, Cafe closing"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={handleRejectOrderSubmit}
                        className="bg-red-500 text-white text-xs font-bold py-2.5 px-5 rounded-lg flex-1"
                      >
                        Cancel Order
                      </button>
                      <button
                        onClick={() => {
                          setRejectingOrderId(null);
                          setCancelReason("");
                        }}
                        className="border border-gray-200 text-gray-500 text-xs font-semibold py-2.5 px-5 rounded-lg flex-1"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MENU MANAGER */}
          {activeTab === "menu" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b pb-4">
                <h2 className="text-xl font-bold font-poppins text-charcoal">Menu Items CRUD</h2>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      clearMenuForm();
                      setMenuFormOpen(true);
                    }}
                    className="bg-primary text-white text-xs font-bold py-2.5 px-4 rounded-xl hover:bg-primary-dark transition flex items-center space-x-1"
                  >
                    <Plus size={14} />
                    <span>Add Food Item</span>
                  </button>
                  <button
                    onClick={() => setCatFormOpen(true)}
                    className="border border-primary text-primary text-xs font-bold py-2.5 px-4 rounded-xl hover:bg-primary/5 transition flex items-center space-x-1 bg-white"
                  >
                    <Plus size={14} />
                    <span>Add Category</span>
                  </button>
                </div>
              </div>

              {/* Add Category Popup Form */}
              {catFormOpen && (
                <form onSubmit={handleCreateCategory} className="bg-gray-50 p-4 border border-gray-250 rounded-2xl flex items-center space-x-3 max-w-md">
                  <input
                    type="text"
                    required
                    placeholder="New Category Name..."
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal font-semibold"
                  />
                  <button type="submit" className="bg-green-600 text-white text-xs font-bold py-2 px-4 rounded-xl">
                    Create
                  </button>
                  <button type="button" onClick={() => setCatFormOpen(false)} className="text-xs text-gray-500 hover:underline">
                    Cancel
                  </button>
                </form>
              )}

              {/* Add/Edit Menu Item Drawer Form */}
              {menuFormOpen && (
                <form onSubmit={handleSaveMenuItem} className="bg-gray-50 p-5 border border-gray-200 rounded-2xl space-y-4">
                  <h4 className="font-bold font-poppins text-charcoal text-sm">
                    {editingMenuItemId ? "Edit Menu Item Details" : "Create New Menu Item"}
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Item Name *"
                      value={menuName}
                      onChange={(e) => setMenuName(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-primary text-charcoal font-semibold"
                    />

                    <select
                      required
                      value={menuCatId}
                      onChange={(e) => setMenuCatId(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-primary text-charcoal font-semibold"
                    >
                      <option value="">Select Category *</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      required
                      placeholder="Base Price (₹) *"
                      value={menuPrice}
                      onChange={(e) => setMenuPrice(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />

                    <input
                      type="number"
                      placeholder="Discounted Price (₹, Optional)"
                      value={menuDiscPrice}
                      onChange={(e) => setMenuDiscPrice(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                  </div>

                  <input
                    type="text"
                    placeholder="Short Description (max 150 chars)"
                    value={menuDesc}
                    onChange={(e) => setMenuDesc(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-primary text-charcoal"
                  />

                  {/* Image Upload Input */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Item Image File</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setMenuImageFile(e.target.files?.[0])}
                      className="w-full text-xs text-gray-500"
                    />
                    {menuUploadUrl && <p className="text-[10px] text-green-600 font-semibold">Existing image URL loaded</p>}
                  </div>

                  {/* Checkboxes parameters */}
                  <div className="flex flex-wrap gap-4 text-xs font-semibold">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={menuIsFeatured}
                        onChange={(e) => setMenuIsFeatured(e.target.checked)}
                        className="rounded accent-primary"
                      />
                      <span>⭐ Featured (Bestseller)</span>
                    </label>
                  </div>

                  <div className="flex space-x-3 pt-2">
                    <button type="submit" className="bg-primary text-white font-bold py-2.5 px-6 rounded-xl text-xs transition">
                      Save Food Item
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuFormOpen(false);
                        clearMenuForm();
                      }}
                      className="border border-gray-200 text-gray-500 py-2.5 px-6 rounded-xl text-xs transition"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Menu items data table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                      <th className="py-3 px-2">Dish</th>
                      <th className="py-3 px-2">Category</th>
                      <th className="py-3 px-2">Price</th>
                      <th className="py-3 px-2">Availability</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {menuItems.map((item) => (
                      <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                        <td className="py-3 px-2 flex items-center space-x-3 font-bold text-charcoal">
                          <span>{item.name}</span>
                          {item.isFeatured && <span className="text-[8px] bg-primary/10 text-primary font-black px-1.5 py-0.5 rounded">Featured</span>}
                        </td>
                        <td className="py-3 px-2 text-gray-550 font-semibold">{item.categoryName}</td>
                        <td className="py-3 px-2 font-bold text-charcoal">
                          {formatPrice(item.discountedPrice || item.price)}
                        </td>
                        <td className="py-3 px-2">
                          <button
                            onClick={() => handleToggleAvailability(item.id, item.isAvailable)}
                            className={`flex items-center space-x-1 py-1 px-2.5 rounded-lg text-[9px] font-black uppercase tracking-wider ${
                              item.isAvailable
                                ? "bg-green-100 text-green-700 hover:bg-red-50 hover:text-red-700"
                                : "bg-red-100 text-red-700 hover:bg-green-50 hover:text-green-700"
                            }`}
                          >
                            {item.isAvailable ? <Eye size={12} /> : <EyeOff size={12} />}
                            <span>{item.isAvailable ? "Available" : "Sold Out"}</span>
                          </button>
                        </td>
                        <td className="py-3 px-2 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => handleEditMenuClick(item)}
                            className="text-gray-400 hover:text-primary transition"
                            title="Edit item"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteMenuItem(item.id)}
                            className="text-gray-400 hover:text-primary transition"
                            title="Delete item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: COUPON MANAGER */}
          {activeTab === "coupons" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b pb-4">
                <h2 className="text-xl font-bold font-poppins text-charcoal">Coupon Codes CRUD</h2>
                <button
                  onClick={() => {
                    clearCouponForm();
                    setCouponFormOpen(true);
                  }}
                  className="bg-primary text-white text-xs font-bold py-2.5 px-4 rounded-xl hover:bg-primary-dark transition flex items-center space-x-1"
                >
                  <Plus size={14} />
                  <span>Create Coupon</span>
                </button>
              </div>

              {/* Coupon Form Drawer */}
              {couponFormOpen && (
                <form onSubmit={handleSaveCoupon} className="bg-gray-55 p-5 border border-gray-250 rounded-2xl space-y-4">
                  <h4 className="font-bold font-poppins text-charcoal text-xs">Create Promo Deal</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Coupon Code (e.g. FOOD30) *"
                      value={coupCode}
                      onChange={(e) => setCoupCode(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary uppercase text-charcoal font-bold"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Offer Title *"
                      value={coupTitle}
                      onChange={(e) => setCoupTitle(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={coupDesc}
                      onChange={(e) => setCoupDesc(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />

                    <select
                      value={coupType}
                      onChange={(e) => setCoupType(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal font-semibold"
                    >
                      <option value="percent">Percentage Off (%)</option>
                      <option value="flat">Flat Value Off (₹)</option>
                      <option value="freeDel">Free Delivery</option>
                    </select>

                    <input
                      type="number"
                      required
                      placeholder="Discount Value *"
                      value={coupValue}
                      onChange={(e) => setCoupValue(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />

                    <input
                      type="number"
                      placeholder="Max Discount (₹, Optional)"
                      value={coupMaxDiscount}
                      onChange={(e) => setCoupMaxDiscount(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />

                    <input
                      type="number"
                      placeholder="Min Order Amount (₹) *"
                      value={coupMinOrderAmount}
                      onChange={(e) => setCoupMinOrderAmount(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />

                    <select
                      value={coupApplicableOn}
                      onChange={(e) => setCoupApplicableOn(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    >
                      <option value="all">Applicable on All Modes</option>
                      <option value="delivery">Delivery Only</option>
                      <option value="takeaway">Takeaway Only</option>
                      <option value="dineIn">Dine-In Only</option>
                    </select>

                    <input
                      type="date"
                      required
                      placeholder="Expiry Date *"
                      value={coupExpiresAt}
                      onChange={(e) => setCoupExpiresAt(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                  </div>

                  <div className="flex space-x-3 pt-2">
                    <button type="submit" className="bg-primary text-white font-bold py-2.5 px-6 rounded-xl text-xs transition">
                      Save Coupon
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponFormOpen(false);
                        clearCouponForm();
                      }}
                      className="border border-gray-200 text-gray-500 py-2.5 px-6 rounded-xl text-xs transition"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Coupons List Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                      <th className="py-3 px-2">Code</th>
                      <th className="py-3 px-2">Title</th>
                      <th className="py-3 px-2">Type</th>
                      <th className="py-3 px-2">Min order</th>
                      <th className="py-3 px-2">Usage Count</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coupons.map((c) => (
                      <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                        <td className="py-3 px-2 font-bold text-charcoal uppercase">{c.code}</td>
                        <td className="py-3 px-2 text-gray-500">{c.title}</td>
                        <td className="py-3 px-2 font-semibold capitalize text-charcoal">{c.type}</td>
                        <td className="py-3 px-2 font-bold text-charcoal">{formatPrice(c.minOrderAmount)}</td>
                        <td className="py-3 px-2 font-black text-primary">{c.usageCount || 0} Uses</td>
                        <td className="py-3 px-2 text-right">
                          <button
                            onClick={async () => {
                              try {
                                await updateDoc(doc(db, "coupons", c.id), { isActive: !c.isActive });
                                toast.success("Coupon status toggled");
                              } catch (e) {
                                console.error(e);
                              }
                            }}
                            className={`py-1 px-2 text-[9px] font-black uppercase rounded-lg transition ${
                              c.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                            }`}
                          >
                            {c.isActive ? "Active" : "Inactive"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: CUSTOMER MANAGER */}
          {activeTab === "customers" && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold font-poppins text-charcoal border-b pb-3">User & Customer Index</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-400 uppercase text-[10px]">
                      <th className="py-3 px-2">Customer Info</th>
                      <th className="py-3 px-2">Status</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50/50">
                        <td className="py-3.5 px-2">
                          <p className="font-bold text-charcoal">{c.name}</p>
                          <p className="text-[10px] text-gray-400">{c.email}</p>
                        </td>
                        <td className="py-3.5 px-2">
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                              c.isBlocked ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
                            }`}
                          >
                            {c.isBlocked ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-right">
                          <button
                            onClick={() => handleToggleBlockCustomer(c.id, c.isBlocked)}
                            className={`py-1.5 px-3 text-[10px] font-bold rounded-xl transition ${
                              c.isBlocked
                                ? "bg-green-600 hover:bg-green-700 text-white"
                                : "bg-red-500 hover:bg-red-650 text-white"
                            }`}
                          >
                            {c.isBlocked ? "Unblock" : "Block User"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: BANNERS */}
          {activeTab === "banners" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b pb-4">
                <h2 className="text-xl font-bold font-poppins text-charcoal">Home Banners</h2>
                <button
                  onClick={() => setBannerFormOpen(true)}
                  className="bg-primary text-white text-xs font-bold py-2.5 px-4 rounded-xl hover:bg-primary-dark transition flex items-center space-x-1"
                >
                  <Plus size={14} />
                  <span>Add Banner Slide</span>
                </button>
              </div>

              {/* Banner Form Panel */}
              {bannerFormOpen && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!bannerImageFile) {
                      toast.error("Please select a banner image");
                      return;
                    }
                    try {
                      const autoId = Math.random().toString(36).substring(7);
                      const storageRef = ref(storage, `banners/${autoId}.jpg`);
                      await uploadBytes(storageRef, bannerImageFile);
                      const dlUrl = await getDownloadURL(storageRef);

                      await setDoc(doc(db, "banners", autoId), {
                        imageUrl: dlUrl,
                        title: bannerTitle,
                        subtitle: bannerSub,
                        sortOrder: banners.length + 1,
                        isActive: true,
                        createdAt: serverTimestamp(),
                      });

                      toast.success("Banner slide added!");
                      setBannerFormOpen(false);
                      setBannerTitle("");
                      setBannerSub("");
                      setBannerImageFile(null);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  className="bg-gray-50 p-4 border border-gray-250 rounded-2xl space-y-4 max-w-md"
                >
                  <input
                    type="text"
                    placeholder="Slide Title (e.g. Cheeseburgers)"
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Slide Subtitle"
                    value={bannerSub}
                    onChange={(e) => setBannerSub(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) => setBannerImageFile(e.target.files?.[0])}
                    className="text-xs"
                  />
                  <div className="flex space-x-2">
                    <button type="submit" className="bg-primary text-white text-xs font-bold py-2 px-4 rounded-xl">
                      Save Slide
                    </button>
                    <button type="button" onClick={() => setBannerFormOpen(false)} className="text-xs text-gray-500 hover:underline">
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Banners display */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {banners.map((b) => (
                  <div key={b.id} className="border rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
                    <img src={b.imageUrl} alt="Banner Preview" className="h-36 w-full object-cover" />
                    <div className="p-3 bg-gray-50 flex justify-between items-center text-xs font-bold">
                      <span className="truncate max-w-[150px]">{b.title || "Untitled Slide"}</span>
                      <button
                        onClick={async () => {
                          if (window.confirm("Remove this slide?")) {
                            await deleteDoc(doc(db, "banners", b.id));
                            toast.success("Banner deleted");
                          }
                        }}
                        className="text-red-650 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: REVIEWS MODERATOR */}
          {activeTab === "reviews" && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold font-poppins text-charcoal border-b pb-3">Reviews Moderation</h2>
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-4 border rounded-2xl bg-white space-y-3 shadow-sm hover:shadow-md transition">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-charcoal">{rev.userName} </span>
                        <span className="text-gray-400">reviewed </span>
                        <span className="font-bold text-primary">{rev.menuItemName}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => handleToggleReviewApproval(rev.id, rev.isApproved)}
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded transition ${
                            rev.isApproved ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {rev.isApproved ? "Approved" : "Hidden"}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-gray-650 leading-relaxed font-inter italic">
                      "{rev.text}"
                    </p>

                    {/* Admin public replies */}
                    {rev.adminReply ? (
                      <div className="bg-primary/5 p-2 rounded-xl border-l-2 border-primary text-xs">
                        <p className="font-bold text-primary">Your Reply:</p>
                        <p className="text-gray-650 italic mt-0.5">{rev.adminReply}</p>
                      </div>
                    ) : (
                      <div>
                        {reviewReplyId === rev.id ? (
                          <div className="flex items-center space-x-2 pt-1">
                            <input
                              type="text"
                              placeholder="Type public reply..."
                              value={reviewReplyText}
                              onChange={(e) => setReviewReplyText(e.target.value)}
                              className="bg-gray-55 border border-gray-200 rounded-lg px-2 py-1 text-xs flex-1 focus:outline-none"
                            />
                            <button
                              onClick={() => handleReviewReplySubmit(rev.id)}
                              className="bg-green-600 text-white text-[10px] font-bold py-1 px-3 rounded-lg"
                            >
                              Post
                            </button>
                            <button
                              onClick={() => {
                                setReviewReplyId(null);
                                setReviewReplyText("");
                              }}
                              className="text-xs text-gray-500 hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setReviewReplyId(rev.id)}
                            className="text-xs text-primary hover:underline font-semibold"
                          >
                            Reply to review
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: REPORTS DOWNLOAD */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold font-poppins text-charcoal border-b pb-3">Download CSV Reports</h2>
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100 space-y-4 max-w-md">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-gray-400 uppercase">Start Date</label>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-gray-400 uppercase">End Date</label>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => handleDownloadReport("orders")}
                    className="bg-primary hover:bg-primary-dark text-white text-xs font-bold py-2.5 rounded-xl transition shadow flex items-center justify-center space-x-1.5"
                  >
                    <Download size={14} />
                    <span>Orders Report</span>
                  </button>
                  <button
                    onClick={() => handleDownloadReport("items")}
                    className="bg-secondary hover:bg-secondary-dark text-white text-xs font-bold py-2.5 rounded-xl transition shadow flex items-center justify-center space-x-1.5"
                  >
                    <Download size={14} />
                    <span>Item Sales</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: SETTINGS CONFIG */}
          {activeTab === "settings" && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <h2 className="text-xl font-bold font-poppins text-charcoal border-b pb-3">Restaurant Configuration</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Restaurant Name *</label>
                  <input
                    type="text"
                    required
                    value={setRestName}
                    onChange={(e) => setSetRestName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Phone Contact *</label>
                  <input
                    type="text"
                    required
                    value={setRestPhone}
                    onChange={(e) => setSetRestPhone(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={setRestEmail}
                    onChange={(e) => setSetRestEmail(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">WhatsApp Number (e.g. 918482865983)</label>
                  <input
                    type="text"
                    value={setWaNum}
                    onChange={(e) => setSetWaNum(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Store Address</label>
                <input
                  type="text"
                  value={setRestAddress}
                  onChange={(e) => setSetRestAddress(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">GST Tax Percent (%) *</label>
                  <input
                    type="number"
                    required
                    value={setGstPercent}
                    onChange={(e) => setSetGstPercent(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Delivery Fee (₹) *</label>
                  <input
                    type="number"
                    required
                    value={setDeliveryFee}
                    onChange={(e) => setSetDeliveryFee(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Free Delivery Min Total (₹)</label>
                  <input
                    type="number"
                    value={setFreeDelThreshold}
                    onChange={(e) => setSetFreeDelThreshold(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Google Maps embed Src Link URL</label>
                <input
                  type="text"
                  value={setMapsUrl}
                  onChange={(e) => setSetMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/maps?q=YourCafeAddress&output=embed"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                />
              </div>

              {/* Maintenance Toggle */}
              <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl p-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-amber-950 uppercase font-poppins">Maintenance Mode</h4>
                  <p className="text-[10px] text-amber-700 font-normal">
                    Turn this on to block ordering access. Customers will see a "Closed for maintenance" page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSetMaintMode(!setMaintMode)}
                  className={`py-2 px-4 rounded-xl text-xs font-black uppercase transition tracking-wider ${
                    setMaintMode ? "bg-amber-600 text-white" : "bg-gray-200 text-gray-500 hover:bg-amber-100"
                  }`}
                >
                  {setMaintMode ? "ONLINE MAINTENANCE" : "OFFLINE NORMAL"}
                </button>
              </div>

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition shadow text-xs flex items-center justify-center space-x-1"
              >
                <span>Save Restaurant Configuration</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
