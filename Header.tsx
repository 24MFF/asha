import React, { useState } from "react";
import { ShoppingCart, User, Menu, X, PhoneCall } from "lucide-react";
import { Settings } from "../types";

interface HeaderProps {
  settings: Settings;
  cartCount: number;
  onCartClick: () => void;
  onAdminClick: () => void;
  activeView: string;
  setActiveView: (view: string) => void;
}

export default function Header({
  settings,
  cartCount,
  onCartClick,
  onAdminClick,
  activeView,
  setActiveView,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: "home", label: "Beranda" },
    { id: "menu", label: "Menu" },
    { id: "tentang", label: "Tentang Kami" },
    { id: "testimoni", label: "Testimoni" },
  ];

  const handleNavClick = (viewId: string) => {
    setActiveView(viewId);
    setMobileMenuOpen(false);
    
    // Smooth scroll to element if on home view and element exists
    if (viewId !== "admin") {
      setTimeout(() => {
        const element = document.getElementById(viewId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel shadow-sm border-b border-white/20 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20" id="navbar-container">
          {/* Logo */}
          <div 
            onClick={() => handleNavClick("home")} 
            className="flex items-center space-x-2 cursor-pointer group"
            id="brand-logo"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-md shadow-orange-200 group-hover:scale-105 transition-transform duration-300">
              <span className="text-xl font-bold text-white font-display">A</span>
            </div>
            <div>
              <span className="text-lg font-bold bg-gradient-to-r from-orange-800 to-orange-600 bg-clip-text text-transparent font-display tracking-tight sm:text-xl">
                {settings.storeName || "Asha Foods"}
              </span>
              <span className="block text-[9px] text-orange-500 font-mono tracking-widest uppercase -mt-1 font-semibold">
                Otak-Otak Goreng
              </span>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center space-x-8" id="desktop-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`text-sm font-medium transition-colors duration-200 cursor-pointer relative py-1 ${
                  activeView === item.id 
                    ? "text-orange-600 font-semibold" 
                    : "text-slate-600 hover:text-orange-600"
                }`}
              >
                {item.label}
                {activeView === item.id && (
                  <span className="absolute bottom-0 left-0 w-full h-0.5 bg-orange-500 rounded-full" />
                )}
              </button>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center space-x-3 sm:space-x-4" id="header-actions">
            {/* WhatsApp Link Quick Button */}
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center space-x-1 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-sm transition-all duration-300 hover:scale-105"
              id="whatsapp-call-action"
            >
              <PhoneCall className="w-3 h-3" />
              <span>Hubungi Kami</span>
            </a>

            {/* Cart Icon */}
            <button
              onClick={onCartClick}
              className="relative p-2 rounded-full bg-white text-slate-700 shadow-sm border border-slate-100 hover:text-orange-600 hover:shadow-md transition-all duration-300 cursor-pointer"
              id="cart-toggle-btn"
            >
              <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center rounded-full shadow-sm animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Admin Profile */}
            <button
              onClick={onAdminClick}
              className={`p-2 rounded-full shadow-sm border transition-all duration-300 cursor-pointer ${
                activeView === "admin" 
                  ? "bg-orange-600 text-white border-orange-600 shadow-orange-200" 
                  : "bg-white text-slate-700 border-slate-100 hover:text-orange-600"
              }`}
              title="Admin Panel"
              id="admin-panel-btn"
            >
              <User className="w-5 h-5" />
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-orange-600 hover:bg-orange-50 md:hidden transition-colors"
              id="mobile-menu-toggle"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-md border-b border-slate-100 py-4 px-4 shadow-inner" id="mobile-nav-menu">
          <div className="flex flex-col space-y-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeView === item.id 
                    ? "bg-orange-50 text-orange-600 font-semibold" 
                    : "text-slate-600 hover:bg-slate-50 hover:text-orange-600"
                }`}
              >
                {item.label}
              </button>
            ))}
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center space-x-2 px-3 py-2.5 rounded-lg bg-emerald-500 text-white text-sm font-semibold shadow-sm"
              id="mobile-whatsapp-btn"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Hubungi Kami di WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
