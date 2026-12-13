import React from "react";
import { Plus, Minus, ShoppingCart, Sparkles } from "lucide-react";
import { Product } from "../types";

interface ProductCardProps {
  key?: string | number;
  product: Product;
  quantityInCart: number;
  onAdd: () => void;
  onRemove: () => void;
  onAddToCartDirect: () => void;
}

export default function ProductCard({
  product,
  quantityInCart,
  onAdd,
  onRemove,
  onAddToCartDirect,
}: ProductCardProps) {
  // Helper to format currency
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  const hasInCart = quantityInCart > 0;
  const subtotal = product.price * quantityInCart;

  // Render Category Badge Colors
  const getCategoryColor = (cat: string) => {
    switch (cat.toLowerCase()) {
      case "original":
        return "bg-orange-50 text-orange-600 border-orange-200";
      case "pedas":
        return "bg-rose-50 text-rose-600 border-rose-200";
      case "keju":
        return "bg-amber-50 text-amber-600 border-amber-200";
      case "jumbo":
        return "bg-purple-50 text-purple-600 border-purple-200";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  return (
    <div 
      className="flex flex-col bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 relative group"
      id={`product-card-${product.id}`}
    >
      {/* Badge Badges */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5" id="product-badges">
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shadow-sm tracking-wide ${getCategoryColor(product.category)}`}>
          {product.category}
        </span>
        {product.bestSeller && (
          <span className="inline-flex items-center space-x-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500 text-white shadow-sm border border-amber-400">
            <Sparkles className="w-2.5 h-2.5" />
            <span>Terlaris</span>
          </span>
        )}
      </div>

      {/* Product Image */}
      <div className="relative aspect-[4/3] bg-slate-50 overflow-hidden w-full" id="product-image-container">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
          onError={(e) => {
            // Fallback for missing/broken assets
            (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${product.id}/400/300`;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      {/* Details */}
      <div className="p-5 flex-1 flex flex-col justify-between" id="product-details-container">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-400 font-mono font-medium">
              {product.packSize || "Isi 20 pcs"}
            </span>
            <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
              Stok: {product.stock}
            </span>
          </div>

          <h3 className="text-base font-bold text-slate-800 font-display line-clamp-1 group-hover:text-orange-600 transition-colors">
            {product.name}
          </h3>

          <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Pricing and Actions */}
        <div className="mt-5 pt-4 border-t border-slate-50" id="product-pricing-actions">
          <div className="flex items-center justify-between">
            <div>
              <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Harga</span>
              <span className="text-lg font-extrabold text-slate-800 tracking-tight">
                {formatRupiah(product.price)}
              </span>
            </div>

            {/* Cart Controller */}
            <div>
              {hasInCart ? (
                <div className="flex items-center bg-orange-50 border border-orange-100 rounded-full p-1" id="quantity-control-cluster">
                  <button
                    onClick={onRemove}
                    className="w-8 h-8 rounded-full bg-white text-orange-600 flex items-center justify-center hover:bg-orange-100 active:scale-95 transition-all shadow-sm cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 text-sm font-bold text-orange-800 font-mono min-w-[20px] text-center">
                    {quantityInCart}
                  </span>
                  <button
                    onClick={onAdd}
                    disabled={quantityInCart >= product.stock}
                    className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center hover:bg-orange-700 disabled:opacity-50 active:scale-95 transition-all shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={onAddToCartDirect}
                  disabled={product.stock === 0}
                  className="px-4 py-2.5 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-orange-100 hover:shadow-lg hover:shadow-orange-200 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:bg-slate-300 disabled:shadow-none"
                  id="add-to-cart-direct-btn"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{product.stock === 0 ? "Habis" : "Beli"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Subtotal Label under quantity control */}
          {hasInCart && (
            <div className="flex items-center justify-between mt-3 pt-2 border-t border-dashed border-slate-100 text-xs" id="product-subtotal-indicator">
              <span className="text-slate-400">Subtotal:</span>
              <span className="font-extrabold text-orange-600 font-mono">
                {formatRupiah(subtotal)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
