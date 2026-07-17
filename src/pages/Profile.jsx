import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { signOut, updateProfile } from "firebase/auth";
import {
  collection,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  getDocs,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "../firebase";
import { clearUser, setUser } from "../store/authSlice";
import { addToCart } from "../store/cartSlice";
import { User, MapPin, ShoppingBag, LogOut, Camera, Trash2, Edit, ChevronDown, ChevronUp, Star, Phone } from "lucide-react";
import toast from "react-hot-toast";
import { isAddressInUmbraj } from "../utils/address";

export default function Profile() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  // Redux state
  const { user } = useSelector((state) => state.auth);
  const menuItems = useSelector((state) => state.menu.menuItems);

  // Profile fields state
  const [profileName, setProfileName] = useState("");
  const [profilePicLoading, setProfilePicLoading] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Address list & form state
  const [addresses, setAddresses] = useState([]);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  
  // Address form fields
  const [label, setLabel] = useState("Home");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [flat, setFlat] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");

  // Orders list state
  const [myOrders, setMyOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  // Tab state: 'orders' | 'addresses' | 'details'
  const [activeTab, setActiveTab] = useState("orders");

  useEffect(() => {
    if (!user) return;
    setProfileName(user.displayName || user.name || "");
    
    // Subscribe to saved addresses
    const addrColRef = collection(db, "users", user.uid, "addresses");
    const unsubAddresses = onSnapshot(addrColRef, (snap) => {
      setAddresses(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    // Subscribe to user's orders (real-time, latest 10 orders)
    const ordersQuery = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(10)
    );
    const unsubOrders = onSnapshot(ordersQuery, (snap) => {
      setMyOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubAddresses();
      unsubOrders();
    };
  }, [user]);

  if (!user) return null;

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to log out?")) {
      try {
        await signOut(auth);
        dispatch(clearUser());
        toast.success("Logged out successfully");
        navigate("/");
      } catch (err) {
        console.error("Logout failed:", err);
      }
    }
  };

  // -------------------------------------------------------------
  // PROFILE DETAIL UPDATES & IMAGE UPLOADS
  // -------------------------------------------------------------
  const handleUpdateProfileDetails = async (e) => {
    e.preventDefault();
    if (!profileName.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    try {
      // 1. Update Auth profile
      await updateProfile(auth.currentUser, { displayName: profileName });

      // 2. Update Firestore user document
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        name: profileName,
        updatedAt: new Date(),
      });

      // 3. Update Redux store
      dispatch(setUser({ ...user, name: profileName, displayName: profileName }));
      setIsEditingProfile(false);
      toast.success("Profile updated successfully!");
    } catch (e) {
      console.error("Error updating profile name:", e);
      toast.error("Failed to update profile name");
    }
  };

  const handleProfilePicUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (limit 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Profile picture size must be under 2MB");
      return;
    }

    setProfilePicLoading(true);
    try {
      // 1. Upload to Firebase Storage
      const picRef = ref(storage, `users/${user.uid}/profilePic.jpg`);
      await uploadBytes(picRef, file);
      const downloadUrl = await getDownloadURL(picRef);

      // 2. Update Auth photoURL
      await updateProfile(auth.currentUser, { photoURL: downloadUrl });

      // 3. Update Firestore profilePicUrl
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        profilePicUrl: downloadUrl,
        updatedAt: new Date(),
      });

      // 4. Update Redux store
      dispatch(setUser({ ...user, profilePicUrl: downloadUrl, photoURL: downloadUrl }));
      toast.success("Profile picture updated!");
    } catch (err) {
      console.error("Profile picture upload failure:", err);
      toast.error("Failed to upload profile picture");
    } finally {
      setProfilePicLoading(false);
    }
  };

  // -------------------------------------------------------------
  // ADDRESS CRUD ACTIONS
  // -------------------------------------------------------------
  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    if (!name || !phone || !flat || !street || !city || !pincode) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Validation: Only deliver in Umbraj
    const addressStr = `${flat} ${street} ${landmark} ${city} ${pincode}`;
    if (!isAddressInUmbraj(addressStr)) {
      toast.error("We only deliver to Umbraj (pincode 415109). Please enter an address in Umbraj.");
      return;
    }

    const payload = {
      label,
      name,
      phone,
      flat,
      street,
      landmark,
      city,
      pincode,
      isDefault: addresses.length === 0,
    };

    try {
      if (editingAddressId) {
        // Edit existing address
        const docRef = doc(db, "users", user.uid, "addresses", editingAddressId);
        await updateDoc(docRef, payload);
        toast.success("Address updated");
      } else {
        // Create new address
        const colRef = collection(db, "users", user.uid, "addresses");
        await addDoc(colRef, payload);
        toast.success("Address added");
      }

      setAddressFormOpen(false);
      clearAddressForm();
    } catch (err) {
      console.error("Address save failure:", err);
      toast.error("Failed to save address");
    }
  };

  const handleEditAddressClick = (addr) => {
    setEditingAddressId(addr.id);
    setLabel(addr.label);
    setName(addr.name);
    setPhone(addr.phone);
    setFlat(addr.flat);
    setStreet(addr.street);
    setLandmark(addr.landmark || "");
    setCity(addr.city);
    setPincode(addr.pincode);
    setAddressFormOpen(true);
  };

  const handleDeleteAddress = async (addrId) => {
    if (window.confirm("Are you sure you want to delete this address?")) {
      try {
        const docRef = doc(db, "users", user.uid, "addresses", addrId);
        await deleteDoc(docRef);
        toast.success("Address deleted");
      } catch (err) {
        console.error("Delete address failure:", err);
      }
    }
  };

  const clearAddressForm = () => {
    setEditingAddressId(null);
    setLabel("Home");
    setName("");
    setPhone("");
    setFlat("");
    setStreet("");
    setLandmark("");
    setCity("");
    setPincode("");
  };

  // -------------------------------------------------------------
  // REORDER SYSTEM
  // -------------------------------------------------------------
  const handleReorder = (order) => {
    let itemsAdded = 0;
    
    order.items.forEach((orderedItem) => {
      // Find matching item in menuItems cache
      const serverItem = menuItems.find((mi) => mi.id === orderedItem.menuItemId);
      if (serverItem && serverItem.isAvailable) {
        // Re-construct cart item calculations
        const price = serverItem.discountedPrice !== null && serverItem.discountedPrice !== undefined ? serverItem.discountedPrice : serverItem.price;
        
        let variantCost = 0;
        if (orderedItem.variant && serverItem.variants) {
          const v = serverItem.variants.find((v) => v.name === orderedItem.variant);
          if (v) variantCost = v.priceAdd;
        }

        let addOnsCost = 0;
        if (orderedItem.addOns && orderedItem.addOns.length > 0 && serverItem.addOns) {
          orderedItem.addOns.forEach((addOnName) => {
            const a = serverItem.addOns.find((a) => a.name === addOnName);
            if (a) addOnsCost += a.price;
          });
        }

        const unitPrice = price + variantCost + addOnsCost;

        const cartItem = {
          menuItemId: serverItem.id,
          name: serverItem.name,
          variant: orderedItem.variant || null,
          addOns: orderedItem.addOns || [],
          spiceLevel: orderedItem.spiceLevel || null,
          specialInstructions: orderedItem.specialInstructions || null,
          quantity: orderedItem.quantity,
          unitPrice,
          totalPrice: unitPrice * orderedItem.quantity,
          isVeg: serverItem.isVeg,
          isEgg: serverItem.isEgg,
          imageUrl: serverItem.images && serverItem.images.length > 0 ? serverItem.images[0] : null,
        };

        dispatch(addToCart(cartItem));
        itemsAdded++;
      }
    });

    if (itemsAdded > 0) {
      toast.success(`Successfully added ${itemsAdded} item(s) back into your cart!`, {
        icon: "🛒",
      });
      navigate("/cart");
    } else {
      toast.error("Could not reorder. Some items might be sold out or unavailable.");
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

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter">
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* Left Column: Profile Card */}
        <aside className="w-full lg:w-[320px] bg-white border border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col items-center text-center shrink-0 h-fit space-y-5">
          {/* Profile Picture */}
          <div className="relative">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-primary/20 bg-gray-50 flex items-center justify-center">
              {user.profilePicUrl ? (
                <img src={user.profilePicUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <div className="text-4xl text-primary font-bold">{profileName.charAt(0).toUpperCase()}</div>
              )}
            </div>
            {profilePicLoading && (
              <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
            <label className="absolute bottom-1 right-1 p-2 bg-primary hover:bg-primary-dark text-white rounded-full cursor-pointer shadow-lg hover:scale-105 duration-200">
              <Camera size={14} />
              <input type="file" accept="image/*" className="hidden" onChange={handleProfilePicUpload} />
            </label>
          </div>

          {/* Profile Names */}
          <div className="w-full">
            {isEditingProfile ? (
              <form onSubmit={handleUpdateProfileDetails} className="space-y-3">
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full bg-gray-55 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary text-center font-bold text-charcoal"
                />
                <div className="flex justify-center space-x-2">
                  <button type="submit" className="bg-primary text-white text-xs font-semibold py-1.5 px-4 rounded-lg">
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileName(user.name);
                    }}
                    className="border border-gray-200 text-gray-500 text-xs font-semibold py-1.5 px-4 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col items-center space-y-1">
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-black font-poppins text-charcoal leading-none">{user.name}</h2>
                  <button onClick={() => setIsEditingProfile(true)} className="text-gray-400 hover:text-primary transition">
                    <Edit size={14} />
                  </button>
                </div>
                <p className="text-xs text-gray-400">{user.email}</p>
                <p className="text-[10px] font-black uppercase text-primary/75 tracking-wider bg-primary/5 px-3 py-1 rounded-full mt-2 font-poppins">
                  Member Role: {user.role}
                </p>
              </div>
            )}
          </div>

          <div className="w-full border-t border-gray-100 pt-4 flex flex-col space-y-1 text-xs">
            <button
              onClick={() => setActiveTab("orders")}
              className={`w-full py-3 px-4 rounded-xl font-bold transition flex items-center space-x-2 ${
                activeTab === "orders" ? "bg-primary/5 text-primary" : "text-charcoal hover:bg-gray-50"
              }`}
            >
              <ShoppingBag size={16} />
              <span>My Orders</span>
            </button>
            <button
              onClick={() => setActiveTab("addresses")}
              className={`w-full py-3 px-4 rounded-xl font-bold transition flex items-center space-x-2 ${
                activeTab === "addresses" ? "bg-primary/5 text-primary" : "text-charcoal hover:bg-gray-50"
              }`}
            >
              <MapPin size={16} />
              <span>Saved Addresses</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full py-3 px-4 rounded-xl font-bold text-gray-400 hover:text-primary hover:bg-red-50 transition flex items-center space-x-2"
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        </aside>

        {/* Right Column: Tab Contents */}
        <main className="flex-grow space-y-6">
          
          {/* My Orders Tab */}
          {activeTab === "orders" && (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold font-poppins text-charcoal text-base border-b pb-3 mb-2">My Orders</h3>

              {myOrders.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-sm text-gray-400 italic">You haven't placed any orders yet.</p>
                  <button
                    onClick={() => navigate("/menu")}
                    className="mt-4 bg-primary text-white py-2.5 px-6 rounded-xl font-semibold hover:bg-primary-dark transition text-xs shadow"
                  >
                    Browse Our Menu
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {myOrders.map((order) => {
                    const isExpanded = expandedOrderId === order.id;
                    return (
                      <div key={order.id} className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm bg-white hover:border-gray-200 transition">
                        {/* Order Header Summary Row */}
                        <div
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                          className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center cursor-pointer hover:bg-gray-50/50 gap-4"
                        >
                          <div className="space-y-1">
                            <h4 className="font-bold text-charcoal text-sm sm:text-base font-poppins">#{order.orderId}</h4>
                            <p className="text-[10px] text-gray-400 font-medium">
                              Placed: {order.createdAt ? new Date(order.createdAt.toMillis()).toLocaleString() : "Pending"}
                            </p>
                          </div>

                          <div className="flex items-center space-x-4 w-full sm:w-auto justify-between sm:justify-end">
                            <div className="text-left sm:text-right">
                              <p className="font-bold text-primary text-xs sm:text-sm font-poppins">{formatPrice(order.grandTotal)}</p>
                              <span
                                className={`inline-block text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider mt-1 ${
                                  order.status === "pending"
                                    ? "bg-amber-100 text-amber-800"
                                    : order.status === "accepted"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>
                            {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                          </div>
                        </div>

                        {/* Collapsible Details Panel */}
                        {isExpanded && (
                          <div className="p-4 bg-gray-50 border-t border-gray-100 space-y-4 text-xs text-charcoal">
                            {/* Items list */}
                            <div className="space-y-2">
                              <h5 className="font-bold text-gray-400 uppercase text-[10px] tracking-wider border-b pb-1">Items Summary</h5>
                              <div className="space-y-1.5">
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="flex justify-between items-center text-gray-700">
                                    <span>
                                      {item.quantity}x {item.name} {item.variant && `(${item.variant})`}
                                    </span>
                                    <span className="font-semibold">{formatPrice(item.totalPrice)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Delivery/takeaway details */}
                            {order.orderType === "delivery" && order.deliveryAddress && (
                              <div>
                                <h5 className="font-bold text-gray-400 uppercase text-[10px] tracking-wider">Delivery Details</h5>
                                <p className="text-gray-600 mt-1 leading-relaxed">
                                  {order.deliveryAddress.name} &bull; {order.deliveryAddress.phone} <br />
                                  {order.deliveryAddress.flat}, {order.deliveryAddress.street}, {order.deliveryAddress.landmark}, {order.deliveryAddress.city} - {order.deliveryAddress.pincode}
                                </p>
                              </div>
                            )}

                            {/* Reorder and details links */}
                            <div className="flex gap-2 pt-2">
                              <button
                                onClick={() => handleReorder(order)}
                                className="bg-primary text-white font-bold py-2 px-4 rounded-xl text-xs hover:bg-primary-dark transition shadow"
                              >
                                Reorder Items
                              </button>
                              <button
                                onClick={() => navigate(`/track-order/${order.id}`)}
                                className="border border-gray-200 text-gray-500 font-semibold py-2 px-4 rounded-xl text-xs bg-white hover:text-charcoal transition"
                              >
                                Track Details
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Saved Addresses Tab */}
          {activeTab === "addresses" && (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b pb-3 mb-2">
                <h3 className="font-bold font-poppins text-charcoal text-base">Saved Addresses</h3>
                <button
                  onClick={() => {
                    clearAddressForm();
                    setAddressFormOpen(true);
                  }}
                  className="bg-primary text-white text-xs font-bold py-2 px-4 rounded-xl hover:bg-primary-dark transition flex items-center space-x-1"
                >
                  <Plus size={14} />
                  <span>Add New</span>
                </button>
              </div>

              {/* Address Form */}
              {addressFormOpen && (
                <form onSubmit={handleAddressSubmit} className="bg-gray-50 p-4 border border-gray-200 rounded-2xl space-y-4">
                  <h4 className="font-bold font-poppins text-charcoal text-xs">
                    {editingAddressId ? "Edit Saved Address" : "Create Saved Address"}
                  </h4>
                  <div className="flex space-x-2">
                    {["Home", "Work", "Other"].map((lbl) => (
                      <button
                        type="button"
                        key={lbl}
                        onClick={() => setLabel(lbl)}
                        className={`px-3 py-1 border rounded-lg text-xs font-semibold transition ${
                          label === lbl
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-gray-200 text-gray-500"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Receiver's Name *"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number *"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Flat / House / Building *"
                      required
                      value={flat}
                      onChange={(e) => setFlat(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Street / Area Name *"
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <input
                      type="text"
                      placeholder="Landmark"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="City *"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                      />
                      <input
                        type="text"
                        placeholder="Pincode *"
                        required
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="flex space-x-2 pt-1">
                    <button type="submit" className="bg-primary text-white text-xs font-bold py-2 px-5 rounded-lg">
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddressFormOpen(false);
                        clearAddressForm();
                      }}
                      className="border border-gray-200 text-gray-500 text-xs font-semibold py-2 px-5 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Saved Addresses List */}
              {addresses.length === 0 ? (
                <p className="text-xs text-gray-500 italic py-4">No saved addresses. Click "Add New" to save an address.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="p-4 border border-gray-100 rounded-2xl bg-white flex flex-col justify-between hover:shadow-sm transition relative">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] bg-charcoal/5 font-black text-charcoal px-2.5 py-0.5 rounded uppercase tracking-wider">
                            {addr.label}
                          </span>
                          {!isAddressInUmbraj(addr) && (
                            <span className="text-[9px] bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                              Out of Area
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-charcoal text-xs mt-2.5">{addr.name}</h4>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                          {addr.flat}, {addr.street}, {addr.landmark && `${addr.landmark}, `}{addr.city} - {addr.pincode}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-2 font-medium">Phone: {addr.phone}</p>
                      </div>

                      <div className="flex items-center space-x-2 mt-4 pt-3 border-t border-gray-100">
                        <button
                          onClick={() => handleEditAddressClick(addr)}
                          className="flex items-center space-x-1 text-[10px] font-bold text-gray-450 hover:text-primary transition"
                        >
                          <Edit size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="flex items-center space-x-1 text-[10px] font-bold text-gray-450 hover:text-primary transition"
                        >
                          <Trash2 size={12} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
