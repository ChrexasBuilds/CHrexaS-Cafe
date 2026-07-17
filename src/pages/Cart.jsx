import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { doc, getDoc, collection, query, where, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import {
  updateQuantity,
  removeFromCart,
  applyCoupon,
  removeCoupon,
  setCouponDiscount,
  addToCart,
} from "../store/cartSlice";
import { setOrderMode, setDeliveryAddress } from "../store/orderModeSlice";
import { Trash2, Plus, Minus, Tag, Check, X, ShieldAlert, Sparkles, MapPin, Clock, Users, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { isAddressInUmbraj } from "../utils/address";

export default function Cart() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state
  const { user } = useSelector((state) => state.auth);
  const { items, coupon, couponDiscount } = useSelector((state) => state.cart);
  const orderMode = useSelector((state) => state.orderMode);
  const settings = useSelector((state) => state.menu.settings);
  const menuItems = useSelector((state) => state.menu.menuItems);

  // Local state
  const [couponInput, setCouponInput] = useState("");
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [upsellItems, setUpsellItems] = useState([]);
  const [upsellLoading, setUpsellLoading] = useState(false);

  // Settings configuration values (with fallbacks)
  const gstPercent = settings?.gstPercent || 5; // default 5%
  const deliveryFee = settings?.deliveryFee || 4000; // default ₹40
  const freeDeliveryThreshold = settings?.freeDeliveryThreshold || 30000; // default ₹300

  useEffect(() => {
    fetchAvailableCoupons();
    fetchUpsellSuggestions();
  }, [items]);

  const fetchAvailableCoupons = async () => {
    setCouponsLoading(true);
    try {
      const q = query(collection(db, "coupons"), where("isActive", "==", true));
      const snap = await getDocs(q);
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setAvailableCoupons(list);
    } catch (e) {
      console.error("Error fetching coupons:", e);
    } finally {
      setCouponsLoading(false);
    }
  };

  const fetchUpsellSuggestions = async () => {
    if (menuItems.length === 0) return;
    setUpsellLoading(true);
    try {
      // Suggest featured items that are NOT currently in the cart
      const cartItemIds = items.map((i) => i.menuItemId);
      const suggestions = menuItems
        .filter((item) => item.isFeatured && !cartItemIds.includes(item.id))
        .slice(0, 4);
      setUpsellItems(suggestions);
    } catch (e) {
      console.error("Error generating upsell suggestions:", e);
    } finally {
      setUpsellLoading(false);
    }
  };

  const formatPrice = (paise) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  // -------------------------------------------------------------
  // CLIENT-SIDE COUPON VALIDATION
  // -------------------------------------------------------------
  const handleApplyCouponCode = async (codeToApply) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) {
      toast.error("Please enter a coupon code");
      return;
    }

    try {
      const docRef = doc(db, "coupons", code);
      const snap = await getDoc(docRef);

      if (!snap.exists()) {
        toast.error("Invalid coupon code");
        return;
      }

      const cData = { code: snap.id, ...snap.data() };
      const itemTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);

      // Validation 1: Check if Active
      if (!cData.isActive) {
        toast.error("This coupon code is no longer active");
        return;
      }

      // Validation 2: Expiry Check
      if (cData.expiresAt && cData.expiresAt.toMillis() < Date.now()) {
        toast.error("This coupon code has expired");
        return;
      }

      // Validation 3: Minimum Order Amount
      if (itemTotal < cData.minOrderAmount) {
        toast.error(`Minimum order amount of ${formatPrice(cData.minOrderAmount)} is required for this deal`);
        return;
      }

      // Validation 4: Total Coupon Usage Limit
      if (cData.usageLimit !== null && cData.usageCount >= cData.usageLimit) {
        toast.error("This coupon has reached its maximum usage limit");
        return;
      }

      // Validation 5: User Usage Limit (checked client-side)
      if (user) {
        const userUsageCount = cData.usedByUsers
          ? cData.usedByUsers.filter((uid) => uid === user.uid).length
          : 0;
        if (userUsageCount >= cData.perUserLimit) {
          toast.error(`You have already used this coupon code the maximum ${cData.perUserLimit} times`);
          return;
        }
      }

      // Compute discount amount
      let discountVal = 0;
      if (cData.type === "flat") {
        discountVal = cData.value;
      } else if (cData.type === "percent") {
        discountVal = Math.round((itemTotal * cData.value) / 100);
        if (cData.maxDiscount) {
          discountVal = Math.min(discountVal, cData.maxDiscount);
        }
      } else if (cData.type === "freeDel") {
        // Free delivery has ₹0 discount value but is computed in grand totals below
        discountVal = 0;
      }

      dispatch(applyCoupon(cData));
      dispatch(setCouponDiscount(discountVal));
      toast.success(`Coupon "${code}" applied!`);
      setCouponInput("");
    } catch (e) {
      console.error("Coupon validation error:", e);
      toast.error("Failed to validate coupon");
    }
  };

  const handleRemoveCoupon = () => {
    dispatch(removeCoupon());
    toast.success("Coupon removed");
  };

  const handleQtyChange = (uniqueId, currentQty, delta) => {
    const newQty = currentQty + delta;
    if (newQty < 1) {
      dispatch(removeFromCart(uniqueId));
      toast.success("Item removed from cart");
    } else {
      dispatch(updateQuantity({ uniqueId, quantity: newQty }));
    }
  };

  const handleAddUpsell = (item) => {
    const price = item.discountedPrice !== null && item.discountedPrice !== undefined ? item.discountedPrice : item.price;
    const cartItem = {
      menuItemId: item.id,
      name: item.name,
      variant: null,
      addOns: [],
      spiceLevel: item.spiceLevels && item.spiceLevels.length > 0 ? item.spiceLevels[0] : null,
      specialInstructions: null,
      quantity: 1,
      unitPrice: price,
      totalPrice: price,
      isVeg: item.isVeg,
      isEgg: item.isEgg,
      imageUrl: item.images && item.images.length > 0 ? item.images[0] : null,
    };
    dispatch(addToCart(cartItem));
    toast.success(`${item.name} added to cart!`);
  };

  // -------------------------------------------------------------
  // CALCULATE SUMMARY TOTALS (All calculations in paise)
  // -------------------------------------------------------------
  const itemTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);

  // Delivery fee logic: always apply delivery fee for delivery mode unless coupon is freeDel (bypasses free threshold)
  const isFreeDeliveryCoupon = coupon && coupon.type === "freeDel";
  const finalDeliveryFee =
    orderMode.mode === "delivery" && !isFreeDeliveryCoupon
      ? deliveryFee
      : 0;

  // Discount from coupon
  const finalDiscount = couponDiscount;

  // Subtotal before tax
  const subTotalBeforeTax = Math.max(0, itemTotal - finalDiscount);

  // GST calculation (in paise)
  const finalGst = Math.round((subTotalBeforeTax * gstPercent) / 100);

  // Grand Total
  const grandTotal = subTotalBeforeTax + finalDeliveryFee + finalGst;

  const isAddressValid = orderMode.mode === "delivery" ? isAddressInUmbraj(orderMode.deliveryAddress) : true;
  const isMinAmountMet = orderMode.mode === "delivery" ? itemTotal >= 15000 : true;

  const isCheckoutDisabled =
    items.length === 0 ||
    (orderMode.mode === "delivery" &&
      (!orderMode.deliveryAddress.trim() || !isAddressValid || !isMinAmountMet));

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter">
      <h1 className="text-3xl font-black font-poppins text-charcoal mb-8">Shopping Cart</h1>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-150 shadow-sm max-w-xl mx-auto">
          <span className="text-6xl mb-4 block animate-bounce">🍕</span>
          <h2 className="text-xl font-bold text-charcoal font-poppins mb-2">Your Cart is Empty</h2>
          <p className="text-sm text-gray-500 mb-8 leading-relaxed">
            You haven't added any items to your order yet. Take a look at our menu to explore delicious food options!
          </p>
          <Link
            to="/menu"
            className="inline-block bg-primary text-white py-3 px-8 rounded-xl font-semibold hover:bg-primary-dark transition shadow-lg shadow-primary/20"
          >
            Go To Menu Page
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Cart Items & Customizations */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Mode Alert Strip */}
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-charcoal font-poppins text-sm uppercase tracking-wider">
                    Ordering Mode:
                  </span>
                  <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-full capitalize">
                    {orderMode.mode === "dineIn" ? "Dine-In" : orderMode.mode}
                  </span>
                </div>
                {orderMode.mode === "delivery" && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin size={12} className="text-primary shrink-0" />
                    <span className="truncate max-w-[280px]">
                      {orderMode.deliveryAddress || "No address entered yet"}
                    </span>
                  </p>
                )}
                {orderMode.mode === "takeaway" && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock size={12} className="text-primary shrink-0" />
                    <span>Time: {orderMode.pickupTime || "As soon as possible (20 mins)"}</span>
                  </p>
                )}
                {orderMode.mode === "dineIn" && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Users size={12} className="text-primary shrink-0" />
                    <span>Guests: {orderMode.dineInGuests}</span>
                  </p>
                )}
              </div>
              <button
                onClick={() => navigate("/")}
                className="text-xs font-bold text-primary hover:underline border border-primary/20 hover:border-primary px-4 py-2 rounded-xl transition whitespace-nowrap"
              >
                Change Mode
              </button>
            </div>

            {/* Cart Items List */}
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold font-poppins text-charcoal text-base border-b pb-3 mb-2">Cart Items</h3>
              {items.map((item) => (
                <div
                  key={item.uniqueId}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 border-b border-gray-100 last:border-b-0 gap-4"
                >
                  <div className="flex space-x-3 min-w-0">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex-shrink-0">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-lg">
                          {item.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-charcoal text-sm sm:text-base font-poppins truncate">
                        {item.name}
                      </h4>

                      {item.variant && (
                        <span className="text-[10px] bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded-md mr-2 inline-block mt-1">
                          Size: {item.variant}
                        </span>
                      )}
                      {item.addOns && item.addOns.length > 0 && (
                        <span className="text-[10px] bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded-md inline-block mt-1">
                          Add-ons: {item.addOns.join(", ")}
                        </span>
                      )}
                      {item.specialInstructions && (
                        <p className="text-[11px] text-gray-400 italic mt-1 font-medium">
                          Note: "{item.specialInstructions}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quantity and Actions */}
                  <div className="flex items-center space-x-6 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="flex items-center border border-gray-200 rounded-xl p-1 bg-gray-50">
                      <button
                        onClick={() => handleQtyChange(item.uniqueId, item.quantity, -1)}
                        className="p-1 rounded-lg hover:bg-gray-200 text-charcoal transition"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="text-xs font-bold w-6 text-center text-charcoal">{item.quantity}</span>
                      <button
                        onClick={() => handleQtyChange(item.uniqueId, item.quantity, 1)}
                        className="p-1 rounded-lg hover:bg-gray-200 text-charcoal transition"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="font-bold text-charcoal text-sm sm:text-base w-20 text-right">
                      {formatPrice(item.totalPrice)}
                    </span>
                    <button
                      onClick={() => dispatch(removeFromCart(item.uniqueId))}
                      className="text-gray-400 hover:text-primary transition p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Frequently Ordered Together (Upsell) */}
            {upsellItems.length > 0 && (
              <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center space-x-1.5 border-b pb-3 mb-2">
                  <Sparkles size={18} className="text-secondary" />
                  <h3 className="font-bold font-poppins text-charcoal text-base">Frequently Ordered Together</h3>
                </div>
                {upsellLoading ? (
                  <div className="h-20 bg-gray-55 skeleton rounded-xl"></div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {upsellItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center p-3 border border-gray-100 rounded-2xl hover:bg-gray-50 transition"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-50 flex-shrink-0">
                            {item.images && item.images.length > 0 ? (
                              <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-sm">
                                {item.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-charcoal text-xs sm:text-sm truncate max-w-[150px]">
                              {item.name}
                            </h4>
                            <p className="text-xs font-bold text-primary mt-0.5">
                              {formatPrice(
                                item.discountedPrice !== null && item.discountedPrice !== undefined
                                  ? item.discountedPrice
                                  : item.price
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleAddUpsell(item)}
                          className="bg-primary hover:bg-primary-dark text-white text-xs font-bold py-1.5 px-3 rounded-lg transition"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Coupon & Checkout Summary */}
          <div className="space-y-6">
            {/* Promo Coupons Form */}
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold font-poppins text-charcoal text-sm border-b pb-3">Apply Promo Code</h3>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter coupon code..."
                  className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-primary text-charcoal uppercase"
                />
                <button
                  onClick={() => handleApplyCouponCode()}
                  className="bg-secondary hover:bg-secondary-dark text-white text-xs font-bold px-4 rounded-xl transition"
                >
                  Apply
                </button>
              </div>

              {coupon && (
                <div className="bg-green-50 border border-green-200 text-green-800 p-3 rounded-2xl flex items-center justify-between text-xs font-semibold">
                  <div className="flex items-center space-x-1.5">
                    <Check size={16} className="text-green-600 shrink-0" />
                    <span>Coupon "{coupon.code}" Applied!</span>
                  </div>
                  <button onClick={handleRemoveCoupon} className="text-green-800 hover:text-red-600 transition">
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Coupon Chips list */}
              {availableCoupons.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Available Coupons</p>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCoupons.map((c) => {
                      const isApplied = coupon && coupon.code === c.code;
                      return (
                        <button
                          key={c.code}
                          onClick={() => handleApplyCouponCode(c.code)}
                          disabled={isApplied}
                          className={`text-[10px] font-bold px-3 py-1.5 rounded-full border transition flex items-center space-x-1 ${
                            isApplied
                              ? "bg-green-100 border-green-300 text-green-700 font-semibold"
                              : "border-gray-200 bg-white text-gray-500 hover:border-primary hover:text-primary"
                          }`}
                        >
                          <Tag size={10} />
                          <span>{c.code}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Order Summary Card */}
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold font-poppins text-charcoal text-sm border-b pb-3">Order Summary</h3>
              <div className="space-y-3.5 text-xs text-gray-600 font-medium">
                <div className="flex justify-between">
                  <span>Item Total</span>
                  <span className="text-charcoal">{formatPrice(itemTotal)}</span>
                </div>
                {coupon && (
                  <div className="flex justify-between text-green-700">
                    <span className="flex items-center gap-1">
                      Discount ({coupon.code})
                    </span>
                    <span>-{formatPrice(finalDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="text-charcoal">
                    {finalDeliveryFee > 0 ? formatPrice(finalDeliveryFee) : "Free"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({gstPercent}%)</span>
                  <span className="text-charcoal">{formatPrice(finalGst)}</span>
                </div>
                <div className="flex justify-between text-base font-black border-t pt-4 text-charcoal font-poppins">
                  <span>Grand Total</span>
                  <span className="text-primary">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              {/* COD Label Strip */}
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 flex items-start space-x-3 text-xs font-semibold leading-relaxed mt-4">
                <span className="text-xl shrink-0">💵</span>
                <div>
                  <p className="font-bold text-amber-950 font-poppins text-xs">Cash on Delivery (COD) Only</p>
                  <p className="text-[10px] text-amber-800 font-normal mt-0.5">
                    We support Cash on Delivery ONLY to keep ordering accessible and secure. Pay in cash when your order arrives.
                  </p>
                </div>
              </div>

              {orderMode.mode === "delivery" && !orderMode.deliveryAddress.trim() && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-3 flex items-center space-x-2 text-xs">
                  <ShieldAlert size={16} className="text-red-600 shrink-0" />
                  <span className="font-medium">Please enter your delivery address to proceed.</span>
                </div>
              )}

              {orderMode.mode === "delivery" && orderMode.deliveryAddress.trim() && !isAddressValid && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-3 flex items-start space-x-2 text-xs">
                  <ShieldAlert size={16} className="text-red-600 shrink-0 mt-0.5" />
                  <span className="font-medium">
                    We only deliver within Umbraj (415109). Please update your delivery address to a location in Umbraj.
                  </span>
                </div>
              )}

              {orderMode.mode === "delivery" && !isMinAmountMet && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-3 flex items-start space-x-2 text-xs">
                  <ShieldAlert size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <span className="font-medium">
                    Minimum order amount for delivery is {formatPrice(15000)}. Your current items total is {formatPrice(itemTotal)}.
                  </span>
                </div>
              )}

              <button
                onClick={() => navigate("/checkout")}
                disabled={isCheckoutDisabled}
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition duration-300 shadow-lg shadow-primary/20 text-center text-sm disabled:bg-gray-300 disabled:shadow-none flex items-center justify-center space-x-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
