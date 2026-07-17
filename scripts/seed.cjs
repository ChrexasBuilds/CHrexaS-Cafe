const admin = require("firebase-admin");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || path.join(__dirname, "../serviceAccountKey.json");

let hasServiceAccount = false;
try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.VITE_FIREBASE_PROJECT_ID
  });
  hasServiceAccount = true;
  console.log("Initialized Firebase Admin SDK with Service Account Key.");
} catch (e) {
  console.log("No service account JSON key found. Initializing with default app credentials or emulator config...");
  admin.initializeApp({
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || "chrexas-cafe"
  });
}

const db = getFirestore();

const categories = [
  { id: "cat_starters", name: "Starters", slug: "starters", imageUrl: "", sortOrder: 1, isActive: true },
  { id: "cat_main", name: "Main Course", slug: "main-course", imageUrl: "", sortOrder: 2, isActive: true },
  { id: "cat_beverages", name: "Beverages", slug: "beverages", imageUrl: "", sortOrder: 3, isActive: true },
  { id: "cat_desserts", name: "Desserts", slug: "desserts", imageUrl: "", sortOrder: 4, isActive: true },
  { id: "cat_snacks", name: "Snacks", slug: "snacks", imageUrl: "", sortOrder: 5, isActive: true }
];

const menuItems = [
  {
    id: "item_paneer_tikka",
    name: "Paneer Tikka Grill",
    slug: "paneer-tikka-grill",
    description: "Artisanal paneer cubes marinated in rich Indian spices, charcoal-grilled to perfection.",
    categoryId: "cat_starters",
    categoryName: "Starters",
    price: 26000, // ₹260
    discountedPrice: 22000, // ₹220
    images: ["https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?q=80&w=600"],
    isVeg: true,
    isEgg: false,
    variants: [],
    addOns: [{ name: "Extra Green Mint Dip", price: 3000 }],
    spiceLevels: ["Mild", "Medium", "Spicy"],
    tags: ["Bestseller", "Chef's Special"],
    searchKeywords: ["paneer", "tikka", "grill", "starter"],
    rating: 4.8,
    reviewCount: 1,
    isAvailable: true,
    isFeatured: true,
    isDeleted: false,
    sortOrder: 1
  },
  {
    id: "item_farmhouse_pizza",
    name: "Double Cheese Farmhouse Pizza",
    slug: "double-cheese-farmhouse-pizza",
    description: "Delightful combination of fresh onions, crisp capsicums, tomatoes, and mushrooms with double mozzarella.",
    categoryId: "cat_main",
    categoryName: "Main Course",
    price: 38000, // ₹380
    discountedPrice: null,
    images: ["https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=600"],
    isVeg: true,
    isEgg: false,
    variants: [{ name: "Regular", priceAdd: 0 }, { name: "Medium", priceAdd: 12000 }, { name: "Large", priceAdd: 24000 }],
    addOns: [{ name: "Extra Cheese Burst Crust", price: 6000 }, { name: "Add Olives", price: 3000 }],
    spiceLevels: ["Mild", "Spicy"],
    tags: ["Pizza", "Popular"],
    searchKeywords: ["pizza", "farmhouse", "cheese", "main"],
    rating: 4.9,
    reviewCount: 1,
    isAvailable: true,
    isFeatured: true,
    isDeleted: false,
    sortOrder: 2
  },
  {
    id: "item_veg_burger",
    name: "Crispy Veg Maharaja Burger",
    slug: "crispy-veg-maharaja-burger",
    description: "Double crispy vegetable patty layered with fresh lettuce, tomatoes, cheese slice, and chef's secret herb mayo.",
    categoryId: "cat_snacks",
    categoryName: "Snacks",
    price: 18000, // ₹180
    discountedPrice: 15000, // ₹150
    images: ["https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=600"],
    isVeg: true,
    isEgg: false,
    variants: [],
    addOns: [{ name: "Add Extra Cheese Slice", price: 2000 }, { name: "Extra Veg Patty", price: 4000 }],
    spiceLevels: ["Medium", "Spicy"],
    tags: ["New", "Burger"],
    searchKeywords: ["veg", "burger", "maharaja", "crispy", "snack"],
    rating: 4.7,
    reviewCount: 1,
    isAvailable: true,
    isFeatured: true,
    isDeleted: false,
    sortOrder: 3
  },
  {
    id: "item_cold_coffee",
    name: "Classic Frappe Cold Coffee",
    slug: "classic-frappe-cold-coffee",
    description: "Creamy whipped coffee brewed cold, topped with premium chocolate syrup and choco chips.",
    categoryId: "cat_beverages",
    categoryName: "Beverages",
    price: 12000, // ₹120
    discountedPrice: null,
    images: ["https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600"],
    isVeg: true,
    isEgg: false,
    variants: [],
    addOns: [{ name: "Vanilla Ice Cream Scoop", price: 3000 }],
    spiceLevels: [],
    tags: ["Beverage", "Frappe"],
    searchKeywords: ["coffee", "cold", "frappe", "beverage"],
    rating: 4.6,
    reviewCount: 0,
    isAvailable: true,
    isFeatured: false,
    isDeleted: false,
    sortOrder: 4
  },
  {
    id: "item_brownie",
    name: "Sizzling Chocolate Walnut Brownie",
    slug: "sizzling-chocolate-walnut-brownie",
    description: "Hot chocolate fudge brownie studded with walnuts, served with a splash of hot chocolate syrup.",
    categoryId: "cat_desserts",
    categoryName: "Desserts",
    price: 16000, // ₹160
    discountedPrice: 14000, // ₹140
    images: ["https://images.unsplash.com/photo-1606313564200-e75d5e30476c?q=80&w=600"],
    isVeg: true,
    isEgg: false,
    variants: [],
    addOns: [{ name: "Extra Hot Chocolate Syrup", price: 2000 }],
    spiceLevels: [],
    tags: ["Sweet", "Brownie"],
    searchKeywords: ["brownie", "chocolate", "dessert", "walnut"],
    rating: 4.9,
    reviewCount: 0,
    isAvailable: true,
    isFeatured: false,
    isDeleted: false,
    sortOrder: 5
  }
];

