import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Check, ArrowRight, ShoppingBag } from "lucide-react";
import { useSelector } from "react-redux";

export default function OrderConfirmed() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const settings = useSelector((state) => state.menu.settings);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        const docRef = doc(db, "orders", orderId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setOrder(snap.data());
        }
      } catch (e) {
        console.error("Error loading confirmed order:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchOrderDetails();
  }, [orderId]);

  const formatPrice = (paise) => {
    if (paise === null || paise === undefined || isNaN(paise)) return "Pending";
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  const getWhatsAppShareLink = () => {
    if (!order) return "";
    
    let cleanPhone = (settings?.phone || "+91 84828 65983").replace(/[^0-9]/g, "");
    if (cleanPhone.length === 10) {
      cleanPhone = "91" + cleanPhone;
    }

    const itemsText = order.items
      .map((item) => `• ${item.quantity}x ${item.name}${item.variant ? ` (${item.variant})` : ""}`)
      .join("\n");

    const deliveryAddressText =
      order.orderType === "delivery" && order.deliveryAddress
        ? `📍 *Delivery Address:*\n${order.deliveryAddress.name}\n${order.deliveryAddress.phone}\n${order.deliveryAddress.flat}, ${order.deliveryAddress.street}, ${order.deliveryAddress.city} - ${order.deliveryAddress.pincode}`
        : "";

    const text = `🍽️ *New Order Placed at CHrexas Cafe!*

🆔 *Order ID:* #${order.orderId}
📦 *Order Type:* ${
      order.orderType === "dineIn"
        ? "Dine-In Pre-order"
        : order.orderType === "takeaway"
        ? "Takeaway"
        : "Delivery"
    }

👤 *Customer Details:*
Name: ${order.customerName}
Phone: ${order.customerPhone}

${deliveryAddressText}

🛒 *Items Ordered:*
${itemsText}

💵 *Payment Method:* Cash on Delivery (COD)

⏳ Please confirm my order and send the final bill amount!`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-charcoal font-medium">Fetching order confirmation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center font-inter">
      {/* Animated Success Checkmark */}
      <div className="flex justify-center mb-8">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center animate-pulse border-4 border-green-200">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg animate-bounce">
            <Check size={36} strokeWidth={3} />
          </div>
        </div>
      </div>

      <h1 className="text-3xl font-black font-poppins text-charcoal tracking-wide mb-2">Order Submitted!</h1>
      <p className="text-sm text-gray-500 max-w-sm mx-auto leading-relaxed mb-6">
        Thank you! Your order has been submitted. Confirm via WhatsApp below to verify your final bill and start preparation.
      </p>

      {/* Order Info Card */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4 text-left mb-8 border-t-4 border-primary">
        <div className="flex justify-between items-center border-b border-gray-100 pb-3">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Order ID</span>
          <span className="text-sm font-black text-charcoal font-poppins">#{orderId}</span>
        </div>
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Bill</span>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg uppercase tracking-wider">
            ⏳ Verification Pending
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <button
          onClick={() => navigate(`/track-order/${orderId}`)}
          className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition duration-300 shadow-lg shadow-primary/20 text-sm flex items-center justify-center space-x-2"
        >
          <span>Track Your Order Live</span>
          <ArrowRight size={16} />
        </button>

        {order && (
          <div className="space-y-1.5 w-full">
            <a
              href={getWhatsAppShareLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-xl transition duration-300 shadow-lg shadow-green-600/10 text-sm flex items-center justify-center space-x-2.5"
            >
              <svg className="w-4.5 h-4.5 text-white fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.704 1.459h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              <span>Confirm & Send Order via WhatsApp</span>
            </a>
            <p className="text-[10px] text-gray-400 text-center leading-normal">
              Highly recommended: Send the receipt to our official WhatsApp chat for instant kitchen confirmation.
            </p>
          </div>
        )}

        <Link
          to="/"
          className="w-full border border-gray-200 text-gray-500 hover:text-charcoal py-3.5 rounded-xl transition duration-300 text-sm flex items-center justify-center space-x-2 bg-white"
        >
          <ShoppingBag size={16} />
          <span>Back to Home</span>
        </Link>
      </div>
    </div>
  );
}
