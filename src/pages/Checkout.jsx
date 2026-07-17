import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  getDoc,
  writeBatch,
  serverTimestamp,
  addDoc,
  setDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase";
import { clearCart } from "../store/cartSlice";
import { ShoppingBag, MapPin, Clock, Users, CheckSquare, Plus, Check } from "lucide-react";
import toast from "react-hot-toast";
import { isAddressInUmbraj } from "../utils/address";
import { sendTelegramNotification } from "../utils/telegram";

export default function Checkout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Redux state
  const { user } = useSelector((state) => state.auth);
  const { items, coupon, couponDiscount } = useSelector((state) => state.cart);
  const orderMode = useSelector((state) => state.orderMode);
  const settings = useSelector((state) => state.menu.settings);
  const menuItems = useSelector((state) => state.menu.menuItems);

  // Addresses state
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);

  // New Address Form fields
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrName, setAddrName] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrFlat, setAddrFlat] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrLandmark, setAddrLandmark] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPincode, setAddrPincode] = useState("");

  // Takeaway date/time selector
  const [takeawayDate, setTakeawayDate] = useState("today"); // 'today' | 'tomorrow'
  const [takeawayTime, setTakeawayTime] = useState("");
  const [timeSlots, setTimeSlots] = useState([]);

  // Dine-in fields
  const [dineInGuests, setDineInGuests] = useState(orderMode.dineInGuests || 2);
  const [specialDineInRequest, setSpecialDineInRequest] = useState(orderMode.specialDineInRequest || "");

  // Order placing loading state
  const [placingOrder, setPlacingOrder] = useState(false);

  // Settings configurations
  const gstPercent = settings?.gstPercent || 5;
  const deliveryFee = settings?.deliveryFee || 4000;
  const freeDeliveryThreshold = settings?.freeDeliveryThreshold || 30000;

  useEffect(() => {
    if (items.length === 0) {
      navigate("/cart");
      return;
    }
    if (user) {
      fetchSavedAddresses();
    }
    generateTimeSlots();
  }, [user, items]);

  const fetchSavedAddresses = async () => {
    setAddressesLoading(true);
    try {
      const q = collection(db, "users", user.uid, "addresses");
      const snap = await getDocs(q);
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setSavedAddresses(list);
      // Select default or first address if available and in Umbraj
      const defAddr = list.find((a) => a.isDefault && isAddressInUmbraj(a)) || list.find((a) => isAddressInUmbraj(a));
      if (defAddr) {
        setSelectedAddressId(defAddr.id);
        // Pre-fill delivery address in Redux orderMode
        const textAddr = `${defAddr.flat}, ${defAddr.street}, ${defAddr.landmark}, ${defAddr.city} - ${defAddr.pincode}`;
        // Set address context
      }
    } catch (e) {
      console.error("Error loading saved addresses:", e);
    } finally {
      setAddressesLoading(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addrName || !addrPhone || !addrFlat || !addrStreet || !addrCity || !addrPincode) {
      toast.error("Please fill in all required address fields");
      return;
    }

    // Validation: Only deliver in Umbraj
    const addressStr = `${addrFlat} ${addrStreet} ${addrLandmark} ${addrCity} ${addrPincode}`;
    if (!isAddressInUmbraj(addressStr)) {
      toast.error("We only deliver to Umbraj (pincode 415109). Please enter an address in Umbraj.");
      return;
    }

    try {
      const addressData = {
        label: addrLabel,
        name: addrName,
        phone: addrPhone,
        flat: addrFlat,
        street: addrStreet,
        landmark: addrLandmark,
        city: addrCity,
        pincode: addrPincode,
        isDefault: savedAddresses.length === 0, // Make default if it is the first address
      };

      // Write to Firestore users/{uid}/addresses
      const subColRef = collection(db, "users", user.uid, "addresses");
      const docRef = await addDoc(subColRef, addressData);

      toast.success("New address saved!");
      setShowNewAddressForm(false);
      setAddrName("");
      setAddrPhone("");
      setAddrFlat("");
      setAddrStreet("");
      setAddrLandmark("");
      setAddrCity("");
      setAddrPincode("");

      // Refresh addresses and auto select the new one
      await fetchSavedAddresses();
      setSelectedAddressId(docRef.id);
    } catch (err) {
      console.error("Error saving address:", err);
      toast.error("Failed to save address");
    }
  };

  const generateTimeSlots = () => {
    // Generate 15 minute interval slots between open and close hours (e.g. 09:00 to 22:00)
    const openTime = settings?.operatingHours?.monday?.open || "09:00";
    const closeTime = settings?.operatingHours?.monday?.close || "22:00";

    const [openH, openM] = openTime.split(":").map(Number);
    const [closeH, closeM] = closeTime.split(":").map(Number);

    const slots = [];
    let curH = openH;
    let curM = openM;

    while (curH < closeH || (curH === closeH && curM <= closeM)) {
      const timeStr = `${String(curH).padStart(2, "0")}:${String(curM).padStart(2, "0")}`;
      slots.push(timeStr);
      curM += 15;
      if (curM >= 60) {
        curH += 1;
        curM = 0;
      }
    }
    setTimeSlots(slots);
    if (slots.length > 0) {
      setTakeawayTime(slots[0]);
    }
  };

  const formatPrice = (paise) => {
    if (paise === null || paise === undefined || isNaN(paise)) return "Pending";
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  // -------------------------------------------------------------
  // CALCULATIONS (In Paise)
  // -------------------------------------------------------------
  const itemTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);

  const isFreeDeliveryCoupon = coupon && coupon.type === "freeDel";
  const finalDeliveryFee =
    orderMode.mode === "delivery" && !isFreeDeliveryCoupon
      ? deliveryFee
      : 0;

  const finalDiscount = couponDiscount;
  const subTotalBeforeTax = Math.max(0, itemTotal - finalDiscount);
  const finalGst = Math.round((subTotalBeforeTax * gstPercent) / 100);
  const grandTotal = subTotalBeforeTax + finalDeliveryFee + finalGst;

  // -------------------------------------------------------------
  // SUBMIT / PLACE ORDER
  // -------------------------------------------------------------
  const handlePlaceOrder = async () => {
    if (placingOrder) return;
    setPlacingOrder(true);

    try {
      // 1. Address and Minimum Order validations
      let shippingAddress = null;
      if (orderMode.mode === "delivery") {
        if (itemTotal < 15000) {
          toast.error("Minimum order amount for delivery is ₹150");
          setPlacingOrder(false);
          return;
        }

        const selectedAddr = savedAddresses.find((a) => a.id === selectedAddressId);
        if (!selectedAddr) {
          toast.error("Please select a delivery address");
          setPlacingOrder(false);
          return;
        }

        if (!isAddressInUmbraj(selectedAddr)) {
          toast.error("We only deliver to Umbraj (pincode 415109). Please select a valid address.");
          setPlacingOrder(false);
          return;
        }

        shippingAddress = {
          name: selectedAddr.name,
          phone: selectedAddr.phone,
          flat: selectedAddr.flat,
          street: selectedAddr.street,
          landmark: selectedAddr.landmark,
          city: selectedAddr.city,
          pincode: selectedAddr.pincode,
        };
      }

      // 2. Validate Cart Prices client-side against Redux cached menu list to prevent stale data
      for (const cartItem of items) {
        const serverItem = menuItems.find((mi) => mi.id === cartItem.menuItemId);
        if (!serverItem) {
          toast.error(`Item "${cartItem.name}" is no longer available.`);
          setPlacingOrder(false);
          return;
        }
        const serverBasePrice =
          serverItem.discountedPrice !== null && serverItem.discountedPrice !== undefined
            ? serverItem.discountedPrice
            : serverItem.price;

        let serverVariantAdd = 0;
        if (cartItem.variant && serverItem.variants) {
          const matchingV = serverItem.variants.find((v) => v.name === cartItem.variant);
          if (matchingV) serverVariantAdd = matchingV.priceAdd;
        }

        let serverAddOnsCost = 0;
        if (cartItem.addOns && cartItem.addOns.length > 0 && serverItem.addOns) {
          cartItem.addOns.forEach((addOnName) => {
            const matchingA = serverItem.addOns.find((a) => a.name === addOnName);
            if (matchingA) serverAddOnsCost += matchingA.price;
          });
        }

        const calculatedUnitPrice = serverBasePrice + serverVariantAdd + serverAddOnsCost;
        if (calculatedUnitPrice !== cartItem.unitPrice) {
          toast.error(`Prices have updated for "${cartItem.name}". Reloading cart.`);
          // Clear cart or trigger price sync
          setPlacingOrder(false);
          return;
        }
      }

      // 3. Re-validate Coupon client-side (Read coupon doc from Firestore)
      let finalAppliedCouponCode = null;
      let finalAppliedDiscount = finalDiscount;

      if (coupon) {
        const couponRef = doc(db, "coupons", coupon.code);
        const couponSnap = await getDoc(couponRef);

        if (!couponSnap.exists()) {
          toast.error("Applied coupon code is no longer valid");
          setPlacingOrder(false);
          return;
        }

        const liveCoupon = couponSnap.data();
        if (!liveCoupon.isActive) {
          toast.error("Applied coupon has expired or is deactivated");
          setPlacingOrder(false);
          return;
        }

        if (liveCoupon.usageLimit !== null && liveCoupon.usageCount >= liveCoupon.usageLimit) {
          toast.error("Applied coupon has reached usage limit");
          setPlacingOrder(false);
          return;
        }

        const timesUsed = liveCoupon.usedByUsers
          ? liveCoupon.usedByUsers.filter((uid) => uid === user.uid).length
          : 0;
        if (timesUsed >= liveCoupon.perUserLimit) {
          toast.error("You have already used this coupon code");
          setPlacingOrder(false);
          return;
        }

        finalAppliedCouponCode = coupon.code;
      }

      // 4. Generate Order ID (FZ-Year-Random5Digits)
      const currentYear = new Date().getFullYear();
      const randomDigits = Math.floor(10000 + Math.random() * 90000);
      const generatedOrderId = `FZ-${currentYear}-${randomDigits}`;

      // 5. Structure Order Payload
      const orderPayload = {
        orderId: generatedOrderId,
        userId: user.uid,
        customerName: user.displayName || user.name,
        customerPhone: shippingAddress?.phone || user.phone || addrPhone || "No Phone",
        orderType: orderMode.mode, // 'delivery' | 'takeaway' | 'dineIn'
        deliveryAddress: shippingAddress,
        pickupTime: orderMode.mode === "takeaway" ? `${takeawayDate} at ${takeawayTime}` : null,
        dineInGuests: orderMode.mode === "dineIn" ? dineInGuests : null,
        specialDineInRequest: orderMode.mode === "dineIn" ? specialDineInRequest : null,
        items: items.map((i) => ({
          menuItemId: i.menuItemId,
          name: i.name,
          variant: i.variant,
          addOns: i.addOns,
          spiceLevel: i.spiceLevel,
          specialInstructions: i.specialInstructions,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          totalPrice: i.totalPrice,
        })),
        couponCode: finalAppliedCouponCode,
        couponDiscount: null,
        itemTotal: null,
        deliveryFee: null,
        gst: null,
        grandTotal: null,
        paymentMethod: "cod",
        paymentStatus: "pending",
        status: "pending", // 'pending' | 'accepted' | 'not_available'
        estimatedMinutes: null,
        cancelReason: null,
        acceptedAt: null,
        rejectedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // 6. Write to Firestore inside a single batch or atomically using client SDK
      const batch = writeBatch(db);
      const orderDocRef = doc(db, "orders", generatedOrderId);
      batch.set(orderDocRef, orderPayload);

      // If coupon used, atomically increment usageCount and record UID in usedByUsers array
      if (finalAppliedCouponCode) {
        const couponDocRef = doc(db, "coupons", finalAppliedCouponCode);
        
        // Fetch current array to merge values manually (since client-side offline arrays need merging or simple arrayUnion)
        const currentUsedByUsers = coupon.usedByUsers || [];
        const updatedUsedByUsers = [...currentUsedByUsers, user.uid];

        batch.update(couponDocRef, {
          usageCount: (coupon.usageCount || 0) + 1,
          usedByUsers: updatedUsedByUsers,
        });
      }

      await batch.commit();

      try {
        await sendTelegramNotification(orderPayload, settings);
      } catch (err) {
        console.error("Telegram notification error:", err);
      }

      toast.success("Order Placed Successfully!");
      dispatch(clearCart()); // Empty Cart in Redux & LocalStorage
      navigate(`/order-confirmed/${generatedOrderId}`);
    } catch (e) {
      console.error("Order placing failure:", e);
      toast.error("Failed to place order. Try again.");
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter">
      <h1 className="text-3xl font-black font-poppins text-charcoal mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Columns: Delivery / Pickup Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Mode Banner */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex items-center space-x-4">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
              {orderMode.mode === "delivery" && <MapPin size={24} />}
              {orderMode.mode === "takeaway" && <Clock size={24} />}
              {orderMode.mode === "dineIn" && <Users size={24} />}
            </div>
            <div>
              <h2 className="font-bold font-poppins text-charcoal text-base capitalize">
                {orderMode.mode === "dineIn" ? "Dine-In pre-order details" : `${orderMode.mode} Details`}
              </h2>
              <p className="text-xs text-gray-400">
                You are currently placing a {orderMode.mode === "dineIn" ? "Dine-In pre-order" : orderMode.mode} order
              </p>
            </div>
          </div>

          {/* Delivery Address Section */}
          {orderMode.mode === "delivery" && (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                <h3 className="font-bold font-poppins text-charcoal text-sm">Select Delivery Address</h3>
                <button
                  onClick={() => setShowNewAddressForm(!showNewAddressForm)}
                  className="flex items-center space-x-1 text-xs font-bold text-primary hover:underline border border-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary/5 transition"
                >
                  <Plus size={14} />
                  <span>Add New</span>
                </button>
              </div>

              {/* Saved Address Cards Grid */}
              {addressesLoading ? (
                <div className="h-20 bg-gray-50 skeleton rounded-2xl"></div>
              ) : savedAddresses.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-xs text-gray-500 italic mb-3">No saved addresses found.</p>
                  <button
                    onClick={() => setShowNewAddressForm(true)}
                    className="bg-primary text-white text-xs font-semibold py-2 px-5 rounded-lg"
                  >
                    Add Address Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    const inUmbraj = isAddressInUmbraj(addr);
                    return (
                      <div
                        key={addr.id}
                        onClick={() => inUmbraj && setSelectedAddressId(addr.id)}
                        className={`p-4 border rounded-2xl cursor-pointer transition relative flex flex-col justify-between ${
                          !inUmbraj
                            ? "border-red-100 bg-red-50/10 text-gray-400 opacity-60 cursor-not-allowed"
                            : isSelected
                            ? "border-primary bg-primary/5 text-primary shadow"
                            : "border-gray-200 text-charcoal hover:bg-gray-55"
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] bg-charcoal/5 font-black text-charcoal px-2 py-0.5 rounded uppercase tracking-wider">
                              {addr.label}
                            </span>
                            {!inUmbraj && (
                              <span className="text-[9px] bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                                Out of Area
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-charcoal text-xs mt-2.5">{addr.name}</h4>
                          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                            {addr.flat}, {addr.street}, {addr.landmark}, {addr.city} - {addr.pincode}
                          </p>
                          <p className="text-[10px] text-gray-400 mt-2 font-medium">Phone: {addr.phone}</p>
                        </div>
                        {isSelected && inUmbraj && (
                          <div className="absolute top-4 right-4 bg-primary text-white p-1 rounded-full">
                            <Check size={12} strokeWidth={3} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add New Address Form Modal/Panel */}
              {showNewAddressForm && (
                <form onSubmit={handleSaveAddress} className="border-t border-gray-100 pt-6 space-y-4">
                  <h4 className="font-bold font-poppins text-charcoal text-xs">Add New Address</h4>
                  <div className="flex space-x-3">
                    {["Home", "Work", "Other"].map((lbl) => (
                      <button
                        type="button"
                        key={lbl}
                        onClick={() => setAddrLabel(lbl)}
                        className={`px-4 py-1.5 rounded-lg border text-xs font-semibold transition ${
                          addrLabel === lbl
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-gray-200 text-gray-500"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Receiver's Name *"
                      required
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number *"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Flat / House / Building *"
                      required
                      value={addrFlat}
                      onChange={(e) => setAddrFlat(e.target.value)}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Street / Area Name *"
                      required
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Landmark (Optional)"
                      value={addrLandmark}
                      onChange={(e) => setAddrLandmark(e.target.value)}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="City *"
                        required
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                      />
                      <input
                        type="text"
                        placeholder="Pincode *"
                        required
                        value={addrPincode}
                        onChange={(e) => setAddrPincode(e.target.value)}
                        className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="flex space-x-3 pt-2">
                    <button
                      type="submit"
                      className="bg-primary text-white font-bold py-2.5 px-6 rounded-xl text-xs transition"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewAddressForm(false)}
                      className="border border-gray-200 text-gray-500 py-2.5 px-6 rounded-xl text-xs transition"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Takeaway Time Slots Section */}
          {orderMode.mode === "takeaway" && (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold font-poppins text-charcoal text-sm border-b pb-3 mb-2">
                Select Pickup Time
              </h3>
              <div className="space-y-4">
                {/* Date select */}
                <div className="flex space-x-3">
                  <button
                    onClick={() => setTakeawayDate("today")}
                    className={`px-4 py-2 border rounded-xl text-xs font-semibold transition ${
                      takeawayDate === "today"
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setTakeawayDate("tomorrow")}
                    className={`px-4 py-2 border rounded-xl text-xs font-semibold transition ${
                      takeawayDate === "tomorrow"
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-gray-200 text-gray-500"
                    }`}
                  >
                    Tomorrow
                  </button>
                </div>

                {/* Time slots select */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase">Available Time Slots</label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[180px] overflow-y-auto pr-1">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setTakeawayTime(slot)}
                        className={`py-2 px-1 border rounded-lg text-xs font-semibold text-center transition ${
                          takeawayTime === slot
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-gray-200 text-charcoal hover:bg-gray-50"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Dine-in Details Section */}
          {orderMode.mode === "dineIn" && (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold font-poppins text-charcoal text-sm border-b pb-3 mb-2">
                Dine-In Reservation Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase">Number of Guests</label>
                  <select
                    value={dineInGuests}
                    onChange={(e) => setDineInGuests(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase">Special Request Notes</label>
                  <input
                    type="text"
                    value={specialDineInRequest}
                    onChange={(e) => setSpecialDineInRequest(e.target.value)}
                    placeholder="e.g. Birthday celebration, window side seat, etc."
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Payment Method section */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold font-poppins text-charcoal text-sm border-b pb-3">Payment Method</h3>
            
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-5 flex items-start space-x-3 text-xs font-semibold leading-relaxed">
              <span className="text-3xl shrink-0">💵</span>
              <div className="space-y-1">
                <h4 className="font-black text-amber-950 font-poppins text-sm">Pay Cash on Delivery (COD) Only</h4>
                <p className="text-xs text-amber-800 font-normal mt-0.5">
                  To keep transactions secure and avoid payment gateway billing limits, CHrexas Cafe operates on Cash on Delivery ONLY.
                  Please keep exact cash ready at the time of delivery or pickup.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary Sidebar */}
        <div className="space-y-6">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b pb-3 mb-2">
              <ShoppingBag size={18} className="text-primary" />
              <h3 className="font-bold font-poppins text-charcoal text-sm">Order Summary</h3>
            </div>

            {/* Non-editable cart list */}
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 border-b pb-3">
              {items.map((item) => (
                <div key={item.uniqueId} className="flex justify-between items-center text-xs text-charcoal">
                  <div className="truncate max-w-[70%]">
                    <span className="font-bold">{item.quantity}x </span>
                    <span className="font-medium text-gray-700">{item.name}</span>
                    {item.variant && <span className="text-[10px] text-gray-400"> ({item.variant})</span>}
                  </div>
                  <span className="font-semibold text-gray-700">{formatPrice(item.totalPrice)}</span>
                </div>
              ))}
            </div>

            {/* Calculations summaries replaced with WhatsApp verification notice */}
            <div className="border-t border-gray-100 pt-4 space-y-3 text-xs text-gray-500 font-medium">
              <div className="bg-amber-50/60 border border-amber-200/60 text-amber-900 rounded-2xl p-4 space-y-1.5">
                <p className="font-bold text-amber-950 font-poppins text-xs flex items-center space-x-1">
                  <span>💰</span>
                  <span>Final Bill Verified on WhatsApp</span>
                </p>
                <p className="text-gray-600 leading-relaxed font-medium text-[11px] text-left">
                  CHrexas Cafe operates on Cash on Delivery (COD). Final prices (including taxes, delivery fees, and promo discounts) will be calculated and confirmed with you via WhatsApp.
                </p>
              </div>
            </div>

            {/* Place Order CTA */}
            <button
              onClick={handlePlaceOrder}
              disabled={placingOrder}
              className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition duration-300 shadow-lg shadow-primary/20 text-center text-sm disabled:bg-gray-300 disabled:shadow-none flex items-center justify-center"
            >
              {placingOrder ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>Confirm & Place Order</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
