import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useSelector } from "react-redux";
import { Phone, MessageSquare, AlertCircle, ShoppingBag, Clock, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";

export default function OrderTracking() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const settings = useSelector((state) => state.menu.settings);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // 7.3 REAL-TIME LISTENER
    const docRef = doc(db, "orders", orderId);
    const unsub = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setOrder(snapshot.data());
        } else {
          setError("Order not found or invalid Order ID.");
        }
        setLoading(false);
      },
      (err) => {
        console.error("Error tracking order:", err);
        setError("Unable to connect to database. Please check your network.");
        setLoading(false);
      }
    );

    return () => unsub(); // Unsubscribe on unmount
  }, [orderId]);

  const formatPrice = (paise) => {
    if (paise === null || paise === undefined || isNaN(paise)) return "Pending";
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-charcoal font-medium">Connecting to live tracking...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center font-inter">
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-charcoal mb-2 font-poppins">Order Not Found</h2>
        <p className="text-sm text-gray-500 mb-6">{error || "This order does not exist or you don't have access."}</p>
        <button
          onClick={() => navigate("/")}
          className="bg-primary text-white py-2.5 px-6 rounded-xl font-semibold hover:bg-primary-dark transition text-sm"
        >
          Back to Home
        </button>
      </div>
    );
  }

  // Get WhatsApp support link
  let cleanPhone = (settings?.phone || "+91 84828 65983").replace(/[^0-9]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  }
  const supportText = `Hi, I want to check the status of my order FZ-${orderId}. Please confirm.`;
  const supportLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(supportText)}`;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-inter">
      <div className="flex justify-between items-center mb-6">
        <div>
          <span className="text-[10px] bg-primary/10 text-primary font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Live Order Status
          </span>
          <h1 className="text-2xl font-black font-poppins text-charcoal mt-1">Track Order: #{orderId}</h1>
        </div>
        <button
          onClick={() => navigate("/profile")}
          className="text-xs font-bold text-gray-500 hover:text-primary hover:underline border border-gray-200 px-4 py-2 rounded-xl bg-white transition"
        >
          My Orders
        </button>
      </div>

    {/* 7.1 ORDER STATUS DISPLAY CARD */}
    <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm text-center space-y-5 border-t-8 border-primary">
      <div className="inline-flex items-center space-x-2 bg-green-50 border border-green-200 text-green-800 font-black text-[10px] px-5 py-2.5 rounded-2xl uppercase tracking-wider font-poppins">
        <span className="w-2 h-2 rounded-full bg-green-600 animate-ping shrink-0" />
        <span>💬 WhatsApp Live Track</span>
      </div>
      <h2 className="text-xl font-bold text-charcoal font-poppins">Order Status is Managed via WhatsApp</h2>
      <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
        We process and verify all orders manually. Click below to message our kitchen team directly for preparation and delivery status updates.
      </p>

      <a
        href={supportLink}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 px-8 rounded-xl transition duration-300 shadow-lg shadow-green-600/15 text-xs mx-auto"
      >
        <svg className="w-4.5 h-4.5 text-white fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.704 1.459h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        <span>Ask Cafe for Live Status</span>
      </a>
    </div>

      {/* 7.2 ORDER DETAILS PANEL */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm mt-6 space-y-6">
        <h3 className="font-bold font-poppins text-charcoal text-base border-b pb-3 mb-2">Order Details</h3>
        
        {/* Basic Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium text-gray-500">
          <div>
            <p className="font-bold text-gray-400 uppercase tracking-wider text-[10px]">Order Type</p>
            <p className="text-charcoal mt-1 capitalize font-bold">{order.orderType === "dineIn" ? "Dine-In" : order.orderType}</p>
          </div>
          <div>
            <p className="font-bold text-gray-400 uppercase tracking-wider text-[10px]">Payment Method</p>
            <p className="text-charcoal mt-1 font-bold">Cash on Delivery</p>
          </div>
          <div>
            <p className="font-bold text-gray-400 uppercase tracking-wider text-[10px]">Placed At</p>
            <p className="text-charcoal mt-1">
              {order.createdAt ? new Date(order.createdAt.toMillis()).toLocaleTimeString() : "Pending"}
            </p>
          </div>
          <div>
            <p className="font-bold text-gray-400 uppercase tracking-wider text-[10px]">Grand Total</p>
            <p className="text-amber-600 mt-1 font-bold font-poppins text-[11px] uppercase tracking-wide">To Be Confirmed</p>
          </div>
        </div>

        {/* Address / Time / dine-in details */}
        {order.orderType === "delivery" && order.deliveryAddress && (
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-1">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Delivery Address</h4>
            <p className="text-xs font-bold text-charcoal">{order.deliveryAddress.name}</p>
            <p className="text-xs text-gray-500 leading-relaxed">
              {order.deliveryAddress.flat}, {order.deliveryAddress.street}, {order.deliveryAddress.landmark}, {order.deliveryAddress.city} - {order.deliveryAddress.pincode}
            </p>
            <p className="text-xs text-gray-500 pt-1 font-semibold">Phone: {order.deliveryAddress.phone}</p>
          </div>
        )}

        {order.orderType === "takeaway" && order.pickupTime && (
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Pickup Timing</h4>
            <p className="text-xs font-semibold text-charcoal mt-1">Ready at: {order.pickupTime}</p>
          </div>
        )}

        {order.orderType === "dineIn" && (
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dine-in Guests</h4>
              <p className="text-xs font-semibold text-charcoal mt-1">{order.dineInGuests || 2} Guests</p>
            </div>
            {order.specialDineInRequest && (
              <div>
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Special Requests</h4>
                <p className="text-xs text-gray-600 italic mt-1">"{order.specialDineInRequest}"</p>
              </div>
            )}
          </div>
        )}

        {/* Itemized List */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b pb-1.5">Items Ordered</h4>
          <div className="space-y-3">
            {order.items &&
              order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs text-charcoal">
                  <div className="truncate max-w-[70%]">
                    <span className="font-bold">{item.quantity}x </span>
                    <span className="font-medium text-gray-700">{item.name}</span>
                    {item.variant && <span className="text-[10px] text-gray-400 font-semibold"> ({item.variant})</span>}
                    {item.addOns && item.addOns.length > 0 && (
                      <p className="text-[10px] text-gray-400 leading-none mt-0.5">Extra: {item.addOns.join(", ")}</p>
                    )}
                    {item.specialInstructions && (
                      <p className="text-[10px] text-gray-400 italic">"{item.specialInstructions}"</p>
                    )}
                  </div>
                  <span className="font-semibold text-gray-700">{formatPrice(item.totalPrice)}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Pricing notice instead of breakdown */}
        <div className="border-t border-gray-100 pt-4 space-y-2 text-xs font-semibold text-gray-500">
          <div className="bg-amber-50/60 border border-amber-200/60 text-amber-900 rounded-2xl p-4 space-y-1 text-xs text-left">
            <p className="font-bold text-amber-950 font-poppins">💰 Price & Bill Confirmation</p>
            <p className="text-gray-600 leading-relaxed mt-0.5">
              The final bill amount (including items, taxes, delivery fees, and discounts) will be calculated and confirmed by our kitchen staff via WhatsApp.
            </p>
          </div>
        </div>
      </div>

      {/* Support Strip */}
      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <a
          href={supportLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-xl transition duration-300 shadow text-center text-xs flex items-center justify-center space-x-2"
        >
          <MessageSquare size={16} />
          <span>Need Help? Chat on WhatsApp</span>
        </a>
        <button
          onClick={() => window.print()}
          className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-charcoal font-semibold py-3.5 px-6 rounded-xl transition text-xs"
        >
          Print Bill / Receipt
        </button>
      </div>
    </div>
  );
}
