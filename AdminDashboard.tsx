import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Package, 
  ClipboardList, 
  Settings as SettingsIcon, 
  UserCheck, 
  LogOut, 
  TrendingUp, 
  ShoppingBag, 
  BadgeAlert, 
  Coins, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  ChevronRight, 
  Printer, 
  Eye, 
  RotateCcw, 
  Save, 
  ShieldAlert,
  Calendar,
  Sparkles
} from "lucide-react";
import { Product, Order, Settings, DashboardStats } from "../types";

interface AdminDashboardProps {
  settings: Settings;
  onUpdateSettings: (newSettings: Partial<Settings>) => Promise<boolean>;
  onLogout: () => void;
  products: Product[];
  orders: Order[];
  onRefreshData: () => Promise<void>;
  token: string;
}

export default function AdminDashboard({
  settings,
  onUpdateSettings,
  onLogout,
  products,
  orders,
  onRefreshData,
  token,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"dashboard" | "produk" | "pesanan" | "pengaturan" | "akun">("dashboard");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // CRUD Product states
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    price: 0,
    category: "Original",
    stock: 0,
    imageUrl: "/src/assets/images/otak_otak_original_1782794199733.jpg",
    bestSeller: false,
    newest: true,
    packSize: "Isi 20 pcs",
  });

  // Pre-seeded images admin can choose from
  const predefinedImages = [
    { name: "Original", url: "/src/assets/images/otak_otak_original_1782794199733.jpg" },
    { name: "Pedas", url: "/src/assets/images/otak_otak_pedas_1782794215673.jpg" },
    { name: "Keju", url: "/src/assets/images/otak_otak_keju_1782794231541.jpg" },
    { name: "Jumbo", url: "/src/assets/images/otak_otak_jumbo_1782794277895.jpg" },
  ];

  // Order filtration and detail modal states
  const [orderFilter, setOrderFilter] = useState<string>("Semua");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingOrderStatusId, setUpdatingOrderStatusId] = useState<string | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<Settings>({ ...settings });
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Account form state
  const [accountForm, setAccountForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [accountError, setAccountError] = useState("");
  const [accountSuccess, setAccountSuccess] = useState("");

  // Print invoice helper
  const handlePrintInvoice = (order: Order) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const itemsHtml = order.items.map(item => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.productName}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatRupiah(item.price)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatRupiah(item.subtotal)}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${order.orderNumber}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; color: #333; margin: 20px; line-height: 1.4; }
            .header { text-align: center; border-bottom: 2px dashed #333; padding-bottom: 10px; margin-bottom: 20px; }
            .details { margin-bottom: 20px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .totals { text-align: right; margin-top: 20px; border-top: 1px dashed #333; padding-top: 10px; }
            .footer { text-align: center; margin-top: 40px; border-top: 2px dashed #333; padding-top: 10px; font-size: 12px; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>${settings.storeName || "Asha Foods"}</h2>
            <p>${settings.address}</p>
            <p>WhatsApp: ${settings.whatsappNumber} | Jam: ${settings.hours}</p>
          </div>
          
          <div class="details">
            <table style="width: 100%;">
              <tr>
                <td><strong>No. Transaksi:</strong> ${order.orderNumber}</td>
                <td style="text-align: right;"><strong>Tanggal:</strong> ${new Date(order.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
              </tr>
              <tr>
                <td><strong>Pemesan:</strong> ${order.customerName}</td>
                <td style="text-align: right;"><strong>Status:</strong> ${order.status}</td>
              </tr>
              <tr>
                <td colspan="2"><strong>No. HP:</strong> ${order.customerPhone || "-"}</td>
              </tr>
              ${order.notes ? `<tr><td colspan="2"><strong>Catatan:</strong> ${order.notes}</td></tr>` : ""}
            </table>
          </div>

          <table class="table">
            <thead>
              <tr style="border-bottom: 1px solid #333; background: #f5f5f5;">
                <th style="padding: 8px; text-align: left;">Nama Produk</th>
                <th style="padding: 8px; text-align: center; width: 80px;">Jumlah</th>
                <th style="padding: 8px; text-align: right; width: 120px;">Harga</th>
                <th style="padding: 8px; text-align: right; width: 120px;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="totals">
            <p>Subtotal: <strong>${formatRupiah(order.subtotal)}</strong></p>
            ${order.shippingDiscount > 0 ? `<p>Diskon Ongkir: <strong style="color: red;">-${formatRupiah(order.shippingDiscount)}</strong></p>` : ""}
            <h3 style="margin-top: 5px;">Total Bayar: ${formatRupiah(order.totalAmount)}</h3>
          </div>

          <div class="footer">
            <p>Terima kasih telah berbelanja di ${settings.storeName || "Asha Foods"}!</p>
            <p>Semua pesanan adalah aman, halal, dan higienis.</p>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Helper to format currency
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const response = await fetch("/api/reports", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Error fetching admin stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
    setSettingsForm({ ...settings });
  }, [products, orders, settings]);

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    setUpdatingOrderStatusId(orderId);
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        await onRefreshData();
        if (selectedOrder && selectedOrder.id === orderId) {
          const updatedOrder = orders.find(o => o.id === orderId);
          if (updatedOrder) {
            setSelectedOrder({ ...updatedOrder, status: newStatus as any });
          }
        }
      }
    } catch (err) {
      console.error("Error updating order status:", err);
    } finally {
      setUpdatingOrderStatusId(null);
    }
  };

  // Product CRUD Handlers
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: "",
      description: "",
      price: 0,
      category: "Original",
      stock: 0,
      imageUrl: "/src/assets/images/otak_otak_original_1782794199733.jpg",
      bestSeller: false,
      newest: true,
      packSize: "Isi 20 pcs",
    });
    setProductFormOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price,
      category: prod.category,
      stock: prod.stock,
      imageUrl: prod.imageUrl,
      bestSeller: prod.bestSeller,
      newest: prod.newest,
      packSize: prod.packSize,
    });
    setProductFormOpen(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products";
      const method = editingProduct ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(productForm)
      });

      if (response.ok) {
        await onRefreshData();
        setProductFormOpen(false);
      }
    } catch (err) {
      console.error("Error submitting product:", err);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus produk ini?")) return;
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (response.ok) {
        onRefreshData();
      }
    } catch (err) {
      console.error("Error deleting product:", err);
    }
  };

  // Website settings submission
  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess(false);
    const success = await onUpdateSettings(settingsForm);
    if (success) {
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
    }
  };

  // Change password submission
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError("");
    setAccountSuccess("");

    if (accountForm.newPassword !== accountForm.confirmPassword) {
      setAccountError("Password baru dan konfirmasi password tidak cocok!");
      return;
    }

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          oldPassword: accountForm.oldPassword,
          newPassword: accountForm.newPassword,
        })
      });

      const data = await response.json();
      if (response.ok) {
        setAccountSuccess("Password admin berhasil diubah!");
        setAccountForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        setAccountError(data.error || "Gagal mengubah password.");
      }
    } catch (err) {
      setAccountError("Terjadi kesalahan sistem, silakan coba lagi.");
    }
  };

  // Filter orders
  const filteredOrders = orders.filter(order => {
    if (orderFilter === "Semua") return true;
    return order.status === orderFilter;
  });

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-50 font-sans" id="admin-dashboard-root">
      {/* Sidebar navigation */}
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800" id="admin-sidebar">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-lg">
            <span className="text-xl font-bold text-slate-900 font-display">A</span>
          </div>
          <div>
            <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">{settings.storeName}</h2>
            <span className="text-[10px] text-orange-400 font-mono tracking-widest font-semibold">PANEL ADMIN</span>
          </div>
        </div>

        {/* Admin Quick Profile */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center space-x-3 bg-slate-950/40">
          <img 
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" 
            alt="Admin Avatar" 
            className="w-10 h-10 rounded-full border border-slate-700 object-cover"
            referrerPolicy="no-referrer"
          />
          <div>
            <span className="block text-xs font-semibold text-white">Administrator</span>
            <span className="inline-flex items-center space-x-1 text-[10px] text-emerald-400">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              <span>Online</span>
            </span>
          </div>
        </div>

        {/* Sidebar links */}
        <nav className="flex-1 p-4 space-y-1" id="admin-nav-links">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "dashboard" 
                ? "bg-orange-600 text-white shadow-md shadow-orange-900/30 font-semibold" 
                : "hover:bg-slate-800 hover:text-white text-slate-400"
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Ringkasan</span>
          </button>

          <button
            onClick={() => setActiveTab("produk")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "produk" 
                ? "bg-orange-600 text-white shadow-md shadow-orange-900/30 font-semibold" 
                : "hover:bg-slate-800 hover:text-white text-slate-400"
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Manajemen Produk</span>
          </button>

          <button
            onClick={() => setActiveTab("pesanan")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "pesanan" 
                ? "bg-orange-600 text-white shadow-md shadow-orange-900/30 font-semibold" 
                : "hover:bg-slate-800 hover:text-white text-slate-400"
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            <span className="flex-1 text-left">Manajemen Pesanan</span>
            {orders.filter(o => o.status === "Menunggu Konfirmasi" || o.status === "Menunggu Pembayaran").length > 0 && (
              <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {orders.filter(o => o.status === "Menunggu Konfirmasi" || o.status === "Menunggu Pembayaran").length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("pengaturan")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "pengaturan" 
                ? "bg-orange-600 text-white shadow-md shadow-orange-900/30 font-semibold" 
                : "hover:bg-slate-800 hover:text-white text-slate-400"
            }`}
          >
            <SettingsIcon className="w-5 h-5" />
            <span>Pengaturan Website</span>
          </button>

          <button
            onClick={() => setActiveTab("akun")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "akun" 
                ? "bg-orange-600 text-white shadow-md shadow-orange-900/30 font-semibold" 
                : "hover:bg-slate-800 hover:text-white text-slate-400"
            }`}
          >
            <UserCheck className="w-5 h-5" />
            <span>Keamanan Akun</span>
          </button>
        </nav>

        {/* Sidebar Footer Logout */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={onLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
            id="admin-logout-btn"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 lg:p-10 overflow-x-hidden" id="admin-main-canvas">
        {/* Tab 1: Dashboard Ringkasan */}
        {activeTab === "dashboard" && (
          <div className="space-y-8" id="admin-dashboard-view">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-display text-slate-800 sm:text-3xl">Dashboard Ringkasan</h1>
                <p className="text-sm text-slate-500">Pantau transaksi dan kinerja operasional toko Otak-Otak Anda.</p>
              </div>
              <button 
                onClick={fetchStats} 
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-700 text-xs font-semibold shadow-sm border border-slate-100 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                id="refresh-stats-btn"
              >
                <RotateCcw className="w-4 h-4 text-slate-400" />
                <span>Refresh Data</span>
              </button>
            </div>

            {loadingStats ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-12 h-12 rounded-full border-4 border-orange-100 border-t-orange-500 animate-spin" />
              </div>
            ) : (
              <>
                {/* Aggregate Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" id="dashboard-aggregate-cards">
                  {/* Today Sales */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center space-x-4 hover:shadow-md transition-shadow">
                    <div className="p-4 rounded-2xl bg-orange-50 text-orange-500">
                      <Coins className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-xs text-slate-400 uppercase tracking-widest font-semibold">Penjualan Hari Ini</span>
                      <span className="text-xl font-extrabold text-slate-800 font-mono">
                        {formatRupiah(stats?.todaySales || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Today Orders Count */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center space-x-4 hover:shadow-md transition-shadow">
                    <div className="p-4 rounded-2xl bg-orange-50 text-orange-500">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-xs text-slate-400 uppercase tracking-widest font-semibold">Pesanan Hari Ini</span>
                      <span className="text-xl font-extrabold text-slate-800 font-mono">
                        {stats?.todayOrdersCount || 0} <span className="text-xs font-medium text-slate-400 font-sans">Pesanan</span>
                      </span>
                    </div>
                  </div>

                  {/* Total Packs Sold */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center space-x-4 hover:shadow-md transition-shadow">
                    <div className="p-4 rounded-2xl bg-purple-50 text-purple-500">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-xs text-slate-400 uppercase tracking-widest font-semibold">Packs Terjual</span>
                      <span className="text-xl font-extrabold text-slate-800 font-mono">
                        {stats?.totalPacksSold || 0} <span className="text-xs font-medium text-slate-400 font-sans">Pack</span>
                      </span>
                    </div>
                  </div>

                  {/* Monthly Revenue */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center space-x-4 hover:shadow-md transition-shadow">
                    <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-500">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-xs text-slate-400 uppercase tracking-widest font-semibold">Pendapatan Bulan Ini</span>
                      <span className="text-xl font-extrabold text-slate-800 font-mono">
                        {formatRupiah(stats?.monthlyRevenue || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Chart & Best Sellers */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="dashboard-graphics-row">
                  {/* Grafik Penjualan (Past 7 Days) */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm lg:col-span-2 flex flex-col justify-between" id="dashboard-chart-card">
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-base font-bold text-slate-800 font-display">Grafik Pendapatan (7 Hari Terakhir)</h3>
                        <span className="inline-flex items-center space-x-1 text-xs text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full border border-orange-100">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Harian</span>
                        </span>
                      </div>

                      {/* SVG Line Chart */}
                      <div className="relative h-64 w-full" id="svg-trendline-chart">
                        {stats?.chartData && stats.chartData.length > 0 ? (
                          <svg viewBox="0 0 500 240" className="w-full h-full">
                            {/* Grids */}
                            <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                            <line x1="40" y1="70" x2="480" y2="70" stroke="#f1f5f9" strokeWidth="1" />
                            <line x1="40" y1="120" x2="480" y2="120" stroke="#f1f5f9" strokeWidth="1" />
                            <line x1="40" y1="170" x2="480" y2="170" stroke="#f1f5f9" strokeWidth="1" />
                            <line x1="40" y1="220" x2="480" y2="220" stroke="#f1f5f9" strokeWidth="1" />

                            {/* Chart path & points generator */}
                            {(() => {
                              const points = stats.chartData;
                              const maxRev = Math.max(...points.map(p => p.revenue), 100000);
                              
                              // Translate points to SVG coordinates
                              const coords = points.map((p, idx) => {
                                const x = 40 + (idx * (440 / (points.length - 1)));
                                const y = 220 - ((p.revenue / maxRev) * 180);
                                return { x, y, revenue: p.revenue, label: p.date };
                              });

                              // Generate path string
                              let dPath = `M ${coords[0].x} ${coords[0].y}`;
                              for (let i = 1; i < coords.length; i++) {
                                // Add subtle curve control points
                                const cpX1 = coords[i-1].x + (coords[i].x - coords[i-1].x) / 2;
                                const cpY1 = coords[i-1].y;
                                const cpX2 = coords[i-1].x + (coords[i].x - coords[i-1].x) / 2;
                                const cpY2 = coords[i].y;
                                dPath += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${coords[i].x} ${coords[i].y}`;
                              }

                              // Area path under line
                              const dAreaPath = `${dPath} L ${coords[coords.length-1].x} 220 L ${coords[0].x} 220 Z`;

                              return (
                                <>
                                  {/* Area Gradient */}
                                  <defs>
                                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor="#f97316" stopOpacity="0.3" />
                                      <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                                    </linearGradient>
                                  </defs>
                                  <path d={dAreaPath} fill="url(#chartGrad)" />

                                  {/* Spline curve line */}
                                  <path d={dPath} fill="none" stroke="#ea580c" strokeWidth="3.5" strokeLinecap="round" />

                                  {/* Point nodes */}
                                  {coords.map((c, idx) => (
                                    <g key={idx} className="group/node">
                                      <circle cx={c.x} cy={c.y} r="5" fill="#fff" stroke="#ea580c" strokeWidth="3" className="hover:r-7 transition-all duration-150 cursor-pointer" />
                                      {/* Revenue text overlay */}
                                      <text x={c.x} y={c.y - 12} textAnchor="middle" fill="#9a3412" fontSize="9" fontWeight="bold" className="opacity-0 group-hover/node:opacity-100 transition-opacity bg-slate-900 pointer-events-none">
                                        {formatRupiah(c.revenue).replace("Rp", "")}
                                      </text>
                                      {/* X Axis Label */}
                                      <text x={c.x} y="235" textAnchor="middle" fill="#64748b" fontSize="9" fontWeight="500">
                                        {c.label}
                                      </text>
                                    </g>
                                  ))}
                                </>
                              );
                            })()}
                          </svg>
                        ) : (
                          <div className="flex items-center justify-center h-full text-sm text-slate-400">
                            Data transaksi tidak mencukupi untuk membuat grafik.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Produk Terlaris list */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between" id="dashboard-bestsellers-card">
                    <div>
                      <h3 className="text-base font-bold text-slate-800 font-display mb-6">Produk Terlaris</h3>
                      
                      <div className="space-y-4" id="bestsellers-list">
                        {stats?.bestSellers && stats.bestSellers.length > 0 ? (
                          stats.bestSellers.slice(0, 4).map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100/50">
                              <div className="flex items-center space-x-3">
                                <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs">
                                  {idx + 1}
                                </span>
                                <img 
                                  src={item.imageUrl} 
                                  alt={item.name} 
                                  className="w-10 h-10 rounded-xl object-cover border"
                                  referrerPolicy="no-referrer"
                                />
                                <div>
                                  <span className="block text-xs font-bold text-slate-800 truncate max-w-[120px]">{item.name}</span>
                                  <span className="text-[10px] text-slate-400 font-medium">Terjual {item.quantity} pack</span>
                                  </div>
                              </div>
                              <span className="text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-lg">
                                IDR {formatRupiah(products.find(p => p.id === item.id)?.price || 0).replace("Rp", "")}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-10 text-sm text-slate-400">
                            Belum ada produk terlaris.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Orders Overview */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden" id="dashboard-recent-orders">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-800 font-display">Pesanan Terbaru</h3>
                    <button
                      onClick={() => setActiveTab("pesanan")}
                      className="text-xs font-bold text-orange-500 hover:text-orange-600 inline-flex items-center cursor-pointer"
                    >
                      <span>Kelola Semua Pesanan</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-widest font-semibold border-b border-slate-100">
                          <th className="p-4 pl-6">No. Pesanan</th>
                          <th className="p-4">Tanggal</th>
                          <th className="p-4">Pemesan</th>
                          <th className="p-4">Total Transaksi</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 pr-6 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {orders.slice(0, 5).map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50/50">
                            <td className="p-4 pl-6 font-mono font-bold text-slate-700">{order.orderNumber}</td>
                            <td className="p-4 text-slate-500">
                              {new Date(order.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            </td>
                            <td className="p-4 font-semibold text-slate-800">{order.customerName}</td>
                            <td className="p-4 font-mono font-bold text-slate-700">{formatRupiah(order.totalAmount)}</td>
                            <td className="p-4">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                                order.status === "Selesai" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" :
                                order.status === "Diproses" ? "bg-orange-50 text-orange-600 border border-orange-200" :
                                order.status === "Menunggu Konfirmasi" ? "bg-amber-50 text-amber-600 border border-amber-200" :
                                order.status === "Menunggu Pembayaran" ? "bg-orange-50 text-orange-600 border border-orange-200" :
                                "bg-slate-100 text-slate-500 border border-slate-300"
                              }`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="p-4 pr-6 text-right space-x-2">
                              <button
                                onClick={() => setSelectedOrder(order)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
                                title="Lihat Detail"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handlePrintInvoice(order)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-orange-600 cursor-pointer"
                                title="Cetak Invoice"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: Manajemen Produk CRUD */}
        {activeTab === "produk" && (
          <div className="space-y-8" id="admin-products-view">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-display text-slate-800 sm:text-3xl">Manajemen Produk</h1>
                <p className="text-sm text-slate-500">Kelola katalog rasa, harga, foto, dan stok produk Otak-Otak.</p>
              </div>
              <button
                onClick={handleOpenAddProduct}
                className="inline-flex items-center space-x-2 px-5 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold shadow-md shadow-orange-100 hover:shadow-lg active:scale-95 transition-all cursor-pointer"
                id="add-product-btn"
              >
                <Plus className="w-5 h-5" />
                <span>Tambah Produk Baru</span>
              </button>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" id="admin-products-grid">
              {products.map((prod) => (
                <div key={prod.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col justify-between group">
                  {/* Image */}
                  <div className="relative aspect-[4/3] bg-slate-50 overflow-hidden w-full">
                    <img 
                      src={prod.imageUrl} 
                      alt={prod.name} 
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-3 left-3 flex flex-col gap-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 shadow-sm">
                        {prod.category}
                      </span>
                      {prod.bestSeller && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-sm flex items-center space-x-0.5">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Terlaris</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body details */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span>{prod.packSize}</span>
                        <span className={`font-bold ${prod.stock < 10 ? "text-rose-500" : "text-emerald-600"}`}>
                          Stok: {prod.stock}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-800 truncate">{prod.name}</h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{prod.description}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-50 flex items-center justify-between">
                      <span className="text-base font-extrabold text-slate-800 font-mono">
                        {formatRupiah(prod.price)}
                      </span>

                      <div className="flex space-x-1.5" id="product-action-btns">
                        <button
                          onClick={() => handleOpenEditProduct(prod)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-500 hover:text-orange-600 transition-colors cursor-pointer"
                          title="Edit Produk"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(prod.id)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Hapus Produk"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Manajemen Pesanan */}
        {activeTab === "pesanan" && (
          <div className="space-y-8" id="admin-orders-view">
            {/* Header */}
            <div>
              <h1 className="text-2xl font-bold font-display text-slate-800 sm:text-3xl">Manajemen Pesanan</h1>
              <p className="text-sm text-slate-500">Kelola status pembayaran, konfirmasi QRIS, dan pengiriman pesanan.</p>
            </div>

            {/* Filter buttons bar */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm w-max" id="orders-filter-bar">
              {["Semua", "Menunggu Pembayaran", "Menunggu Konfirmasi", "Diproses", "Selesai", "Dibatalkan"].map((status) => (
                <button
                  key={status}
                  onClick={() => setOrderFilter(status)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    orderFilter === status 
                      ? "bg-slate-900 text-white shadow-sm" 
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Orders Table list */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden" id="orders-full-table">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 text-xs uppercase tracking-widest font-semibold border-b border-slate-100">
                      <th className="p-4 pl-6">No. Pesanan</th>
                      <th className="p-4">Tanggal</th>
                      <th className="p-4">Pelanggan</th>
                      <th className="p-4">Daftar Produk</th>
                      <th className="p-4">Total Pembayaran</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredOrders.length > 0 ? (
                      filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50/50">
                          <td className="p-4 pl-6 font-mono font-bold text-slate-700">{order.orderNumber}</td>
                          <td className="p-4 text-slate-500">
                            {new Date(order.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td className="p-4">
                            <span className="block font-bold text-slate-800">{order.customerName}</span>
                            <span className="text-xs text-slate-400">{order.customerPhone || "-"}</span>
                          </td>
                          <td className="p-4 max-w-[200px] truncate text-slate-600">
                            {order.items.map(item => `${item.productName} (${item.quantity}x)`).join(", ")}
                          </td>
                          <td className="p-4 font-mono font-extrabold text-slate-800">{formatRupiah(order.totalAmount)}</td>
                          <td className="p-4">
                            {/* Fast Action / Normal status picker combo */}
                             <div className="relative inline-block text-left">
                              <select
                                value={order.status}
                                onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                                disabled={updatingOrderStatusId === order.id}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold border outline-none cursor-pointer ${
                                  order.status === "Selesai" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                                  order.status === "Diproses" ? "bg-orange-50 text-orange-600 border-orange-200" :
                                  order.status === "Menunggu Konfirmasi" ? "bg-amber-50 text-amber-600 border-amber-200" :
                                  order.status === "Menunggu Pembayaran" ? "bg-orange-50 text-orange-600 border-orange-200" :
                                  "bg-slate-100 text-slate-500 border-slate-300"
                                }`}
                              >
                                <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                                <option value="Menunggu Konfirmasi">Menunggu Konfirmasi</option>
                                <option value="Diproses">Diproses</option>
                                <option value="Selesai">Selesai</option>
                                <option value="Dibatalkan">Dibatalkan</option>
                              </select>
                            </div>
                          </td>
                          <td className="p-4 pr-6 text-right space-x-2">
                            {order.status === "Menunggu Konfirmasi" && (
                              <button
                                onClick={() => handleUpdateStatus(order.id, "Diproses")}
                                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-100 active:scale-95 transition-all cursor-pointer"
                                title="Konfirmasi Pembayaran QRIS"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Konfirmasi</span>
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedOrder(order)}
                              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer inline-block"
                              title="Lihat Detail"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="text-center py-20 text-slate-400">
                          Tidak ada transaksi yang cocok dengan filter "{orderFilter}".
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Pengaturan Website */}
        {activeTab === "pengaturan" && (
          <div className="space-y-8" id="admin-settings-view">
            {/* Header */}
            <div>
              <h1 className="text-2xl font-bold font-display text-slate-800 sm:text-3xl">Pengaturan Website</h1>
              <p className="text-sm text-slate-500">Ubah identitas toko, visual, nomor WhatsApp, alamat, dan info pembayaran QRIS.</p>
            </div>

            <form onSubmit={handleSettingsSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="settings-layout-grid">
              {/* Core branding and text inputs */}
              <div className="bg-white p-6 lg:p-8 rounded-3xl border border-slate-100 shadow-sm lg:col-span-2 space-y-6">
                <h3 className="text-base font-bold text-slate-800 font-display pb-3 border-b border-slate-100">Informasi Branding & Kontak</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Toko UMKM</label>
                    <input 
                      type="text" 
                      value={settingsForm.storeName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nomor WhatsApp Pembeli</label>
                    <input 
                      type="text" 
                      value={settingsForm.whatsappNumber}
                      onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                      placeholder="e.g. 0812-3456-7890"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Banner Title</label>
                    <input 
                      type="text" 
                      value={settingsForm.bannerTitle}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bannerTitle: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Banner Description</label>
                    <input 
                      type="text" 
                      value={settingsForm.bannerDescription}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bannerDescription: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alamat Usaha (Fisik)</label>
                    <textarea 
                      value={settingsForm.address}
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all h-20"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jam Operasional</label>
                    <textarea 
                      value={settingsForm.hours}
                      onChange={(e) => setSettingsForm({ ...settingsForm, hours: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all h-20"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Teks Hak Cipta Footer</label>
                  <input 
                    type="text" 
                    value={settingsForm.footerText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, footerText: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                    required
                  />
                </div>
              </div>

              {/* QRIS and Theme setup */}
              <div className="space-y-6">
                {/* QRIS Setup */}
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <h3 className="text-base font-bold text-slate-800 font-display pb-2 border-b border-slate-100">Metode Pembayaran QRIS</h3>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">NMID QRIS</label>
                    <input 
                      type="text" 
                      value={settingsForm.qrisNmid}
                      onChange={(e) => setSettingsForm({ ...settingsForm, qrisNmid: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all font-mono"
                      placeholder="NMID ID10..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Akun Merchant QRIS</label>
                    <input 
                      type="text" 
                      value={settingsForm.qrisName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, qrisName: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                      placeholder="e.g. ASHA FOODS A01"
                      required
                    />
                  </div>
                </div>

                {/* Theme Setup */}
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <h3 className="text-base font-bold text-slate-800 font-display pb-2 border-b border-slate-100">Skema & Tema Warna</h3>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilihan Gradasi Tema Utama</label>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      {/* Biru Cyan Option */}
                      <button
                        type="button"
                        onClick={() => setSettingsForm({
                          ...settingsForm,
                          primaryColor: "cyan",
                          gradientStart: "#38bdf8",
                          gradientEnd: "#0ea5e9",
                        })}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                          settingsForm.primaryColor === "cyan" 
                            ? "border-sky-500 bg-sky-50/50 ring-2 ring-sky-100" 
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex space-x-1.5 mb-2">
                          <span className="w-5 h-5 rounded-full bg-sky-400" />
                          <span className="w-5 h-5 rounded-full bg-cyan-500" />
                          <span className="w-5 h-5 rounded-full bg-white border" />
                        </div>
                        <span className="block text-xs font-bold text-slate-700">Biru - Cyan - Putih</span>
                        <span className="text-[10px] text-slate-400">Gaya Gen Z Segar</span>
                      </button>

                      {/* Orange Yellow Option */}
                      <button
                        type="button"
                        onClick={() => setSettingsForm({
                          ...settingsForm,
                          primaryColor: "orange",
                          gradientStart: "#fb923c",
                          gradientEnd: "#f97316",
                        })}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                          settingsForm.primaryColor === "orange" 
                            ? "border-orange-500 bg-orange-50/50 ring-2 ring-orange-100" 
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex space-x-1.5 mb-2">
                          <span className="w-5 h-5 rounded-full bg-orange-400" />
                          <span className="w-5 h-5 rounded-full bg-amber-500" />
                          <span className="w-5 h-5 rounded-full bg-white border" />
                        </div>
                        <span className="block text-xs font-bold text-slate-700">Orange - Kuning - Putih</span>
                        <span className="text-[10px] text-slate-400">Gaya Ceria Hangat</span>
                      </button>
                    </div>
                  </div>

                  {/* Submission and Success message */}
                  <div className="pt-4">
                    {settingsSuccess && (
                      <div className="mb-3 text-center p-3 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 text-xs font-semibold">
                        Pengaturan berhasil disimpan!
                      </div>
                    )}
                    <button
                      type="submit"
                      className="w-full py-3 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md shadow-orange-100 flex items-center justify-center space-x-2 cursor-pointer active:scale-95 transition-all"
                    >
                      <Save className="w-4 h-4" />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Tab 5: Keamanan Akun */}
        {activeTab === "akun" && (
          <div className="space-y-8" id="admin-account-view">
            {/* Header */}
            <div>
              <h1 className="text-2xl font-bold font-display text-slate-800 sm:text-3xl">Keamanan Akun</h1>
              <p className="text-sm text-slate-500">Ubah password administrator untuk mencegah akses tidak sah.</p>
            </div>

            <div className="bg-white p-6 lg:p-8 rounded-3xl border border-slate-100 shadow-sm max-w-xl">
              <h3 className="text-base font-bold text-slate-800 font-display pb-3 border-b border-slate-100 flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-orange-500" />
                <span>Ganti Password Admin</span>
              </h3>

              <form onSubmit={handlePasswordSubmit} className="space-y-5 mt-6" id="admin-password-form">
                {accountError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold">
                    {accountError}
                  </div>
                )}
                {accountSuccess && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 text-xs font-semibold">
                    {accountSuccess}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password Lama</label>
                  <input 
                    type="password" 
                    value={accountForm.oldPassword}
                    onChange={(e) => setAccountForm({ ...accountForm, oldPassword: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password Baru</label>
                  <input 
                    type="password" 
                    value={accountForm.newPassword}
                    onChange={(e) => setAccountForm({ ...accountForm, newPassword: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Konfirmasi Password Baru</label>
                  <input 
                    type="password" 
                    value={accountForm.confirmPassword}
                    onChange={(e) => setAccountForm({ ...accountForm, confirmPassword: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md shadow-slate-100 flex items-center justify-center space-x-2 cursor-pointer active:scale-95 transition-all"
                  >
                    <span>Ubah Password Admin</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* MODAL 1: ADD / EDIT PRODUCT */}
      {productFormOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="product-modal">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-2xl border border-slate-100 overflow-hidden relative">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 font-display">
                {editingProduct ? "Ubah Data Produk" : "Tambah Produk Baru"}
              </h3>
              <button 
                onClick={() => setProductFormOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleProductSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nama Produk</label>
                  <input 
                    type="text" 
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kategori</label>
                  <select 
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm"
                  >
                    <option value="Original">Original</option>
                    <option value="Pedas">Pedas</option>
                    <option value="Keju">Keju</option>
                    <option value="Jumbo">Jumbo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Harga (Rp)</label>
                  <input 
                    type="number" 
                    value={productForm.price || ""}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Stok</label>
                  <input 
                    type="number" 
                    value={productForm.stock || "0"}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kemasan (Isi)</label>
                  <input 
                    type="text" 
                    value={productForm.packSize}
                    onChange={(e) => setProductForm({ ...productForm, packSize: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm"
                    placeholder="e.g. Isi 20 pcs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Deskripsi Produk</label>
                <textarea 
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm h-20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Preseeded image select */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Foto Produk Pre-seeded</label>
                  <div className="grid grid-cols-4 gap-2">
                    {predefinedImages.map((img) => (
                      <button
                        key={img.name}
                        type="button"
                        onClick={() => setProductForm({ ...productForm, imageUrl: img.url })}
                        className={`p-1 rounded-lg border-2 transition-all relative aspect-square overflow-hidden cursor-pointer ${
                          productForm.imageUrl === img.url ? "border-orange-500 ring-2 ring-orange-100" : "border-slate-100 hover:border-slate-200"
                        }`}
                        title={img.name}
                      >
                        <img src={img.url} className="object-cover w-full h-full rounded" />
                        {productForm.imageUrl === img.url && (
                          <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-orange-500 text-white text-[9px] font-bold flex items-center justify-center">
                            ✓
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Image URL */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Atau URL Foto Kustom</label>
                  <input 
                    type="text" 
                    value={productForm.imageUrl}
                    onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm"
                    placeholder="https://images.unsplash.com/..."
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Rekomendasi rasio gambar 4:3</span>
                </div>
              </div>

              {/* Status checkboxes */}
              <div className="flex items-center space-x-6 pt-2">
                <label className="inline-flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={productForm.bestSeller}
                    onChange={(e) => setProductForm({ ...productForm, bestSeller: e.target.checked })}
                    className="rounded text-orange-500 focus:ring-orange-200 cursor-pointer"
                  />
                  <span className="font-semibold">Tandai Produk Terlaris</span>
                </label>

                <label className="inline-flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={productForm.newest}
                    onChange={(e) => setProductForm({ ...productForm, newest: e.target.checked })}
                    className="rounded text-orange-500 focus:ring-orange-200 cursor-pointer"
                  />
                  <span className="font-semibold">Tandai Produk Terbaru</span>
                </label>
              </div>

               {/* Footer submission */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setProductFormOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-500 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold shadow-md shadow-orange-100 cursor-pointer"
                >
                  {editingProduct ? "Simpan Perubahan" : "Tambah Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ORDER DETAILS / CONFIRMATION */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="order-detail-modal">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-xl border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-orange-500 font-mono tracking-widest font-semibold block">DETAIL TRANSAKSI</span>
                <h3 className="text-lg font-bold text-slate-800 font-mono inline-block">
                  {selectedOrder.orderNumber}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Details */}
            <div className="p-6 space-y-6">
              {/* Customer Profile info */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider">Nama Pemesan</span>
                  <span className="text-sm font-bold text-slate-800">{selectedOrder.customerName}</span>
                </div>
                <div>
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider">No. HP / WhatsApp</span>
                  <span className="text-sm font-bold text-slate-800">{selectedOrder.customerPhone || "-"}</span>
                </div>
                <div className="col-span-2">
                  <span className="block text-slate-400 font-semibold uppercase tracking-wider">Catatan Tambahan</span>
                  <span className="text-sm text-slate-700 leading-relaxed block bg-slate-50 p-2.5 rounded-xl mt-1 border border-slate-100/50">
                    {selectedOrder.notes || "(Tidak ada catatan)"}
                  </span>
                </div>
              </div>

              {/* Order Items Table summary */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Daftar Produk yang Dipesan</span>
                <div className="border border-slate-100 rounded-2xl overflow-hidden divide-y divide-slate-100">
                  {selectedOrder.items.map((item) => (
                    <div key={item.productId} className="flex items-center justify-between p-3 bg-slate-50/50">
                      <div>
                        <span className="block text-xs font-bold text-slate-800">{item.productName}</span>
                        <span className="text-[10px] text-slate-400">
                          {formatRupiah(item.price)} x {item.quantity}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-700 font-mono">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Breakdown cost totals */}
              <div className="bg-slate-50 p-4 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Subtotal Produk</span>
                  <span className="font-bold text-slate-700 font-mono">{formatRupiah(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.shippingDiscount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">Potongan Ongkir</span>
                    <span className="font-bold text-rose-500 font-mono">-{formatRupiah(selectedOrder.shippingDiscount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                  <span className="text-slate-800 font-extrabold">Total Pembayaran</span>
                  <span className="font-extrabold text-orange-600 font-mono text-base">{formatRupiah(selectedOrder.totalAmount)}</span>
                </div>
              </div>

              {/* Status Update picker */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-400 font-semibold">UBAH STATUS:</span>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) => handleUpdateStatus(selectedOrder.id, e.target.value)}
                    disabled={updatingOrderStatusId === selectedOrder.id}
                    className={`px-3 py-1 rounded-full text-xs font-bold outline-none border cursor-pointer ${
                      selectedOrder.status === "Selesai" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                      selectedOrder.status === "Diproses" ? "bg-orange-50 text-orange-600 border-orange-200" :
                      selectedOrder.status === "Menunggu Konfirmasi" ? "bg-amber-50 text-amber-600 border-amber-200" :
                      selectedOrder.status === "Menunggu Pembayaran" ? "bg-orange-50 text-orange-600 border-orange-200" :
                      "bg-slate-100 text-slate-500 border-slate-300"
                    }`}
                  >
                    <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                    <option value="Menunggu Konfirmasi">Menunggu Konfirmasi</option>
                    <option value="Diproses">Diproses</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Dibatalkan">Dibatalkan</option>
                  </select>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => handlePrintInvoice(selectedOrder)}
                    className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer active:scale-95 transition-all"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Invoice</span>
                  </button>
                  {selectedOrder.status === "Menunggu Konfirmasi" && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "Diproses")}
                      className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-100 cursor-pointer active:scale-95 transition-all"
                    >
                      <Check className="w-4 h-4" />
                      <span>Konfirmasi Pembayaran</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