const coupons = [
  {
    code: "FZWELCOME",
    title: "New User Discount",
    description: "Get flat ₹100 discount on your first order value above ₹300.",
    imageUrl: null,
    type: "flat",
    value: 10000, // ₹100 in paise
    maxDiscount: null,
    minOrderAmount: 30000, // ₹300 in paise
    applicableOn: "all",
    usageLimit: 500,
    usageCount: 0,
    perUserLimit: 1,
    usedByUsers: [],
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    isActive: true,
    isFeatured: true
  },
  {
    code: "FZDELFREE",
    title: "Free Delivery Deal",
    description: "Get free delivery on orders above ₹200.",
    imageUrl: null,
    type: "freeDel",
    value: 0,
    maxDiscount: null,
    minOrderAmount: 20000, // ₹200 in paise
    applicableOn: "delivery",
    usageLimit: null,
    usageCount: 0,
    perUserLimit: 5,
    usedByUsers: [],
    expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    isActive: true,
    isFeatured: false
  }
];

const banners = [
  {
    id: "banner_1",
    imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200",
    title: "Wood Fired Special Pizzas",
    subtitle: "Delicious handcrafted farmhouse pizzas. Cash on Delivery supported.",
    linkUrl: "/menu",
    sortOrder: 1,
    isActive: true
  },
  {
    id: "banner_2",
    imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1200",
    title: "Juicy Smoked Burgers",
    subtitle: "Enjoy ₹50 flat discount with FZWELCOME. Try our crispy fries today.",
    linkUrl: "/menu",
    sortOrder: 2,
    isActive: true
  }
];

const configSettings = {
  restaurantName: "CHrexas Cafe",
  tagline: "Fresh Food, Fast Delivery. Your neighborhood favorite kitchen.",
  address: "Near IDBI Bank, Umbraj, Maharashtra - 415109",
  phone: "+91 84828 65983",
  email: "orders@chrexascafe.com",
  logoUrl: "",
  operatingHours: {
    monday: { open: "09:00", close: "22:00", isClosed: false },
    tuesday: { open: "09:00", close: "22:00", isClosed: false },
    wednesday: { open: "09:00", close: "22:00", isClosed: false },
    thursday: { open: "09:00", close: "22:00", isClosed: false },
    friday: { open: "09:00", close: "23:00", isClosed: false },
    saturday: { open: "09:00", close: "23:00", isClosed: false },
    sunday: { open: "09:00", close: "22:00", isClosed: false }
  },
  deliveryRadius: 10,
  minOrderAmount: 10000, // ₹100
  deliveryFee: 4000, // ₹40
  freeDeliveryThreshold: 30000, // ₹300
  gstPercent: 5,
  isMaintenanceMode: false,
  appStoreUrl: "https://apple.com/app-store",
  playStoreUrl: "https://play.google.com",
  whatsappNumber: "918482865983",
  socialLinks: {
    instagram: "https://instagram.com/chrexascafe",
    facebook: "https://facebook.com/chrexascafe",
    youtube: "https://youtube.com/chrexascafe"
  },
  googleMapsEmbedUrl: "https://maps.google.com/maps?q=CHREXAS+Cafe+Umbraj&output=embed"
};

