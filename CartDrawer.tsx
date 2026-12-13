import React, { useState } from "react";
import { X, Trash2, Minus, Plus, ShoppingCart, Percent, HelpCircle } from "lucide-react";
import { Product } from "../types";

interface CartItem {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onAdd: (prod: Product) => void;
  onRemove: (prod: Product) => void;
  onClearItem: (prod: Product) => void;
  onCheckout: (voucherDiscount: number, voucherCode: string) => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onAdd,
  onRemove,
  onClearItem,
  onCheckout,
}: CartDrawerProps) {
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(null);
  const [voucherError, setVoucherError] = useState("");

  if (!isOpen) return null;

  // Format IDR helper
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  // Automatic Shipping Discount: Rp10.000 for orders >= Rp100.000
  const isAutoShippingDiscountEligible = subtotal >= 100000;
  const shippingDiscount = isAutoShippingDiscountEligible ? 10000 : 0;

  // Voucher validation code
  const handleApplyVoucher = () => {
    setVoucherError("");
    const code = voucherInput.trim().toUpperCase();

    if (!code) {
      setVoucherError("Masukkan kode voucher terlebih dahulu!");
      return;
    }

    if (code === "ASHA2026") {
      setAppliedVoucher({ code, discount: 15000 });
      setVoucherInput("");
    } else if (code === "DISKON10") {
      const discountVal = Math.floor(subtotal * 0.1);
      setAppliedVoucher({ code, discount: discountVal });
      setVoucherInput("");
    } else if (code === "ONGBEK") {
      setAppliedVoucher({ code, discount: 10000 });
      setVoucherInput("");
    } else {
      setVoucherError("Kode voucher tidak valid!");
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
  };

  const finalVoucherDiscount = appliedVoucher ? appliedVoucher.discount : 0;
  const grandTotal = Math.max(0, subtotal - shippingDiscount - finalVoucherDiscount);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans" id="cart-drawer-overlay">
      {/* Dark backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer content */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10" id="cart-drawer-container">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col h-full border-l border-slate-100" id="cart-drawer-body">
          {/* Drawer Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShoppingCart className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-bold font-display text-slate-800">Keranjang Belanja</h2>
              {cartItems.length > 0 && (
                <span className="bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </div>
            <button 
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-50 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body - Cart items list */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6" id="cart-drawer-items-list">
            {cartItems.length > 0 ? (
              <div className="space-y-4">
                {cartItems.map((item) => (
                  <div 
                    key={item.product.id} 
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100/50 group hover:bg-white hover:border-slate-200 hover:shadow-sm transition-all duration-300"
                  >
                    <div className="flex items-center space-x-3.5">
                      {/* Product Thumbnail */}
                      <img 
                        src={item.product.imageUrl} 
                        alt={item.product.name} 
                        className="w-12 h-12 rounded-xl object-cover border border-slate-100"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 truncate max-w-[150px]">
                          {item.product.name}
                        </h4>
                        <span className="block text-[10px] text-slate-400 font-medium">
                          {formatRupiah(item.product.price)} / pack
                        </span>
                        <span className="block text-[10px] text-orange-600 font-extrabold font-mono mt-0.5">
                          {formatRupiah(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>

                    {/* Quantity Selector and Delete btn */}
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center bg-white border border-slate-200 rounded-full p-0.5">
                        <button
                          onClick={() => onRemove(item.product)}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold text-slate-700 min-w-[15px] text-center font-mono">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onAdd(item.product)}
                          disabled={item.quantity >= item.product.stock}
                          className="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onClearItem(item.product)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Hapus Produk"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-3" id="cart-empty-view">
                <div className="p-4 rounded-full bg-slate-50 border border-slate-100 text-slate-300">
                  <ShoppingCart className="w-10 h-10" />
                </div>
                <h3 className="text-sm font-bold text-slate-700 font-display">Keranjang Kosong</h3>
                <p className="text-xs text-slate-400 text-center max-w-[200px]">
                  Silakan jelajahi menu lezat kami dan tambahkan Otak-Otak favorit Anda!
                </p>
              </div>
            )}
          </div>

          {/* Drawer Footer - Totals & Voucher */}
          {cartItems.length > 0 && (
            <div className="p-6 border-t border-slate-100 space-y-5 bg-slate-50/50" id="cart-drawer-footer">
              {/* Promo Banner Discount */}
              {isAutoShippingDiscountEligible ? (
                <div className="p-3 bg-orange-50 border border-orange-100 rounded-2xl flex items-center space-x-2.5 text-xs text-orange-700 font-semibold shadow-sm animate-pulse">
                  <span className="p-1 rounded-full bg-orange-500 text-white">🚚</span>
                  <span>Diskon Ongkir Rp10.000 Terpasang Otomatis!</span>
                </div>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl flex items-center space-x-2 text-xs text-amber-700 font-medium">
                  <span className="text-amber-500">💡</span>
                  <span>Belanja minimal <strong>Rp100.000</strong> lagi untuk mendapat diskon ongkir Rp10.000!</span>
                </div>
              )}

              {/* Voucher section */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Punya kode voucher?</label>
                {appliedVoucher ? (
                  <div className="flex items-center justify-between p-2 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                    <span className="flex items-center space-x-1.5">
                      <Percent className="w-4 h-4 text-emerald-500" />
                      <span>Voucher: <strong>{appliedVoucher.code}</strong> (-{formatRupiah(appliedVoucher.discount)})</span>
                    </span>
                    <button 
                      onClick={handleRemoveVoucher}
                      className="p-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <div className="flex space-x-2">
                    <input 
                      type="text" 
                      placeholder="Masukkan kode (e.g. ASHA2026)"
                      value={voucherInput}
                      onChange={(e) => {
                        setVoucherInput(e.target.value);
                        setVoucherError("");
                      }}
                      className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:border-orange-500 outline-none transition-all"
                    />
                    <button
                      onClick={handleApplyVoucher}
                      className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer active:scale-95 transition-all"
                    >
                      Gunakan
                    </button>
                  </div>
                )}
                {voucherError && (
                  <span className="block text-[10px] text-rose-500 font-semibold">{voucherError}</span>
                )}
              </div>

              {/* Cost breakdown */}
              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs" id="cart-price-breakdown">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-700 font-mono">{formatRupiah(subtotal)}</span>
                </div>
                {shippingDiscount > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>Diskon Ongkir</span>
                    <span className="font-bold text-rose-500 font-mono">-{formatRupiah(shippingDiscount)}</span>
                  </div>
                )}
                {finalVoucherDiscount > 0 && (
                  <div className="flex justify-between text-slate-400">
                    <span>Diskon Voucher</span>
                    <span className="font-bold text-rose-500 font-mono">-{formatRupiah(finalVoucherDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm pt-2 border-t border-slate-200 text-slate-800 font-extrabold">
                  <span>Total Bayar</span>
                  <span className="text-lg font-extrabold text-orange-600 font-mono">{formatRupiah(grandTotal)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={() => onCheckout(finalVoucherDiscount, appliedVoucher?.code || "")}
                className="w-full py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-lg shadow-orange-100 hover:shadow-orange-200 flex items-center justify-center space-x-2 transition-all cursor-pointer active:scale-[0.99]"
                id="cart-checkout-btn"
              >
                <span>Selesaikan Pembelian (Checkout)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
