import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { setCategories, setMenuItems } from "../store/menuSlice";
import { addToCart, updateQuantity, removeFromCart } from "../store/cartSlice";
import { QuickViewModal } from "../components/QuickViewModal";
import { CardSkeleton } from "../components/Skeleton";
import { Search, SlidersHorizontal, Star, HelpCircle, ChevronRight, Settings } from "lucide-react";
import toast from "react-hot-toast";

// Helper for fetching Firestore documents with a timeout (prevents hanging offline requests)
const getDocsWithTimeout = async (q, timeoutMs = 2500) => {
  return Promise.race([
    getDocs(q),
    new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore request timeout")), timeoutMs))
  ]);
};

export default function Menu() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Redux cached state
  const { categories, menuItems, categoriesFetchedAt, menuItemsFetchedAt } = useSelector(
    (state) => state.menu
  );
  const cartItems = useSelector((state) => state.cart.items);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [priceRange, setPriceRange] = useState(1000); // Max ₹1000
  const [sortBy, setSortBy] = useState("popularity"); // 'popularity' | 'priceAsc' | 'priceDesc' | 'rating' | 'new'
  const [menuLoading, setMenuLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState("");

  // Quick view Modal State
  const [selectedQuickViewItem, setSelectedQuickViewItem] = useState(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load menu items & categories cache if missing or expired (> 5 min)
  useEffect(() => {
    const fetchMenuAndCategories = async () => {
      const CACHE_DURATION = 5 * 60 * 1000;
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
          console.error("Error loading menu data:", e);
          toast.error("Failed to load menu items");
        } finally {
          setMenuLoading(false);
        }
      }
    };
    fetchMenuAndCategories();
  }, [dispatch]);

  // Get active category from URL query parameters (e.g. ?category=Starters)
  const categoryParam = searchParams.get("category") || "";

  // Set active category tab initially if specified in search params
  useEffect(() => {
    if (categoryParam) {
      setActiveCategory(categoryParam);
      const element = document.getElementById(`cat-section-${categoryParam}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0].name);
    }
  }, [categoryParam, categories]);

  // Intersection Observer for sticky sidebar highlighting
  const sectionRefs = useRef({});
  useEffect(() => {
    if (menuLoading || menuItems.length === 0) return;

    const handleIntersection = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const categoryName = entry.target.dataset.category;
          setActiveCategory(categoryName);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, {
      rootMargin: "-20% 0px -60% 0px", // Trigger when section is in middle viewport
    });

    Object.values(sectionRefs.current).forEach((section) => {
      if (section) observer.observe(section);
    });

    return () => {
      observer.disconnect();
    };
  }, [menuItems, menuLoading]);

  // Filter & Sort Logic done client-side
  const getFilteredItems = () => {
    return menuItems.filter((item) => {
      // 1. Search Query filter (matches item name or description)
      const nameMatch = item.name.toLowerCase().includes(debouncedSearch.toLowerCase());
      const descMatch = item.description.toLowerCase().includes(debouncedSearch.toLowerCase());
      if (debouncedSearch && !nameMatch && !descMatch) return false;

      // (Veg-only Cafe: no non-veg filters required)

      // 3. Price slider filter
      const itemPrice = item.discountedPrice !== null && item.discountedPrice !== undefined ? item.discountedPrice : item.price;
      if (itemPrice / 100 > priceRange) return false;

      return true;
    }).sort((a, b) => {
      // 4. Sort logic
      const priceA = a.discountedPrice !== null && a.discountedPrice !== undefined ? a.discountedPrice : a.price;
      const priceB = b.discountedPrice !== null && b.discountedPrice !== undefined ? b.discountedPrice : b.price;

      if (sortBy === "priceAsc") return priceA - priceB;
      if (sortBy === "priceDesc") return priceB - priceA;
      if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sortBy === "new") return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      // Popularity default (Featured first, then by review counts)
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || (b.reviewCount || 0) - (a.reviewCount || 0);
    });
  };

  const filteredItems = getFilteredItems();

  // Group items by category to render sections
  const itemsByCategory = categories.reduce((acc, cat) => {
    const catItems = filteredItems.filter((item) => item.categoryId === cat.id);
    if (catItems.length > 0) {
      acc[cat.name] = catItems;
    }
    return acc;
  }, {});

  const handleCategoryNavClick = (catName) => {
    setActiveCategory(catName);
    setSearchParams({ category: catName });
    const element = document.getElementById(`cat-section-${catName}`);
    if (element) {
      const offset = 90; // offset for sticky navbar
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  // Cart helper functions
  const getItemQuantityInCart = (itemId) => {
    // Return total quantity of this item in the cart (summing different variants)
    return cartItems
      .filter((cartItem) => cartItem.menuItemId === itemId)
      .reduce((sum, item) => sum + item.quantity, 0);
  };

  const getDefaultCartItemFromCart = (itemId) => {
    // Check if the item exists in the cart with default options (no variants, no add-ons)
    return cartItems.find(
      (cartItem) =>
        cartItem.menuItemId === itemId &&
        cartItem.variant === null &&
        (!cartItem.addOns || cartItem.addOns.length === 0)
    );
  };

  const handleAddDirectly = (item) => {
    // If the item has variants or add-ons, we MUST open the customisation modal
    const hasVariants = item.variants && item.variants.length > 0;
    const hasAddOns = item.addOns && item.addOns.length > 0;

    if (hasVariants || hasAddOns) {
      setSelectedQuickViewItem(item);
    } else {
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
    }
  };

  const handleQtyChange = (itemId, delta) => {
    const cartItem = getDefaultCartItemFromCart(itemId);
    if (!cartItem) return;

    const newQty = cartItem.quantity + delta;
    if (newQty < 1) {
      dispatch(removeFromCart(cartItem.uniqueId));
      toast.success(`${cartItem.name} removed from cart`);
    } else {
      dispatch(updateQuantity({ uniqueId: cartItem.uniqueId, quantity: newQty }));
    }
  };

  // Price formatting helper
  const formatPrice = (paise) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 font-inter">
      {/* Search & Mobile Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search our delicious dishes (pizza, pasta, burger)..."
            className="w-full bg-white border border-gray-200 rounded-2xl pl-12 pr-4 py-3.5 text-sm focus:outline-none focus:border-primary shadow-sm text-charcoal font-medium"
          />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Sidebar Filters (Desktop) */}
        <aside className="w-full lg:w-[280px] bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-6 lg:sticky lg:top-[96px] shrink-0">
          <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
            <SlidersHorizontal size={18} className="text-primary" />
            <h3 className="font-bold font-poppins text-charcoal text-base">Filters & Sorting</h3>
          </div>          {/* Vegetarian Cafe Badge */}
          <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-2xl flex items-start space-x-2.5 text-xs font-semibold leading-relaxed">
            <span className="text-lg shrink-0">🟢</span>
            <div>
              <p className="font-bold text-green-950 font-poppins text-xs">100% Vegetarian Cafe</p>
              <p className="text-[10px] text-green-700 font-normal mt-0.5">
                All food prepared here is strictly vegetarian. No egg or meat products are used.
              </p>
            </div>
          </div>

          {/* 2. Price Range Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-wider">
              <span>Max Price</span>
              <span className="text-primary font-black">₹{priceRange}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1000"
              step="50"
              value={priceRange}
              onChange={(e) => setPriceRange(Number(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <div className="flex justify-between text-[10px] text-gray-400 font-semibold">
              <span>₹0</span>
              <span>₹500</span>
              <span>₹1000</span>
            </div>
          </div>

          {/* 3. Sorting Options */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Sort By</h4>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-primary text-charcoal"
            >
              <option value="popularity">Popularity</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
              <option value="rating">Average Rating</option>
              <option value="new">Newly Added</option>
            </select>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 w-full flex flex-col md:flex-row gap-8 items-start">
          {/* Sticky Category Left Sidebar (Desktop) */}
          <nav className="hidden md:block w-[200px] sticky top-[96px] shrink-0 border-l border-gray-200 pl-4 py-2 space-y-2">
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-3 pl-2">Categories</h4>
            {categories.map((cat) => {
              const hasItems = itemsByCategory[cat.name]?.length > 0;
              if (!hasItems && categories.length > 0) return null;
              
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryNavClick(cat.name)}
                  className={`w-full text-left py-2 px-3 rounded-xl text-sm font-semibold transition flex items-center justify-between group ${
                    activeCategory === cat.name
                      ? "bg-primary/5 text-primary border-l-4 border-primary pl-2.5"
                      : "text-gray-500 hover:text-charcoal hover:bg-gray-50"
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition text-primary" />
                </button>
              );
            })}
          </nav>

          {/* Grid of Menu Items */}
          <div className="flex-1 w-full space-y-12">
            {menuLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : Object.keys(itemsByCategory).length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-150 shadow-sm max-w-lg mx-auto">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-lg font-bold text-charcoal font-poppins mb-1">No items found</h3>
                <p className="text-sm text-gray-500 mb-6">
                  We couldn't find any dishes matching your current filter configuration. Try adjusting your preferences.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setPriceRange(1000);
                  }}
                  className="bg-primary text-white py-2.5 px-6 rounded-xl font-semibold hover:bg-primary-dark transition text-sm shadow"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              categories.map((cat) => {
                const sectionItems = itemsByCategory[cat.name];
                if (!sectionItems || sectionItems.length === 0) return null;

                return (
                  <section
                    key={cat.id}
                    id={`cat-section-${cat.name}`}
                    data-category={cat.name}
                    ref={(el) => (sectionRefs.current[cat.name] = el)}
                    className="space-y-6 scroll-mt-24"
                  >
                    <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
                      <h2 className="text-xl md:text-2xl font-black font-poppins text-charcoal tracking-wide">
                        {cat.name}
                      </h2>
                      <span className="text-xs text-gray-400 font-bold bg-gray-100 px-3 py-1 rounded-full">
                        {sectionItems.length} Dishes
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {sectionItems.map((item) => {
                        const totalQtyInCart = getItemQuantityInCart(item.id);
                        const defaultCartItem = getDefaultCartItemFromCart(item.id);
                        const isCustomizable = (item.variants && item.variants.length > 0) || (item.addOns && item.addOns.length > 0);

                        return (
                          <div
                            key={item.id}
                            className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between hover:shadow-lg hover:border-gray-200/50 transition-all duration-300 group cursor-pointer"
                            onClick={() => setSelectedQuickViewItem(item)}
                          >
                            <div className="flex p-4 gap-4">
                              {/* Product Image */}
                              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-gray-50 flex-shrink-0 relative border border-gray-100">
                                {item.images && item.images.length > 0 ? (
                                  <img
                                    src={item.images[0]}
                                    alt={item.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-xl">
                                    {item.name.charAt(0)}
                                  </div>
                                )}
                                
                                {/* Veg-only Cafe: indicators removed */}
                              </div>

                              {/* Product Info */}
                              <div className="flex-grow min-w-0 flex flex-col justify-between">
                                <div>
                                  <div className="flex justify-between items-start">
                                    <h3 className="font-bold font-poppins text-charcoal text-sm sm:text-base group-hover:text-primary transition truncate">
                                      {item.name}
                                    </h3>
                                  </div>

                                  {/* Reviews summary */}
                                  <div className="flex items-center space-x-1 mt-0.5">
                                    <Star size={12} className="text-amber-400 fill-amber-400" />
                                    <span className="text-[10px] font-bold text-charcoal">{item.rating || "0.0"}</span>
                                    <span className="text-[10px] text-gray-400">({item.reviewCount || 0} reviews)</span>
                                  </div>

                                  <p className="text-[11px] sm:text-xs text-gray-500 mt-2 leading-relaxed line-clamp-2">
                                    {item.description}
                                  </p>
                                </div>

                                <div className="flex justify-between items-end mt-4">
                                  {/* Pricing */}
                                  <div className="flex flex-col">
                                    <span className="font-black text-primary text-base leading-none">
                                      {formatPrice(
                                        item.discountedPrice !== null && item.discountedPrice !== undefined
                                          ? item.discountedPrice
                                          : item.price
                                      )}
                                    </span>
                                    {item.discountedPrice && (
                                      <span className="text-[10px] text-gray-400 line-through mt-1">
                                        {formatPrice(item.price)}
                                      </span>
                                    )}
                                  </div>

                                  {/* Add to Cart Actions */}
                                  <div onClick={(e) => e.stopPropagation()}>
                                    {isCustomizable ? (
                                      <div className="flex flex-col items-end space-y-1">
                                        <button
                                          onClick={() => setSelectedQuickViewItem(item)}
                                          className="bg-primary text-white text-xs font-bold py-2 px-4 rounded-xl hover:bg-primary-dark transition shadow"
                                        >
                                          Customise
                                        </button>
                                        {totalQtyInCart > 0 && (
                                          <span className="text-[9px] text-primary font-bold">
                                            {totalQtyInCart} in cart
                                          </span>
                                        )}
                                      </div>
                                    ) : totalQtyInCart > 0 && defaultCartItem ? (
                                      /* Inline quantity selector (no customization) */
                                      <div className="flex items-center border border-gray-200 rounded-xl p-1 bg-gray-50">
                                        <button
                                          onClick={() => handleQtyChange(item.id, -1)}
                                          className="p-1 rounded-lg hover:bg-gray-200 text-charcoal transition"
                                        >
                                          <span className="text-xs font-bold px-1">-</span>
                                        </button>
                                        <span className="text-xs font-bold w-6 text-center text-charcoal">
                                          {defaultCartItem.quantity}
                                        </span>
                                        <button
                                          onClick={() => handleQtyChange(item.id, 1)}
                                          className="p-1 rounded-lg hover:bg-gray-200 text-charcoal transition"
                                        >
                                          <span className="text-xs font-bold px-1">+</span>
                                        </button>
                                      </div>
                                    ) : (
                                      /* Standard Add Button */
                                      <button
                                        onClick={() => handleAddDirectly(item)}
                                        className="bg-primary text-white text-xs font-bold py-2 px-4 rounded-xl hover:bg-primary-dark transition shadow"
                                      >
                                        Add
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        </div>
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
