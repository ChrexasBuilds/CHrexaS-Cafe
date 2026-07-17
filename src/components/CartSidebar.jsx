import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, Trash2, MessageSquare } from "lucide-react";
import { updateQuantity, removeFromCart, updateSpecialInstructions } from "../store/cartSlice";

export const CartSidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { items } = useSelector((state) => state.cart);
  const [editingInstructionsId, setEditingInstructionsId] = useState(null);
  const [tempInstructions, setTempInstructions] = useState("");

  const formatPrice = (paise) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  const itemTotal = items.reduce((acc, item) => acc + item.totalPrice, 0);

  const handleQtyChange = (uniqueId, currentQty, delta) => {
    const newQty = currentQty + delta;
    if (newQty < 1) {
      dispatch(removeFromCart(uniqueId));
    } else {
      dispatch(updateQuantity({ uniqueId, quantity: newQty }));
    }
  };

  const startEditingInstructions = (item) => {
    setEditingInstructionsId(item.uniqueId);
    setTempInstructions(item.specialInstructions || "");
  };

  const saveInstructions = (uniqueId) => {
    dispatch(updateSpecialInstructions({ uniqueId, specialInstructions: tempInstructions }));
    setEditingInstructionsId(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-50 cursor-pointer"
          />

          {/* Slide-out drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed right-0 top-0 h-full w-full sm:w-[450px] bg-white shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold font-poppins text-charcoal">Your Cart</span>
                <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-full">
                  {items.reduce((sum, item) => sum + item.quantity, 0)} Items
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-gray-200 text-charcoal transition"
                aria-label="Close cart sidebar"
              >
                <X size={20} />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <div className="text-6xl mb-4 animate-bounce">🍕</div>
                  <h3 className="text-lg font-bold text-charcoal mb-2 font-poppins">Your cart is empty!</h3>
                  <p className="text-sm text-gray-500 mb-6 max-w-[250px]">
                    Looks like you haven't added anything to your cart yet. Let's fix that!
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      navigate("/menu");
                    }}
                    className="w-full bg-primary text-white py-3 px-6 rounded-xl font-medium hover:bg-primary-dark transition shadow-lg shadow-primary/20"
                  >
                    View Our Menu
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.uniqueId}
                    className="flex flex-col p-4 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition"
                  >
                    <div className="flex space-x-3">
                      {/* Image Thumbnail */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex-shrink-0">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-lg">
                            {item.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      {/* Item Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-charcoal text-sm font-poppins truncate">{item.name}</h4>
                          <span className="font-bold text-primary text-sm flex-shrink-0 pl-2">
                            {formatPrice(item.totalPrice)}
                          </span>
                        </div>



                        {/* Variant / Customizations */}
                        {item.variant && (
                          <p className="text-[11px] text-gray-500 mt-1">
                            <span className="font-semibold">Size:</span> {item.variant}
                          </p>
                        )}
                        {item.addOns && item.addOns.length > 0 && (
                          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                            <span className="font-semibold">Extras:</span> {item.addOns.join(", ")}
                          </p>
                        )}
                        {item.spiceLevel && (
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            <span className="font-semibold">Spice:</span> {item.spiceLevel}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Special Instructions Edit */}
                    <div className="mt-3 pt-3 border-t border-dashed border-gray-100 flex flex-col bg-gray-50/50 rounded-xl p-2">
                      {editingInstructionsId === item.uniqueId ? (
                        <div className="flex space-x-2 items-center">
                          <input
                            type="text"
                            maxLength={200}
                            value={tempInstructions}
                            onChange={(e) => setTempInstructions(e.target.value)}
                            placeholder="Eg. No onions, make it extra spicy (max 200 chars)"
                            className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-1 flex-1 focus:outline-none focus:border-primary text-charcoal"
                          />
                          <button
                            onClick={() => saveInstructions(item.uniqueId)}
                            className="bg-green-600 text-white text-xs px-2.5 py-1 rounded-lg hover:bg-green-700 transition"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <div className="flex items-center space-x-1 truncate max-w-[80%]">
                            <MessageSquare size={12} className="text-gray-400" />
                            <span className="truncate italic">
                              {item.specialInstructions || "Add special instructions..."}
                            </span>
                          </div>
                          <button
                            onClick={() => startEditingInstructions(item)}
                            className="text-primary hover:underline text-[10px] font-semibold"
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions: Qty Selector and Trash */}
                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-gray-100">
                      {/* Quantity Selector */}
                      <div className="flex items-center space-x-2 border border-gray-200 rounded-lg p-0.5">
                        <button
                          onClick={() => handleQtyChange(item.uniqueId, item.quantity, -1)}
                          className="p-1 rounded-md hover:bg-gray-100 text-charcoal transition"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-xs font-bold w-6 text-center text-charcoal">{item.quantity}</span>
                        <button
                          onClick={() => handleQtyChange(item.uniqueId, item.quantity, 1)}
                          className="p-1 rounded-md hover:bg-gray-100 text-charcoal transition"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      {/* Delete button */}
                      <button
                        onClick={() => dispatch(removeFromCart(item.uniqueId))}
                        className="text-gray-400 hover:text-primary transition p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Sticky Footer */}
            {items.length > 0 && (
              <div className="p-5 border-t border-gray-100 bg-white space-y-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-500">Subtotal</span>
                  <span className="text-xl font-bold text-charcoal font-poppins">{formatPrice(itemTotal)}</span>
                </div>
                <p className="text-[10px] text-gray-400 text-center">
                  GST and Delivery charges will be calculated at checkout
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      onClose();
                      navigate("/cart");
                    }}
                    className="border border-primary text-primary py-3 rounded-xl font-semibold hover:bg-primary/5 transition text-center"
                  >
                    View Cart Page
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      navigate("/checkout");
                    }}
                    className="bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary-dark transition text-center shadow-lg shadow-primary/20"
                  >
                    Checkout
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
