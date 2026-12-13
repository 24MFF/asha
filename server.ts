import express from "express";
import path from "path";
import bcrypt from "bcryptjs";
import { db, Product, Order, Settings } from "./server/db";
import { createServer as createViteServer } from "vite";

// Simple custom auth middleware
const authenticateToken = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ error: "Akses ditolak, token tidak ditemukan" });
    return;
  }

  if (token === "mock-admin-token-asha-foods-2026") {
    next();
  } else {
    res.status(403).json({ error: "Token tidak valid" });
  }
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing
  app.use(express.json());

  // API - Auth routes
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Username dan password wajib diisi" });
      return;
    }

    const users = db.getUsers();
    const user = users.find(u => u.username === username.toLowerCase());

    if (!user) {
      res.status(401).json({ error: "Username atau password salah" });
      return;
    }

    const validPassword = bcrypt.compareSync(password, user.passwordHash);
    if (!validPassword) {
      res.status(401).json({ error: "Username atau password salah" });
      return;
    }

    // Return mock token
    res.json({
      token: "mock-admin-token-asha-foods-2026",
      user: { id: user.id, username: user.username }
    });
  });

  app.post("/api/auth/change-password", authenticateToken, (req, res) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      res.status(400).json({ error: "Password lama dan baru wajib diisi" });
      return;
    }

    const admin = db.getUsers()[0];
    const validPassword = bcrypt.compareSync(oldPassword, admin.passwordHash);

    if (!validPassword) {
      res.status(400).json({ error: "Password lama salah" });
      return;
    }

    const salt = bcrypt.genSaltSync(10);
    const newHash = bcrypt.hashSync(newPassword, salt);
    
    db.updateUserPassword(admin.id, newHash);
    res.json({ success: true, message: "Password berhasil diubah" });
  });

  // API - Product routes
  app.get("/api/products", (req, res) => {
    res.json(db.getProducts());
  });

  app.post("/api/products", authenticateToken, (req, res) => {
    const { name, description, price, category, stock, imageUrl, bestSeller, newest, packSize } = req.body;

    if (!name || !price || !category) {
      res.status(400).json({ error: "Nama, harga, dan kategori wajib diisi" });
      return;
    }

    const newProd = db.createProduct({
      name,
      description: description || "",
      price: Number(price),
      category,
      stock: stock !== undefined ? Number(stock) : 0,
      imageUrl: imageUrl || "/src/assets/images/otak_otak_original_1782794199733.jpg",
      bestSeller: !!bestSeller,
      newest: !!newest,
      packSize: packSize || "Isi 20 pcs",
    });

    res.status(201).json(newProd);
  });

  app.put("/api/products/:id", authenticateToken, (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    const updated = db.updateProduct(id, updateData);
    if (!updated) {
      res.status(404).json({ error: "Produk tidak ditemukan" });
      return;
    }

    res.json(updated);
  });

  app.delete("/api/products/:id", authenticateToken, (req, res) => {
    const { id } = req.params;
    const deleted = db.deleteProduct(id);

    if (!deleted) {
      res.status(404).json({ error: "Produk tidak ditemukan" });
      return;
    }

    res.json({ success: true, message: "Produk berhasil dihapus" });
  });

  // API - Order routes
  app.get("/api/orders", (req, res) => {
    // Both buyers and admin can read orders, but normally admin reads all.
    // For general public, they can see specific order.
    // Let's allow public get all but filter or just allow.
    res.json(db.getOrders());
  });

  app.get("/api/orders/:id", (req, res) => {
    const order = db.getOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: "Pesanan tidak ditemukan" });
      return;
    }
    res.json(order);
  });

  app.post("/api/orders", (req, res) => {
    const { customerName, customerPhone, notes, items, subtotal, shippingDiscount, totalAmount } = req.body;

    if (!customerName || !items || !items.length) {
      res.status(400).json({ error: "Nama pemesan dan daftar item pesanan wajib diisi" });
      return;
    }

    const newOrder = db.createOrder({
      customerName,
      customerPhone: customerPhone || "",
      notes: notes || "",
      items,
      subtotal: Number(subtotal),
      shippingDiscount: Number(shippingDiscount || 0),
      totalAmount: Number(totalAmount),
      status: "Menunggu Pembayaran",
    });

    res.status(201).json(newOrder);
  });

  app.put("/api/orders/:id/status", authenticateToken, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["Menunggu Pembayaran", "Menunggu Konfirmasi", "Diproses", "Selesai", "Dibatalkan"];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: "Status pesanan tidak valid" });
      return;
    }

    const updated = db.updateOrderStatus(id, status);
    if (!updated) {
      res.status(404).json({ error: "Pesanan tidak ditemukan" });
      return;
    }

    res.json(updated);
  });

  // API - Settings routes
  app.get("/api/settings", (req, res) => {
    res.json(db.getSettings());
  });

  app.put("/api/settings", authenticateToken, (req, res) => {
    const updated = db.updateSettings(req.body);
    res.json(updated);
  });

  // API - Reports & Admin Summary
  app.get("/api/reports", authenticateToken, (req, res) => {
    const orders = db.getOrders();
    const products = db.getProducts();

    // Today's boundaries
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todayOrders = orders.filter(o => new Date(o.createdAt) >= startOfToday && o.status !== "Dibatalkan");
    const completedOrders = orders.filter(o => o.status === "Selesai");

    const totalSalesToday = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const orderCountToday = todayOrders.length;

    // Monthly boundaries
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyOrders = orders.filter(o => new Date(o.createdAt) >= startOfMonth && o.status !== "Dibatalkan");
    const revenueThisMonth = monthlyOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    // Calculate total product packs sold
    let totalPacksSold = 0;
    const productSalesMap: Record<string, { name: string; quantity: number; imageUrl: string }> = {};

    orders.forEach(o => {
      if (o.status !== "Dibatalkan") {
        o.items.forEach(item => {
          totalPacksSold += item.quantity;
          if (!productSalesMap[item.productId]) {
            const prod = products.find(p => p.id === item.productId);
            productSalesMap[item.productId] = {
              name: item.productName,
              quantity: 0,
              imageUrl: prod?.imageUrl || ""
            };
          }
          productSalesMap[item.productId].quantity += item.quantity;
        });
      }
    });

    const bestSellers = Object.entries(productSalesMap)
      .map(([id, info]) => ({ id, ...info }))
      .sort((a, b) => b.quantity - a.quantity);

    // Dynamic 7 days chart data
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      
      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23, 59, 59, 999);

      const dayOrders = orders.filter(o => {
        const oDate = new Date(o.createdAt);
        return oDate >= dayStart && oDate <= dayEnd && o.status !== "Dibatalkan";
      });

      const dayRevenue = dayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      chartData.push({
        date: dateString,
        revenue: dayRevenue,
      });
    }

    res.json({
      todaySales: totalSalesToday,
      todayOrdersCount: orderCountToday,
      totalPacksSold,
      monthlyRevenue: revenueThisMonth,
      bestSellers,
      chartData,
    });
  });

  // Vite development middleware or Production static files serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
