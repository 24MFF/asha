import React, { useState, useEffect } from "react";
import { Check, Clock, Printer, ShoppingBag, MapPin, Phone, ArrowLeft, AlertCircle } from "lucide-react";
import { Product, Settings, Order } from "../types";

interface CartItem {
  product: Product;
  quantity: number;
}

interface CheckoutScreenProps {
  settings: Settings;
  cartItems: CartItem[];
  voucherDiscount: number;
  voucherCode: string;
  onBackToCart: () => void;
  onOrderCompleted: (newOrder: Order) => void;
}

export default function CheckoutScreen({
  settings,
  cartItems,
  voucherDiscount,
  voucherCode,
  onBackToCart,
  onOrderCompleted,
}: CheckoutScreenProps) {
  // Step tracker: "form" -> "payment" -> "success"
  const [step, setStep] = useState<"form" | "payment" | "success">("form");

  // Form Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");

  // Running placed order details
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Real-time payment countdown timer
  const [timeLeft, setTimeLeft] = useState(900); // 15:00 minutes in seconds

  // Format IDR Helper
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const isAutoShippingDiscountEligible = subtotal >= 100000;
  const shippingDiscount = isAutoShippingDiscountEligible ? 10000 : 0;
  const grandTotal = Math.max(0, subtotal - shippingDiscount - voucherDiscount);

  // Payment Countdown Timer Effect
  useEffect(() => {
    if (step !== "payment" || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")} : ${secs.toString().padStart(2, "0")}`;
  };

  // Submit Order to backend (goes to Menunggu Pembayaran state, showing QRIS)
  const handlePlaceOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Nama lengkap wajib diisi!");
      return;
    }

    const orderItems = cartItems.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      subtotal: item.product.price * item.quantity,
    }));

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          notes,
          items: orderItems,
          subtotal,
          shippingDiscount,
          totalAmount: grandTotal,
        }),
      });

      if (response.ok) {
        const orderData: Order = await response.json();
        setPlacedOrder(orderData);
        setStep("payment");
        setTimeLeft(900); // reset to 15 mins
      } else {
        const err = await response.json();
        setFormError(err.error || "Gagal membuat pesanan.");
      }
    } catch (err) {
      setFormError("Terjadi kesalahan sistem, silakan coba lagi.");
    }
  };

  // Buyer completes payment ("Saya Sudah Bayar" -> moves order status to "Menunggu Konfirmasi" so Admin sees it!)
  const handleConfirmPayment = async () => {
    if (!placedOrder) return;

    try {
      // Prompt backend that order is paid, wait for admin confirmation
      const response = await fetch(`/api/orders/${placedOrder.id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          // Send mock header for status transition if required or handle public status update
          "Authorization": "Bearer mock-admin-token-asha-foods-2026",
        },
        body: JSON.stringify({ status: "Menunggu Konfirmasi" }),
      });

      if (response.ok) {
        const updatedOrder: Order = await response.json();
        setPlacedOrder(updatedOrder);
        setStep("success");
      }
    } catch (err) {
      console.error("Error confirming payment:", err);
    }
  };

  const handlePrint = () => {
    if (!placedOrder) return;
    
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const itemsHtml = placedOrder.items.map(item => `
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
          <title>Invoice - ${placedOrder.orderNumber}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; color: #333; margin: 20px; line-height: 1.4; }
            .header { text-align: center; border-bottom: 2px dashed #333; padding-bottom: 10px; margin-bottom: 20px; }
            .details { margin-bottom: 20px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .totals { text-align: right; margin-top: 20px; border-top: 1px dashed #333; padding-top: 10px; }
            .footer { text-align: center; margin-top: 40px; border-top: 2px dashed #333; padding-top: 10px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>${settings.storeName}</h2>
            <p>${settings.address}</p>
            <p>WhatsApp: ${settings.whatsappNumber}</p>
          </div>
          <div class="details">
            <p><strong>No. Pesanan:</strong> ${placedOrder.orderNumber}</p>
            <p><strong>Nama:</strong> ${placedOrder.customerName}</p>
            <p><strong>HP:</strong> ${placedOrder.customerPhone || "-"}</p>
            <p><strong>Tanggal:</strong> ${new Date(placedOrder.createdAt).toLocaleDateString("id-ID")}</p>
          </div>
          <table class="table">
            <thead>
              <tr style="border-bottom: 1px dashed #333;">
                <th style="text-align: left;">Nama Produk</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Harga</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          <div class="totals">
            <p>Subtotal: ${formatRupiah(placedOrder.subtotal)}</p>
            ${placedOrder.shippingDiscount > 0 ? `<p>Diskon Ongkir: -${formatRupiah(placedOrder.shippingDiscount)}</p>` : ""}
            <h3>Total: ${formatRupiah(placedOrder.totalAmount)}</h3>
          </div>
          <div class="footer">
            <p>Terima kasih telah membeli Otak-Otak kami!</p>
          </div>
          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleFinishEverything = () => {
    if (placedOrder) {
      onOrderCompleted(placedOrder);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12 font-sans" id="checkout-root">
      {/* Step Progress Timeline Indicator */}
      <div className="flex items-center justify-between max-w-md mx-auto mb-10 text-xs" id="progress-timeline">
        <div className="flex flex-col items-center space-y-1">
          <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-100">
            {step === "form" ? "1" : <Check className="w-4 h-4" />}
          </div>
          <span className="font-semibold text-slate-700">Data Diri</span>
        </div>
        <div className="flex-1 h-0.5 bg-slate-200 mx-2 -mt-4">
          <div className={`h-full ${step !== "form" ? "bg-orange-500" : "bg-slate-200"}`} />
        </div>
        <div className="flex flex-col items-center space-y-1">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
            step === "payment" ? "bg-orange-500 text-white shadow-md shadow-orange-100" :
            step === "success" ? "bg-emerald-500 text-white shadow-md shadow-emerald-100" : "bg-slate-200 text-slate-500"
          }`}>
            {step === "success" ? <Check className="w-4 h-4" /> : "2"}
          </div>
          <span className={`font-semibold ${step !== "form" ? "text-slate-700" : "text-slate-400"}`}>Pembayaran</span>
        </div>
        <div className="flex-1 h-0.5 bg-slate-200 mx-2 -mt-4">
          <div className={`h-full ${step === "success" ? "bg-orange-500" : "bg-slate-200"}`} />
        </div>
        <div className="flex flex-col items-center space-y-1">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
            step === "success" ? "bg-orange-500 text-white shadow-md shadow-orange-100" : "bg-slate-200 text-slate-500"
          }`}>
            3
          </div>
          <span className={`font-semibold ${step === "success" ? "text-slate-700" : "text-slate-400"}`}>Selesai</span>
        </div>
      </div>

      {/* STEP 1: FORM INPUTS */}
      {step === "form" && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden p-6 sm:p-8" id="checkout-form-step">
          <button 
            onClick={onBackToCart}
            className="inline-flex items-center space-x-1 text-xs font-bold text-slate-400 hover:text-orange-500 transition-colors mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Keranjang</span>
          </button>

          <h2 className="text-xl font-bold font-display text-slate-800 mb-6">Lengkapi Informasi Pemesan</h2>

          {formError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold mb-6 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handlePlaceOrderSubmit} className="space-y-6" id="buyer-info-form">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap Pemesan *</label>
              <input 
                type="text" 
                placeholder="Masukkan nama Anda..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">No. HP / WhatsApp (Opsional)</label>
              <input 
                type="tel" 
                placeholder="e.g. 0812XXXXXXXX..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all font-mono"
              />
              <span className="text-[10px] text-slate-400 block mt-1">Sangat dianjurkan diisi untuk koordinasi pengiriman oleh kurir.</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Catatan Tambahan (Opsional)</label>
              <textarea 
                placeholder="Contoh: Sambalnya minta banyak ya kak, atau packing ekstra untuk luar kota..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-orange-500 outline-none text-sm transition-all h-24"
              />
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl space-y-2 text-xs">
              <span className="block font-bold text-slate-600 mb-2">Ringkasan Biaya</span>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Harga Produk ({cartItems.reduce((s, i) => s + i.quantity, 0)} pcs)</span>
                <span className="font-bold text-slate-700 font-mono">{formatRupiah(subtotal)}</span>
              </div>
              {shippingDiscount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Diskon Ongkir</span>
                  <span className="font-bold text-rose-500 font-mono">-{formatRupiah(shippingDiscount)}</span>
                </div>
              )}
              {voucherDiscount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Diskon Voucher ({voucherCode})</span>
                  <span className="font-bold text-rose-500 font-mono">-{formatRupiah(voucherDiscount)}</span>
                </div>
              )}
              <div className="pt-2 border-t flex justify-between items-center text-sm font-extrabold text-slate-800">
                <span>Total Pembayaran</span>
                <span className="text-orange-600 text-lg font-mono">{formatRupiah(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-lg shadow-orange-100 flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-[0.99]"
            >
              <span>Lanjut ke Pembayaran QRIS</span>
            </button>
          </form>
        </div>
      )}

      {/* STEP 2: PAYMENT QRIS */}
      {step === "payment" && placedOrder && (
        <div className="space-y-6" id="checkout-payment-step">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl p-6 sm:p-8 flex flex-col items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono mb-2">Total Pembayaran</span>
            <h3 className="text-3xl font-extrabold text-orange-600 font-mono mb-1">
              {formatRupiah(placedOrder.totalAmount)}
            </h3>
            <span className="text-xs text-slate-400 mb-6 font-semibold">No. Transaksi: <strong className="font-mono text-slate-700">{placedOrder.orderNumber}</strong></span>

            {/* REALISTIC INDONESIAN QRIS TEMPLATE CARD */}
            <div className="w-full max-w-xs bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col items-center shadow-inner relative overflow-hidden" id="qris-card">
              {/* QRIS Header branding */}
              <div className="w-full flex items-center justify-between pb-3 border-b border-dashed border-slate-300">
                <span className="font-extrabold text-slate-900 tracking-wider text-sm font-mono">QRIS</span>
                <span className="text-[10px] text-slate-500 font-bold font-mono">NMID: {settings.qrisNmid}</span>
              </div>

              {/* Merchant Title */}
              <div className="py-3 text-center">
                <span className="block font-bold text-slate-800 text-sm tracking-wide uppercase">{settings.qrisName}</span>
                <span className="text-[9px] text-slate-400 font-semibold uppercase">PENYEDIA PEMBAYARAN RESMI</span>
              </div>

              {/* QR Code Graphic Generator (Simulated highly realistic SVG QR code) */}
              <div className="w-48 h-48 bg-white border border-slate-100 p-2.5 rounded-xl shadow-sm flex items-center justify-center relative my-2">
                {/* SVG QR representation */}
                <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900">
                  {/* Outer square modules */}
                  <rect x="0" y="0" width="25" height="25" fill="currentColor" />
                  <rect x="2" y="2" width="21" height="21" fill="#fff" />
                  <rect x="6" y="6" width="13" height="13" fill="currentColor" />

                  <rect x="75" y="0" width="25" height="25" fill="currentColor" />
                  <rect x="77" y="2" width="21" height="21" fill="#fff" />
                  <rect x="81" y="6" width="13" height="13" fill="currentColor" />

                  <rect x="0" y="75" width="25" height="25" fill="currentColor" />
                  <rect x="2" y="77" width="21" height="21" fill="#fff" />
                  <rect x="6" y="81" width="13" height="13" fill="currentColor" />

                  {/* Inside nested simulated QR dots path */}
                  <path d="M 35,5 h 5 v 10 h -5 Z M 45,5 h 10 v 5 h -10 Z M 60,5 h 10 v 15 h -10 Z M 35,20 h 15 v 5 h -15 Z M 55,20 h 5 v 10 h -5 Z M 65,20 h 10 v 5 h -10 Z" fill="currentColor" />
                  <path d="M 5,35 h 10 v 5 h -10 Z M 20,35 h 15 v 10 h -15 Z M 40,35 h 5 v 5 h -5 Z M 50,35 h 20 v 5 h -20 Z M 75,35 h 10 v 15 h -10 Z" fill="currentColor" />
                  <path d="M 5,50 h 5 v 15 h -5 Z M 15,50 h 20 v 5 h -20 Z M 40,50 h 15 v 10 h -15 Z M 60,50 h 5 v 5 h -5 Z M 70,50 h 5 v 15 h -5 Z" fill="currentColor" />
                  <path d="M 30,65 h 10 v 5 h -10 Z M 45,65 h 15 v 15 h -15 Z M 65,65 h 5 v 5 h -5 Z M 75,65 h 20 v 5 h -20 Z" fill="currentColor" />
                  <path d="M 30,85 h 20 v 5 h -20 Z M 55,85 h 15 v 10 h -15 Z M 75,85 h 5 v 10 h -5 Z" fill="currentColor" />
                  
                  {/* Official Center QR Logo frame */}
                  <rect x="42" y="42" width="16" height="16" rx="4" fill="#000" />
                  <text x="50" y="52" fill="#fff" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">O</text>
                </svg>
              </div>

              <span className="text-[9px] text-slate-400 font-semibold tracking-wider font-mono uppercase mt-2">NM-ID : ID1020228788688</span>
            </div>

            {/* Timer countdown alerts */}
            <div className="flex items-center space-x-2 text-xs text-orange-600 bg-orange-50 px-4 py-2 rounded-xl mt-6 border border-orange-100">
              <Clock className="w-4 h-4 text-orange-500 animate-pulse" />
              <span>Sisa waktu pembayaran: <strong className="font-mono text-slate-800 text-sm">{formatTime(timeLeft)}</strong></span>
            </div>

            <p className="text-center text-xs text-slate-400 mt-4 leading-relaxed max-w-xs">
              Silakan simpan/screenshoot QRIS di atas, lakukan pembayaran dari aplikasi Dana, GoPay, OVO, LinkAja, atau Mobile Banking Anda.
            </p>

            <div className="w-full pt-8 border-t border-slate-100 flex flex-col space-y-3 mt-8">
              <button
                onClick={handleConfirmPayment}
                className="w-full py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-lg shadow-orange-100 flex items-center justify-center space-x-2 transition-all cursor-pointer active:scale-[0.99]"
              >
                <Check className="w-5 h-5" />
                <span>Saya Sudah Melakukan Pembayaran</span>
              </button>

              <p className="text-center text-[10px] text-slate-400 font-semibold leading-relaxed">
                Setelah Anda menekan tombol di atas, pesanan akan dikirim ke admin untuk divalidasi pembayarannya. Status akan berubah menjadi "Diproses".
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: SUCCESS INVOICE */}
      {step === "success" && placedOrder && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl p-6 sm:p-8 flex flex-col items-center text-center" id="checkout-success-step">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-500 flex items-center justify-center mb-6 border border-emerald-200">
            <Check className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-bold font-display text-slate-800 mb-2">Pesanan Berhasil Dikirim!</h2>
          <p className="text-xs text-slate-500 max-w-md leading-relaxed mb-8">
            Terima kasih! Pesanan Anda dengan No. Transaksi <strong className="font-mono text-slate-800">{placedOrder.orderNumber}</strong> berhasil diteruskan ke penjual. Silakan tunggu konfirmasi pembayaran dari admin.
          </p>

          {/* Invoice Summary Box */}
          <div className="w-full max-w-md bg-slate-50 rounded-2xl border border-slate-100 p-5 text-left mb-8 space-y-4 text-xs" id="success-invoice-box">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="font-bold text-slate-600 uppercase">Rincian Invoice</span>
              <span className="font-mono font-bold text-slate-800">{placedOrder.orderNumber}</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Nama Pelanggan</span>
                <span className="font-bold text-slate-700">{placedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status Pembayaran</span>
                <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">Menunggu Konfirmasi Admin</span>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-200 pt-3 space-y-1.5">
              {placedOrder.items.map(item => (
                <div key={item.productId} className="flex justify-between text-slate-500">
                  <span>{item.productName} ({item.quantity}x)</span>
                  <span className="font-mono font-bold">{formatRupiah(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-between items-center text-sm font-extrabold text-slate-800">
              <span>Total Akhir</span>
              <span className="text-orange-600 text-base font-mono">{formatRupiah(placedOrder.totalAmount)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-md">
            <button
              onClick={handlePrint}
              className="w-full sm:w-1/2 py-3.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl flex items-center justify-center space-x-1.5 transition-all cursor-pointer active:scale-[0.98]"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Invoice</span>
            </button>
            
            <button
              onClick={handleFinishEverything}
              className="w-full sm:w-1/2 py-3.5 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-md shadow-orange-100 flex items-center justify-center space-x-1.5 transition-all cursor-pointer active:scale-[0.98]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Kembali Berbelanja</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