async function seedDatabase() {
  try {
    console.log("--- SEEDING FIRESTORE ---");

    // 1. Categories
    console.log("Seeding categories...");
    for (const cat of categories) {
      await db.collection("categories").doc(cat.id).set({
        ...cat,
        createdAt: FieldValue.serverTimestamp()
      });
    }

    // 2. Menu Items
    console.log("Seeding menu items...");
    for (const item of menuItems) {
      await db.collection("menuItems").doc(item.id).set({
        ...item,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });

      // Seed a sample review in the subcollection
      await db.collection("menuItems").doc(item.id).collection("reviews").doc("review_samp_" + item.id).set({
        userId: "sample_uid",
        userName: "Arjun Mehta",
        userPicUrl: null,
        menuItemId: item.id,
        menuItemName: item.name,
        orderId: "FZ-2024-9999",
        rating: 5,
        text: `Best ${item.name} ever! Very fresh and served hot. Definitely order again.`,
        images: [],
        isApproved: true,
        adminReply: "Thank you for the warm feedback, Arjun! We are glad you loved it.",
        createdAt: FieldValue.serverTimestamp()
      });
    }

    // 3. Coupons
    console.log("Seeding coupons...");
    for (const coup of coupons) {
      await db.collection("coupons").doc(coup.code).set({
        ...coup,
        createdAt: FieldValue.serverTimestamp()
      });
    }

    // 4. Banners
    console.log("Seeding promo banners...");
    for (const b of banners) {
      await db.collection("banners").doc(b.id).set({
        ...b,
        createdAt: FieldValue.serverTimestamp()
      });
    }

    // 5. Settings Config
    console.log("Seeding configurations settings...");
    await db.collection("settings").doc("config").set(configSettings);

    // 6. Seed mock global review
    console.log("Seeding sample client reviews...");
    await db.collection("reviews").doc("global_rev_1").set({
      userId: "sample_uid",
      userName: "Arjun Mehta",
      userPicUrl: null,
      menuItemId: "item_paneer_tikka",
      menuItemName: "Paneer Tikka Grill",
      orderId: "FZ-2024-9999",
      rating: 5,
      text: "Love this cafe! The paneer was incredibly soft and fresh. Prompt delivery services as well.",
      images: [],
      isApproved: true,
      adminReply: null,
      createdAt: FieldValue.serverTimestamp()
    });

    console.log("--- SEEDING COMPLETED SUCCESSFUL ---");

    // 7. Seed Admin account if Service Account has permissions
    if (hasServiceAccount) {
      console.log("--- SEEDING DEFAULT ADMIN USER ---");
      const adminEmail = "admin@chrexascafe.com";
      const adminPassword = "adminPassword123";

      try {
        const userRecord = await admin.auth().createUser({
          email: adminEmail,
          password: adminPassword,
          displayName: "CHrexas Cafe Admin",
        });
        console.log(`Created auth admin record: ${userRecord.uid}`);
        
        await db.collection("users").doc(userRecord.uid).set({
          name: "CHrexas Cafe Admin",
          email: adminEmail,
          role: "admin",
          isBlocked: false,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp()
        });
        console.log(`Seeded admin role mapping in users/${userRecord.uid}`);
      } catch (err) {
        if (err.code === 'auth/email-already-in-use') {
          console.log("Admin email already registered in Firebase. Locating record to set admin role...");
          const userRecord = await admin.auth().getUserByEmail(adminEmail);
          await db.collection("users").doc(userRecord.uid).set({
            name: "CHrexas Cafe Admin",
            email: adminEmail,
            role: "admin",
            isBlocked: false,
            updatedAt: FieldValue.serverTimestamp()
          }, { merge: true });
          console.log(`Ensured admin role mapping in users/${userRecord.uid}`);
        } else {
          console.error("Auth admin seeding error:", err.message);
        }
      }
    } else {
      console.log("\n[Notice]: To seed the default administrator account (admin@chrexascafe.com / adminPassword123), please save your Firebase project Service Account JSON file as 'serviceAccountKey.json' in the root directory and rerun the script.\nAlternatively, you can manually set the role field to 'admin' in Firestore for any registered user.");
    }

  } catch (e) {
    console.error("Critical seeding failure:", e);
  }
}

seedDatabase();
