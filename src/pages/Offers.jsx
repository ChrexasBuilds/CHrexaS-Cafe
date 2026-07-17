import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { applyCoupon } from "../store/cartSlice";
import { Tag, Calendar, ShoppingBag, Gift, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

export default function Offers() {
  const dispatch = useDispatch();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all"); // 'all' | 'delivery' | 'takeaway' | 'dineIn'

  useEffect(() => {
    fetchActiveCoupons();
  }, []);

  const fetchActiveCoupons = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "coupons"), where("isActive", "==", true));
      const snap = await getDocs(q);
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      
      // Filter out expired coupons client-side
      const activeList = list.filter((c) => {
        if (!c.expiresAt) return true;
        return c.expiresAt.toMillis() > Date.now();
      });

      setCoupons(activeList);
    } catch (e) {
      console.error("Error fetching coupons:", e);
      toast.error("Failed to load active offers");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = (coupon) => {
    dispatch(applyCoupon(coupon));
    toast.success(`Coupon code "${coupon.code}" copied & selected! Go to cart to check total.`);
  };

  const formatPrice = (paise) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  const filteredCoupons = coupons.filter((c) => {
    if (filterType === "all") return true;
    return c.applicableOn === "all" || c.applicableOn === filterType;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter">
      {/* Page Header */}
      <div className="text-center max-w-xl mx-auto mb-10">
        <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Special deals</span>
        <h1 className="text-3xl md:text-4xl font-black font-poppins text-charcoal mt-1">Offers & Promo Codes</h1>
        <div className="w-16 h-1 bg-primary mx-auto mt-3 rounded-full" />
        <p className="text-sm text-gray-500 mt-4 leading-relaxed">
          Order your favorite meals and save big with these exclusive discount codes. Cash on Delivery supported on all orders!
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex justify-center space-x-2 mb-8 bg-white border border-gray-100 p-1.5 rounded-2xl max-w-md mx-auto shadow-sm">
        {[
          { id: "all", label: "All Deals" },
          { id: "delivery", label: "Delivery" },
          { id: "takeaway", label: "Takeaway" },
          { id: "dineIn", label: "Dine-In" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterType(tab.id)}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition font-poppins ${
              filterType === tab.id
                ? "bg-primary text-white"
                : "text-gray-500 hover:text-charcoal hover:bg-gray-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Coupons Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-white border border-gray-100 rounded-3xl skeleton"></div>
          ))}
        </div>
      ) : filteredCoupons.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-150 shadow-sm max-w-md mx-auto">
          <Gift className="mx-auto text-gray-300 mb-3" size={48} />
          <h3 className="text-lg font-bold text-charcoal font-poppins">No Active Offers</h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            There are currently no active promotional deals in this category. Check back soon for exciting discounts!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCoupons.map((coupon) => (
            <div
              key={coupon.code}
              className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:shadow-lg transition-all duration-300 border-t-4 border-primary relative overflow-hidden group"
            >
              {/* Semi circle cutouts for coupon design */}
              <div className="absolute top-1/2 -left-3 w-6 h-6 bg-gray-50 rounded-full border border-gray-100 shadow-inner z-10" />
              <div className="absolute top-1/2 -right-3 w-6 h-6 bg-gray-50 rounded-full border border-gray-100 shadow-inner z-10" />

              <div>
                <div className="flex justify-between items-start">
                  <span className="text-[10px] bg-primary/10 text-primary font-black px-2.5 py-1 rounded-full uppercase tracking-wider font-poppins">
                    {coupon.code}
                  </span>
                  <span className="text-[10px] text-gray-400 capitalize font-bold">
                    For: {coupon.applicableOn === "all" ? "All Modes" : coupon.applicableOn}
                  </span>
                </div>

                <h3 className="font-bold font-poppins text-charcoal text-base mt-4 leading-snug group-hover:text-primary transition duration-200">
                  {coupon.title}
                </h3>
                <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                  {coupon.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-dashed border-gray-100 flex items-center justify-between">
                <div className="flex items-center space-x-2 text-[10px] text-gray-400 font-semibold">
                  <Calendar size={12} />
                  <span>
                    Expires: {coupon.expiresAt ? new Date(coupon.expiresAt.toMillis()).toLocaleDateString() : "Never"}
                  </span>
                </div>
                <button
                  onClick={() => handleApply(coupon)}
                  className="bg-primary hover:bg-primary-dark text-white text-xs font-bold py-2 px-4 rounded-xl transition flex items-center space-x-1 shadow shadow-primary/10"
                >
                  <span>Apply Code</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
