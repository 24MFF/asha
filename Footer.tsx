import React from "react";
import { Phone, MapPin, Clock, Instagram, Twitter, Facebook, Sparkles } from "lucide-react";
import { Settings } from "../types";

interface FooterProps {
  settings: Settings;
  onAdminClick: () => void;
}

export default function Footer({ settings, onAdminClick }: FooterProps) {
  const whatsappClean = settings.whatsappNumber.replace(/[^0-9]/g, "");

  return (
    <footer className="relative bg-slate-900 text-white overflow-hidden pt-16 pb-8" id="main-footer">
      {/* Decorative Wave Svg */}
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-none rotate-180 bg-transparent">
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="relative block w-full h-[60px] text-orange-50"
          style={{ fill: "currentColor" }}
        >
          <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,41.65V0Z"></path>
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Brand Info */}
          <div className="flex flex-col space-y-4" id="footer-brand-column">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-lg">
                <span className="text-xl font-bold text-white font-display">A</span>
              </div>
              <div>
                <span className="text-xl font-bold font-display text-orange-400">
                  {settings.storeName || "Asha Foods"}
                </span>
                <span className="block text-[10px] text-orange-300 font-mono uppercase tracking-widest -mt-1 font-semibold">
                  Otak-Otak Goreng Frozen
                </span>
              </div>
            </div>
            
            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              Otak-otak goreng frozen premium, dibuat dari 100% daging ikan tenggiri segar berkualitas tanpa bahan pengawet. Lezat, praktis, halal, dan siap digoreng kapan saja!
            </p>

            <div className="flex items-center space-x-4 pt-2" id="footer-social-icons">
              <a href="#" className="p-2 rounded-full bg-slate-800 hover:bg-orange-600 hover:text-white transition-all duration-300 text-slate-400">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" className="p-2 rounded-full bg-slate-800 hover:bg-orange-600 hover:text-white transition-all duration-300 text-slate-400">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="#" className="p-2 rounded-full bg-slate-800 hover:bg-orange-600 hover:text-white transition-all duration-300 text-slate-400">
                <Facebook className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Contact Details */}
          <div className="flex flex-col space-y-4" id="footer-contact-column">
            <h3 className="text-lg font-bold font-display text-white relative pb-2 border-b border-slate-800">
              Hubungi Kami
            </h3>
            
            <ul className="space-y-3 text-slate-400 text-sm">
              <li className="flex items-start space-x-3">
                <Phone className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-300 font-semibold">WhatsApp</span>
                  <a 
                    href={`https://wa.me/${whatsappClean}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-emerald-400 transition-colors"
                  >
                    {settings.whatsappNumber}
                  </a>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <Clock className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-300 font-semibold">Jam Operasional</span>
                  <span>{settings.hours}</span>
                </div>
              </li>
            </ul>
          </div>

          {/* Location Details */}
          <div className="flex flex-col space-y-4" id="footer-location-column">
            <h3 className="text-lg font-bold font-display text-white relative pb-2 border-b border-slate-800">
              Lokasi Kami
            </h3>
            
            <div className="space-y-3 text-slate-400 text-sm">
              <div className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-slate-300 font-semibold">Alamat Usaha</span>
                  <span>{settings.address}</span>
                </div>
              </div>
              
              <div className="pt-2">
                <span className="inline-flex items-center space-x-1.5 text-xs text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/20">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Siap Kirim se-Indonesia</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright & fine print */}
        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500" id="footer-copyright-row">
          <p>{settings.footerText || "© 2026 Asha Foods. All Rights Reserved."}</p>
          <div className="flex space-x-4 mt-4 sm:mt-0">
            <button 
              onClick={onAdminClick} 
              className="hover:text-orange-400 transition-colors cursor-pointer"
            >
              Admin Login
            </button>
            <span>•</span>
            <span className="text-slate-600">Dibuat dengan Cinta untuk UMKM Indonesia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
