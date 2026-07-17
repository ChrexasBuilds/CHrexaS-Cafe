import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, Star, Heart, Check } from "lucide-react";
import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { addToCart } from "../store/cartSlice";
import toast from "react-hot-toast";

export const QuickViewModal = ({ item, isOpen, onClose }) => {
  const dispatch = useDispatch();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [selectedSpiceLevel, setSelectedSpiceLevel] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Initialize defaults when modal opens for a new item
  useEffect(() => {
    if (item) {
      setQuantity(1);
      setSelectedVariant(item.variants && item.variants.length > 0 ? item.variants[0] : null);
      setSelectedAddOns([]);
      setSelectedSpiceLevel(item.spiceLevels && item.spiceLevels.length > 0 ? item.spiceLevels[0] : "");
      setSpecialInstructions("");
      fetchReviews();
    }
  }, [item]);

  const fetchReviews = async () => {
    if (!item) return;
    setReviewsLoading(true);
    try {
      // Fetch latest 5 approved reviews from subcollection
      const q = query(
        collection(db, "menuItems", item.id, "reviews"),
        where("isApproved", "==", true),
        orderBy("createdAt", "desc"),
        limit(5)
      );
      const snap = await getDocs(q);
      const loadedReviews = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setReviews(loadedReviews);
    } catch (e) {
      console.error("Error loading item reviews:", e);
    } finally {
      setReviewsLoading(false);
    }
  };

  if (!item || !isOpen) return null;

  const basePrice = item.discountedPrice !== null && item.discountedPrice !== undefined ? item.discountedPrice : item.price;
  const variantCost = selectedVariant ? selectedVariant.priceAdd : 0;
  const addOnsCost = selectedAddOns.reduce((sum, addOn) => sum + addOn.price, 0);
  const unitPrice = basePrice + variantCost + addOnsCost;
  const totalPrice = unitPrice * quantity;

  const formatPrice = (paise) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  const handleAddOnToggle = (addOn) => {
    const isAlreadySelected = selectedAddOns.some((a) => a.name === addOn.name);
    if (isAlreadySelected) {
      setSelectedAddOns(selectedAddOns.filter((a) => a.name !== addOn.name));
    } else {
      setSelectedAddOns([...selectedAddOns, addOn]);
    }
  };

  const handleAddToCart = () => {
    const cartItem = {
      menuItemId: item.id,
      name: item.name,
      variant: selectedVariant ? selectedVariant.name : null,
      addOns: selectedAddOns.map((a) => a.name),
      spiceLevel: selectedSpiceLevel || null,
      specialInstructions: specialInstructions.trim() || null,
      quantity,
      unitPrice,
      totalPrice,
      isVeg: item.isVeg,
      isEgg: item.isEgg,
      imageUrl: item.images && item.images.length > 0 ? item.images[0] : null,
    };

    dispatch(addToCart(cartItem));
    toast.success(`${item.name} added to cart!`, {
      style: {
        background: "#2C3E50",
        color: "#fff",
        borderRadius: "12px",
      },
      icon: "🍕",
    });
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.6 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col md:flex-row z-10"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2 bg-white/90 backdrop-blur hover:bg-gray-100 text-charcoal rounded-full shadow transition"
          >
            <X size={20} />
          </button>

          {/* Left Column: Image & Details */}
          <div className="md:w-1/2 bg-gray-50 flex flex-col relative h-[300px] md:h-auto overflow-hidden">
            {item.images && item.images.length > 0 ? (
              <img
                src={item.images[0]}
                alt={item.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-3xl font-poppins">
                {item.name}
              </div>
            )}
            
            {/* Tags overlay */}
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
              {item.tags &&
                item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-black/75 backdrop-blur text-white text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider"
                  >
                    {tag}
                  </span>
                ))}
            </div>


          </div>

          {/* Right Column: Customization Forms & Add to Cart */}
          <div className="md:w-1/2 p-6 overflow-y-auto flex flex-col justify-between max-h-[60vh] md:max-h-[90vh]">
            <div className="space-y-6">
              {/* Item Info */}
              <div>
                <h2 className="text-2xl font-black font-poppins text-charcoal tracking-wide leading-tight">
                  {item.name}
                </h2>
                
                {/* Rating & Reviews */}
                <div className="flex items-center space-x-1 mt-1.5">
                  <div className="flex text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        fill={star <= Math.round(item.rating || 0) ? "currentColor" : "none"}
                        className={star <= Math.round(item.rating || 0) ? "text-amber-400" : "text-gray-300"}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-charcoal">{item.rating || "0.0"}</span>
                  <span className="text-xs text-gray-400">({item.reviewCount || 0} reviews)</span>
                </div>

                <p className="text-sm text-gray-500 mt-3 leading-relaxed font-inter">
                  {item.description}
                </p>
              </div>

              {/* Size / Variant Selector */}
              {item.variants && item.variants.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-bold text-charcoal font-poppins text-sm border-b pb-1">
                    Select Size
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {item.variants.map((v) => (
                      <button
                        key={v.name}
                        onClick={() => setSelectedVariant(v)}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition ${
                          selectedVariant?.name === v.name
                            ? "border-primary bg-primary/5 text-primary font-bold"
                            : "border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        <span className="text-xs font-semibold">{v.name}</span>
                        <span className="text-[10px] text-gray-400 mt-0.5">
                          +{formatPrice(v.priceAdd)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Add-ons Selector */}
              {item.addOns && item.addOns.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-bold text-charcoal font-poppins text-sm border-b pb-1">
                    Customize Extras
                  </h3>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {item.addOns.map((addOn) => {
                      const isChecked = selectedAddOns.some((a) => a.name === addOn.name);
                      return (
                        <div
                          key={addOn.name}
                          onClick={() => handleAddOnToggle(addOn)}
                          className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-gray-100/80 rounded-xl cursor-pointer transition border border-transparent hover:border-gray-200"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-5 h-5 rounded flex items-center justify-center border transition ${
                                isChecked
                                  ? "bg-primary border-primary text-white"
                                  : "border-gray-300 bg-white"
                              }`}
                            >
                              {isChecked && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span className="text-xs font-semibold text-charcoal">{addOn.name}</span>
                          </div>
                          <span className="text-xs font-bold text-gray-500">
                            +{formatPrice(addOn.price)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Spice Levels Selector */}
              {item.spiceLevels && item.spiceLevels.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-bold text-charcoal font-poppins text-sm border-b pb-1">
                    Select Spice Level
                  </h3>
                  <div className="flex space-x-3">
                    {item.spiceLevels.map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setSelectedSpiceLevel(lvl)}
                        className={`px-4 py-2 rounded-xl border text-xs font-semibold capitalize transition ${
                          selectedSpiceLevel === lvl
                            ? "border-primary bg-primary/5 text-primary font-bold"
                            : "border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Special Instructions */}
              <div className="space-y-2">
                <h3 className="font-bold text-charcoal font-poppins text-sm border-b pb-1">
                  Special Instructions
                </h3>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  maxLength={200}
                  rows={2}
                  placeholder="Eg. Make it spicy, no garlic, double onions... (max 200 characters)"
                  className="w-full text-xs border border-gray-200 rounded-xl p-3 focus:outline-none focus:border-primary text-charcoal placeholder-gray-400 bg-gray-50/50"
                />
              </div>

              {/* Item Reviews */}
              <div className="space-y-2">
                <h3 className="font-bold text-charcoal font-poppins text-sm border-b pb-1">
                  Recent Reviews
                </h3>
                {reviewsLoading ? (
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-100 skeleton rounded w-3/4"></div>
                    <div className="h-4 bg-gray-100 skeleton rounded w-1/2"></div>
                  </div>
                ) : reviews.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">No reviews yet for this item.</p>
                ) : (
                  <div className="space-y-3 max-h-[150px] overflow-y-auto pr-1">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-charcoal">{rev.userName}</span>
                          <div className="flex text-amber-400">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={10}
                                fill={star <= rev.rating ? "currentColor" : "none"}
                                className="text-amber-400"
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">{rev.text}</p>
                        {rev.adminReply && (
                          <div className="mt-2 pl-2 border-l-2 border-primary bg-primary/5 p-1.5 rounded-r-lg">
                            <p className="text-[10px] font-bold text-primary">Cafe Reply:</p>
                            <p className="text-[10px] text-gray-600 italic mt-0.5">{rev.adminReply}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Panel: Pricing, Qty, Add button */}
            <div className="pt-6 border-t border-gray-100 mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex flex-col">
                <span className="text-xs text-gray-400 font-medium">Total Price</span>
                <span className="text-2xl font-black font-poppins text-primary leading-none mt-1">
                  {formatPrice(totalPrice)}
                </span>
              </div>

              <div className="flex items-center space-x-4">
                {/* Quantity Controls */}
                <div className="flex items-center border border-gray-200 rounded-xl p-1.5 bg-gray-50">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-1 rounded-lg hover:bg-gray-200 text-charcoal transition"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="font-bold text-sm text-charcoal w-8 text-center">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-1 rounded-lg hover:bg-gray-200 text-charcoal transition"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                {/* Add to Cart button */}
                <button
                  onClick={handleAddToCart}
                  className="flex-1 sm:flex-initial bg-primary text-white py-3 px-8 rounded-xl font-bold hover:bg-primary-dark transition shadow-lg shadow-primary/25 text-sm"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
