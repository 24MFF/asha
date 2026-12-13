import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Minus, 
  ShoppingCart, 
  Sparkles, 
  ShieldCheck, 
  Award, 
  ThumbsUp, 
  Users, 
  Search, 
  Clock, 
  PhoneCall, 
  MapPin, 
  Lock, 
  ArrowRight,
  Utensils,
  Leaf,
  Heart,
  TrendingUp,
  X,
  Check
} from "lucide-react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ProductCard from "./components/ProductCard";
import CartDrawer from "./components/CartDrawer";
import CheckoutScreen from "./components/CheckoutScreen";
import AdminDashboard from "./components/AdminDashboard";
import { Product, Order, Settings } from "./types";

interface CartItem {
  product: Product;
  quantity: number;
}

export default function App() {
  const [activeView, setActiveView] = useState<string>("home"); // 'home', 'menu', 'tentang', 'testimoni', 'checkout', 'admin'
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<Settings>({
    storeName: "Asha Foods",
    bannerTitle: "OTAK-OTAK GORENG FROZEN",
    bannerDescription: "Lezat • Praktis • Tanpa Pengawet • Siap Digoreng Kapan Saja",
    primaryColor: "orange",
    gradientStart: "#fb923c",
    gradientEnd: "#f97316",
    secondaryColor: "#f59e0b",
    footerText: "© 2026 Asha Foods. All Rights Reserved.",
    whatsappNumber: "0812-3456-7890",
    qrisNmid: "ID1020228788688",
    qrisName: "ASHA FOODS A01",
    address: "Jl. Kenangan No. 123, Kota Bandung, Jawa Barat",
    hours: "Buka Setiap Hari: 08.00 - 20.00 WIB",
  });

  // Client search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  // Admin login states
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem("admin_token"));
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");

  // Checkout states transfer
  const [checkoutVoucherDiscount, setCheckoutVoucherDiscount] = useState(0);
  const [checkoutVoucherCode, setCheckoutVoucherCode] = useState("");

  // Fetch initial data
  const loadData = async () => {
    try {
      const settingsResponse = await fetch("/api/settings");
      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json();
        setSettings(settingsData);
      }

      const productsResponse = await fetch("/api/products");
      if (productsResponse.ok) {
        const productsData = await productsResponse.json();
        setProducts(productsData);
      }

      // If already logged in, fetch orders too
      if (adminToken) {
        const ordersResponse = await fetch("/api/orders", {
          headers: {
            "Authorization": `Bearer ${adminToken}`
          }
        });
        if (ordersResponse.ok) {
          const ordersData = await ordersResponse.json();
          setOrders(ordersData);
        }
      }
    } catch (err) {
      console.error("Error fetching data from API:", err);
    }
  };

  useEffect(() => {
    loadData();
    // Load local storage cart if present
    const savedCart = localStorage.getItem("asha_foods_cart");
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (e) {
        console.error("Failed to parse cart", e);
      }
    }
  }, []);

  useEffect(() => {
    // Sync cart with local storage
    localStorage.setItem("asha_foods_cart", JSON.stringify(cartItems));
  }, [cartItems]);

  const refreshOrders = async () => {
    if (!adminToken) return;
    try {
      const response = await fetch("/api/orders", {
        headers: {
          "Authorization": `Bearer ${adminToken}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSettings = async (newSettings: Partial<Settings>): Promise<boolean> => {
    if (!adminToken) return false;
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        },
        body: JSON.stringify(newSettings),
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(data);
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  // --- Cart operations ---
  const handleAddToCart = (product: Product) => {
    setCartItems((prevItems) => {
      const existing = prevItems.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prevItems; // cap at stock
        return prevItems.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevItems, { product, quantity: 1 }];
    });
  };

  const handleRemoveFromCart = (product: Product) => {
    setCartItems((prevItems) => {
      const existing = prevItems.find((item) => item.product.id === product.id);
      if (existing && existing.quantity > 1) {
        return prevItems.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity - 1 } : item
        );
      }
      return prevItems.filter((item) => item.product.id !== product.id);
    });
  };

  const handleClearItemFromCart = (product: Product) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.product.id !== product.id));
  };

  const handleStartCheckout = (voucherDiscount: number, voucherCode: string) => {
    setCheckoutVoucherDiscount(voucherDiscount);
    setCheckoutVoucherCode(voucherCode);
    setCartOpen(false);
    setActiveView("checkout");
  };

  const handleOrderCompleted = (newOrder: Order) => {
    // Clear cart and state
    setCartItems([]);
    setCheckoutVoucherDiscount(0);
    setCheckoutVoucherCode("");
    setActiveView("home");
    loadData(); // reload products to reflect new stock
  };

  // --- Admin Auth ---
  const handleAdminClick = () => {
    if (adminToken) {
      setActiveView("admin");
    } else {
      setLoginOpen(true);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem("admin_token", data.token);
        setAdminToken(data.token);
        setLoginOpen(false);
        setActiveView("admin");
        
        // Fetch all orders with token
        const ordersResponse = await fetch("/api/orders", {
          headers: {
            "Authorization": `Bearer ${data.token}`
          }
        });
        if (ordersResponse.ok) {
          const ordersData = await ordersResponse.json();
          setOrders(ordersData);
        }
      } else {
        setLoginError(data.error || "Gagal masuk, periksa kembali username dan password.");
      }
    } catch (err) {
      setLoginError("Terjadi kesalahan sistem, silakan coba lagi nanti.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    setAdminToken(null);
    setOrders([]);
    setActiveView("home");
  };

  // Format currency helper
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Filters categories pills list
  const categoriesList = ["Semua", "Original", "Pedas", "Keju", "Jumbo"];

  // Filtered products list
  const filteredProducts = products.filter((prod) => {
    const matchSearch = prod.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        prod.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = selectedCategory === "Semua" || prod.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchSearch && matchCat;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="applet-body-container">
      {/* 1. Navbar Header */}
      <Header
        settings={settings}
        cartCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
        onCartClick={() => setCartOpen(true)}
        onAdminClick={handleAdminClick}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      {/* 2. Main Content Routing */}
      <main className="flex-grow">
        {/* VIEW 1: LANDING PAGE & MENU (Unified) */}
        {activeView !== "checkout" && activeView !== "admin" && (
          <div id="home-view-wrapper">
            {/* HERO BANNER SECTION */}
            <section 
              id="home" 
              className="relative overflow-hidden pt-12 pb-20 sm:pb-32 bg-gradient-to-b from-orange-100 via-orange-50/50 to-white"
            >
              {/* Decorative graphic items */}
              <div className="absolute top-10 right-10 w-32 h-32 rounded-full bg-orange-400/10 blur-xl animate-float" />
              <div className="absolute bottom-10 left-10 w-44 h-44 rounded-full bg-orange-400/10 blur-2xl animate-float" style={{ animationDelay: "2s" }} />

              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                  {/* Left Hero copy text */}
                  <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-center lg:text-left" id="hero-text-cluster">
                    <div className="inline-flex items-center space-x-2 bg-orange-50 px-4 py-2 rounded-full border border-orange-100 shadow-sm animate-bounce">
                      <Sparkles className="w-4 h-4 text-orange-500" />
                      <span className="text-xs font-bold text-orange-700 tracking-wider font-mono">PEDAGANG KAKI LIMA MODERN</span>
                    </div>

                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight text-slate-800 leading-tight">
                      {settings.bannerTitle || "OTAK-OTAK GORENG FROZEN"}
                    </h1>

                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                      {settings.bannerDescription || "Lezat • Praktis • Tanpa Pengawet • Siap Digoreng Kapan Saja"}
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                      <button
                        onClick={() => {
                          const menuSec = document.getElementById("menu");
                          if (menuSec) menuSec.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base shadow-lg shadow-orange-200 hover:shadow-orange-300 transition-all active:scale-95 flex items-center justify-center space-x-2 cursor-pointer"
                        id="hero-pesan-sekarang"
                      >
                        <span>Pesan Sekarang</span>
                        <ArrowRight className="w-5 h-5" />
                      </button>

                      <button
                        onClick={() => {
                          const menuSec = document.getElementById("menu");
                          if (menuSec) menuSec.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-base shadow-md border border-slate-100 transition-all active:scale-95 cursor-pointer"
                        id="hero-lihat-menu"
                      >
                        Lihat Menu
                      </button>
                    </div>
                  </div>

                  {/* Right Hero plate image with ice design */}
                  <div className="lg:col-span-5 flex justify-center relative" id="hero-image-cluster">
                    {/* Snowflake background circle */}
                    <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-gradient-to-tr from-orange-400/20 to-amber-300/30 flex items-center justify-center relative animate-pulse shadow-2xl">
                      {/* Stylized simulated snowflake SVG vectors */}
                      <span className="absolute text-5xl text-orange-400/30 top-12 left-12">❄</span>
                      <span className="absolute text-3xl text-amber-300/30 bottom-16 right-16">❄</span>
                      <span className="absolute text-4xl text-orange-400/20 top-20 right-12">❄</span>
                      
                      {/* Inside plate of Otak-Otak */}
                      <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden border-8 border-white shadow-xl bg-white">
                        <img
                          src="/src/assets/images/otak_otak_banner_1782794184814.jpg"
                          alt="Otak-Otak Goreng Frozen"
                          className="object-cover w-full h-full hover:scale-105 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* TRUST SEALS / FEATURES BLOCK */}
            <section className="bg-white py-12 border-y border-slate-100" id="trust-seals">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                  {/* Seal 1 */}
                  <div className="flex flex-col items-center text-center space-y-2 group" id="seal-fresh-fish">
                    <div className="w-14 h-14 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                      <Utensils className="w-6 h-6" />
                    </div>
                    <span className="block text-sm font-bold text-slate-800">Ikan Segar</span>
                    <p className="text-xs text-slate-400">Terbuat dari 100% ikan tenggiri segar berkualitas</p>
                  </div>

                  {/* Seal 2 */}
                  <div className="flex flex-col items-center text-center space-y-2 group" id="seal-no-preservatives">
                    <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                      <Leaf className="w-6 h-6" />
                    </div>
                    <span className="block text-sm font-bold text-slate-800">Tanpa Pengawet</span>
                    <p className="text-xs text-slate-400">Aman, sehat, dan higienis dikonsumsi keluarga</p>
                  </div>

                  {/* Seal 3 */}
                  <div className="flex flex-col items-center text-center space-y-2 group" id="seal-halal">
                    <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                      <Award className="w-6 h-6" />
                    </div>
                    <span className="block text-sm font-bold text-slate-800">100% Halal</span>
                    <p className="text-xs text-slate-400">Bahan baku bersertifikasi halal & proses suci</p>
                  </div>

                  {/* Seal 4 */}
                  <div className="flex flex-col items-center text-center space-y-2 group" id="seal-frozen">
                    <div className="w-14 h-14 rounded-full bg-purple-50 text-purple-500 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <span className="block text-sm font-bold text-slate-800">Frozen Premium</span>
                    <p className="text-xs text-slate-400">Awet tahan lama tanpa mengurangi tekstur rasa</p>
                  </div>
                </div>
              </div>
            </section>

            {/* PRODUCT CATALOG & MENU SECTION */}
            <section className="py-20 bg-slate-50" id="menu">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Heading */}
                <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
                  <h2 className="text-3xl font-extrabold font-display text-slate-800 tracking-tight sm:text-4xl">Menu Favorit Kami</h2>
                  <p className="text-slate-500 text-sm">Pilih menu Otak-Otak favorit Anda dan dapatkan sensasi gurih premium di setiap gigitan.</p>
                </div>

                {/* Filter and Search controls Row */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-10" id="menu-search-filter-cluster">
                  {/* Category Pills list */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto" id="category-pills">
                    {categoriesList.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          selectedCategory === cat
                            ? "bg-orange-500 text-white shadow-md shadow-orange-100"
                            : "bg-white text-slate-600 hover:text-slate-800 border border-slate-100 hover:border-slate-200 hover:shadow-sm"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Search Bar */}
                  <div className="relative w-full md:max-w-xs" id="product-search-input-field">
                    <input
                      type="text"
                      placeholder="Cari produk otak-otak..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-slate-100 focus:border-orange-500 outline-none text-sm shadow-sm focus:shadow-md transition-all"
                    />
                    <Search className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                  </div>
                </div>

                {/* Shipping discount promotion block banner */}
                <div className="mb-10 p-4 bg-gradient-to-r from-orange-400 to-amber-300 rounded-2xl flex flex-col sm:flex-row items-center justify-between text-white shadow-sm" id="discount-truck-promo">
                  <div className="flex items-center space-x-3 text-sm font-semibold mb-3 sm:mb-0">
                    <span className="text-2xl">🚚</span>
                    <div>
                      <span className="block font-bold">Promo Diskon Ongkir Akhir Bulan!</span>
                      <p className="text-xs text-white/90">Belanja minimal Rp100.000 diskon ongkir otomatis Rp10.000</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      const element = document.getElementById("menu");
                      if (element) element.scrollIntoView({ behavior: "smooth" });
                    }} 
                    className="px-4 py-2 bg-white text-orange-600 text-xs font-bold rounded-xl shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    Belanja Sekarang
                  </button>
                </div>

                {/* Grid Products Cards */}
                {filteredProducts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8" id="menu-products-grid">
                    {filteredProducts.map((prod) => (
                      <ProductCard
                        key={prod.id}
                        product={prod}
                        quantityInCart={cartItems.find((i) => i.product.id === prod.id)?.quantity || 0}
                        onAdd={() => handleAddToCart(prod)}
                        onRemove={() => handleRemoveFromCart(prod)}
                        onAddToCartDirect={() => handleAddToCart(prod)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 text-slate-400" id="no-products-found">
                    Tidak ada rasa Otak-Otak yang cocok dengan pencarian Anda.
                  </div>
                )}
              </div>
            </section>

            {/* BENEFITS SECTION */}
            <section className="bg-white py-20" id="tentang">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                  {/* Left benefits text summary */}
                  <div className="space-y-6" id="about-text-cluster">
                    <h2 className="text-3xl font-extrabold font-display text-slate-800 tracking-tight sm:text-4xl">
                      Kenapa Harus Otak-Otak Frozen Kami?
                    </h2>
                    
                    <p className="text-slate-500 text-sm leading-relaxed">
                      Kami percaya bahwa kualitas adalah prioritas utama. Oleh karena itu, setiap tusuk Otak-Otak diproduksi dengan resep warisan tradisional pilihan menggunakan daging ikan tenggiri murni 100% tanpa bahan kimia pengawet.
                    </p>

                    <div className="space-y-4 pt-4" id="about-checklist">
                      <div className="flex items-start space-x-3">
                        <div className="p-1 rounded-lg bg-orange-100 text-orange-500 mt-1">
                          <Check className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block text-sm font-bold text-slate-800">Higienis & Dikemas Vakum</span>
                          <span className="block text-xs text-slate-400">Setiap pack dikemas rapi menggunakan vacuum sealer kedap udara menjaga rasa tetap lezat.</span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3">
                        <div className="p-1 rounded-lg bg-orange-100 text-orange-500 mt-1">
                          <Check className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block text-sm font-bold text-slate-800">Praktis & Siap Saji Kapan Saja</span>
                          <span className="block text-xs text-slate-400">Cukup keluarkan dari freezer selama 5-10 menit, goreng hangat, dan siap dinikmati sebagai cemilan.</span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3">
                        <div className="p-1 rounded-lg bg-orange-100 text-orange-500 mt-1">
                          <Check className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block text-sm font-bold text-slate-800">Sangat Cocok untuk Dijual Kembali</span>
                          <span className="block text-xs text-slate-400">Dapatkan margin keuntungan tinggi dengan menjadi agen reseller distributor kami di kota Anda.</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right benefits image mockup */}
                  <div className="relative flex justify-center lg:justify-end" id="about-banner-container">
                    <div className="w-full max-w-md aspect-video bg-slate-100 rounded-3xl overflow-hidden shadow-lg border border-slate-200">
                      <img 
                        src="/src/assets/images/otak_otak_original_1782794199733.jpg" 
                        alt="Kualitas Otak-otak" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* TESTIMONIALS SECTION */}
            <section className="py-20 bg-slate-50" id="testimoni">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Heading */}
                <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
                  <h2 className="text-3xl font-extrabold font-display text-slate-800 tracking-tight sm:text-4xl">Testimoni Pelanggan</h2>
                  <p className="text-slate-500 text-sm">Apa kata mereka yang telah merasakan kelezatan Otak-Otak goreng frozen premium kami?</p>
                </div>

                {/* Grid testimonials */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8" id="testimonials-grid">
                  {/* Card 1 */}
                  <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between">
                    <div>
                      <div className="flex text-amber-400 space-x-1 mb-4">
                        {"★".repeat(5)}
                      </div>
                      <p className="text-slate-600 text-sm leading-relaxed italic">
                        "Enak banget, gurih dan lembut. Tidak terasa amis sama sekali. Anak-anak saya suka banget buat bekal sekolah praktis tinggal goreng!"
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-3.5 mt-6 pt-4 border-t border-slate-50">
                      <img 
                        src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80" 
                        alt="Rina" 
                        className="w-10 h-10 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <span className="block text-sm font-bold text-slate-800">Rina Kartika</span>
                        <span className="block text-[10px] text-slate-400 font-medium">Ibu Rumah Tangga, Bandung</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 2 */}
                  <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between">
                    <div>
                      <div className="flex text-amber-400 space-x-1 mb-4">
                        {"★".repeat(5)}
                      </div>
                      <p className="text-slate-600 text-sm leading-relaxed italic">
                        "Sangat praktis buat disimpan di kulkas kosan. Tinggal goreng sebentar rasa ikannya dapet gurih banget apalagi dicocol saus kacang bawaannya."
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-3.5 mt-6 pt-4 border-t border-slate-50">
                      <img 
                        src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80" 
                        alt="Dedi" 
                        className="w-10 h-10 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <span className="block text-sm font-bold text-slate-800">Dedi Hermawan</span>
                        <span className="block text-[10px] text-slate-400 font-medium">Karyawan Swasta, Jakarta</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 3 */}
                  <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between">
                    <div>
                      <div className="flex text-amber-400 space-x-1 mb-4">
                        {"★".repeat(5)}
                      </div>
                      <p className="text-slate-600 text-sm leading-relaxed italic">
                        "Saya beli grosir untuk jualan gorengan lagi di kedai kopi. Laris manis banyak pembeli repeat order terus karena rasanya premium beda dari pasar."
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-3.5 mt-6 pt-4 border-t border-slate-50">
                      <img 
                        src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=80&q=80" 
                        alt="Siti" 
                        className="w-10 h-10 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <span className="block text-sm font-bold text-slate-800">Siti Rahma</span>
                        <span className="block text-[10px] text-slate-400 font-medium">UMKM Kuliner, Surabaya</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: CHECKOUT SCREEN FLOW */}
        {activeView === "checkout" && (
          <CheckoutScreen
            settings={settings}
            cartItems={cartItems}
            voucherDiscount={checkoutVoucherDiscount}
            voucherCode={checkoutVoucherCode}
            onBackToCart={() => {
              setActiveView("home");
              setCartOpen(true);
            }}
            onOrderCompleted={handleOrderCompleted}
          />
        )}

        {/* VIEW 3: ADMINISTRATOR DASHBOARD */}
        {activeView === "admin" && adminToken && (
          <AdminDashboard
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onLogout={handleLogout}
            products={products}
            orders={orders}
            onRefreshData={loadData}
            token={adminToken}
          />
        )}
      </main>

      {/* 3. Footer */}
      {activeView !== "admin" && (
        <Footer 
          settings={settings} 
          onAdminClick={() => {
            if (adminToken) {
              setActiveView("admin");
            } else {
              setLoginOpen(true);
            }
          }} 
        />
      )}

      {/* 4. Cart Drawer Overlay popup */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        onAdd={handleAddToCart}
        onRemove={handleRemoveFromCart}
        onClearItem={handleClearItemFromCart}
        onCheckout={handleStartCheckout}
      />

      {/* 5. ADMIN LOGIN MODAL */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="admin-login-modal">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-sm border border-slate-100 overflow-hidden relative">
            <button 
              onClick={() => setLoginOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-slate-50 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <form onSubmit={handleLoginSubmit} className="p-6 sm:p-8 space-y-5" id="login-form">
              <div className="text-center pb-3 border-b border-slate-100">
                <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800 font-display">Login Administrator</h3>
                <span className="text-[10px] text-slate-400 font-medium">Ubah pengaturan, harga, & pesanan</span>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold text-center">
                  {loginError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Username</label>
                  <input 
                    type="text" 
                    placeholder="e.g. admin"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Password</label>
                  <input 
                    type="password" 
                    placeholder="e.g. admin"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm font-medium"
                    required
                  />
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-orange-100 cursor-pointer active:scale-95 transition-all"
                >
                  Masuk Sekarang
                </button>
              </div>

              <div className="text-center">
                <span className="text-[9px] text-slate-400">Default: Username "admin" | Password "admin"</span>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
