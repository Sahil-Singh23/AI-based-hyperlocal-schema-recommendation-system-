import { useState, useEffect } from 'react';
import { 
  Sun, Moon, Sunrise, Calendar, Clock, MapPin, 
  CloudSun, Sparkles
} from 'lucide-react';

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) {
    return { text: 'Good morning', icon: <Sunrise size={15} className="text-[#d77435]" /> };
  } else if (hour >= 12 && hour < 17) {
    return { text: 'Good afternoon', icon: <Sun size={15} className="text-[#d77435]" /> };
  } else {
    return { text: 'Good evening', icon: <Moon size={15} className="text-[#d77435]" /> };
  }
};

const PortalHeader = ({ 
  portalType = 'farmer', // 'farmer' | 'admin'
  userName = '',
  location = 'Bengaluru Urban, Karnataka',
  village = '',
  weather = null,
  season = 'Rabi Cropping Season 2026–27'
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const greeting = getGreeting();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentTime.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formattedTime = currentTime.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const isFarmer = portalType === 'farmer';

  return (
    <div className="rounded-2xl p-6 sm:p-8 bg-[#1a1614] text-[#fafbf7] border border-white/10 shadow-sm transition-all relative overflow-hidden mb-8">
      {/* Subtle architectural hairline grid & warm radial accent */}
      <div className="absolute inset-0 am-hairline-grid pointer-events-none opacity-60" />
      <div className="absolute -top-24 right-0 w-72 h-72 rounded-full bg-[#d77435]/[0.09] blur-[100px] pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left greeting & identity */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[#1f1b19] text-[#fafbf7] border border-white/10">
              {greeting.icon}
              <span>{greeting.text}</span>
            </span>

            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[#1f1b19] text-[#fafbf7]/85 border border-white/10">
              <Calendar size={12} className="text-[#d77435]" />
              <span>{formattedDate}</span>
            </span>

            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[#1f1b19] text-[#989693] border border-white/10">
              <Clock size={12} className="text-[#d77435]" />
              <span>{formattedTime}</span>
            </span>

            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.1em] bg-[#d77435]/15 text-[#f2a679] border border-[#d77435]/30">
              <Sparkles size={11} className="text-[#d77435]" />
              <span>AI Core · 12k N-Gram Vector Space</span>
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-medium tracking-[-0.02em] text-[#fafbf7] flex items-center gap-2.5">
              <span>{isFarmer ? (userName ? `${userName}'s AI Advisory Portal` : 'AI Hyperlocal Farmer Portal') : 'AI Governance & Operations Portal'}</span>
              <span className="w-2 h-2 rounded-full inline-block bg-[#d77435]"></span>
            </h1>
            <p className="text-xs sm:text-sm text-[#989693] mt-1.5 max-w-2xl leading-relaxed">
              {isFarmer 
                ? 'High-dimensional semantic vector matching (TF-IDF N-Grams + Cosine Proximity) coupling regional soil conditions, active cropping calendars, and real free email alerts.'
                : 'Autonomous welfare governance: Real-time ML vector inspection, live SQL vs AI comparative benchmarks, farmer verifications, and multi-source scheme synchronization.'
              }
            </p>
          </div>
        </div>

        {/* Right status pills: Location, Weather (farmer only), Season */}
        <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
          {isFarmer && (
            <div className="flex items-center space-x-3 bg-[#1f1b19] hover:bg-[#26211e] border border-white/10 px-3.5 py-2.5 rounded-xl transition-colors">
              <div className="w-8 h-8 rounded-lg bg-[#d77435]/15 text-[#d77435] border border-[#d77435]/25 flex items-center justify-center shrink-0">
                <MapPin size={15} />
              </div>
              <div>
                <div className="font-mono text-[10px] text-[#989693] uppercase tracking-[0.1em]">Active Location</div>
                <div className="text-xs font-medium text-[#fafbf7] flex items-center space-x-1">
                  <span>{location}</span>
                  {village && <span className="text-[#f2a679] text-[11px] font-normal">({village})</span>}
                </div>
              </div>
            </div>
          )}

          {isFarmer && (
            <div className="flex items-center space-x-3 bg-[#1f1b19] hover:bg-[#26211e] border border-white/10 px-3.5 py-2.5 rounded-xl transition-colors">
              <div className="w-8 h-8 rounded-lg bg-[#d77435]/15 text-[#d77435] border border-[#d77435]/25 flex items-center justify-center shrink-0">
                <CloudSun size={15} />
              </div>
              <div>
                <div className="font-mono text-[10px] text-[#989693] uppercase tracking-[0.1em]">Hyperlocal Weather</div>
                <div className="text-xs font-medium text-[#fafbf7]">
                  {weather ? (
                    <span className="font-mono">{weather.temp}°C · {weather.wind} km/h wind</span>
                  ) : (
                    <span className="text-[#989693]">Live Weather Synced</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2 bg-[#1f1b19] border border-dashed border-white/15 px-3 py-1.5 rounded-lg text-[#f2a679] font-mono text-[11px] font-medium">
            <Sparkles size={12} className="text-[#d77435] shrink-0" />
            <span className="truncate">{season}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortalHeader;
