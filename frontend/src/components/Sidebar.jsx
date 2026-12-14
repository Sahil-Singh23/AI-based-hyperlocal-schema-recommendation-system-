import { Link, useLocation } from 'react-router-dom';
import { 
  Home, Settings, User, Menu, X, Sprout, ShieldCheck, 
  Award, ArrowRightLeft, Shield, Terminal, Server, FileText, CheckCircle2,
  ChevronRight, Compass, Sparkles, LogOut, LogIn
} from 'lucide-react';
import { useState, useEffect } from 'react';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();

  const isFarmerRoute = location.pathname.startsWith('/farmer');
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Read registered farmer profile if present
  const [farmerData, setFarmerData] = useState(null);

  const refreshFarmerAuth = () => {
    try {
      const auth = localStorage.getItem('farmer_auth_session');
      if (auth) {
        setFarmerData(JSON.parse(auth));
        return;
      }
      const saved = localStorage.getItem('farmer_scheme_profile') || localStorage.getItem('kisan_farmer_account');
      if (saved) setFarmerData(JSON.parse(saved));
      else setFarmerData(null);
    } catch (_) {
      setFarmerData(null);
    }
  };

  useEffect(() => {
    refreshFarmerAuth();
    window.addEventListener('farmer-auth-change', refreshFarmerAuth);
    window.addEventListener('storage', refreshFarmerAuth);
    return () => {
      window.removeEventListener('farmer-auth-change', refreshFarmerAuth);
      window.removeEventListener('storage', refreshFarmerAuth);
    };
  }, [location.pathname]);

  const handleSidebarLogout = () => {
    localStorage.removeItem('farmer_auth_session');
    localStorage.removeItem('farmer_scheme_profile');
    localStorage.removeItem('kisan_farmer_account');
    setFarmerData(null);
    window.dispatchEvent(new Event('farmer-auth-change'));
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsMobile(true);
        setIsOpen(false);
      } else {
        setIsMobile(false);
        setIsOpen(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNavClick = () => {
    if (isMobile) setIsOpen(false);
  };

  return (
    <>
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 z-40 backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        ></div>
      )}

      <div className={`fixed lg:relative z-50 flex flex-col h-screen p-4 bg-slate-950 border-r border-slate-800 text-white transition-all duration-300 ease-in-out ${
        isOpen ? 'w-64 translate-x-0' : isMobile ? '-translate-x-full w-64' : 'w-20 translate-x-0'
      }`}>
        
        {/* Dynamic Branding Header based on active Portal */}
        <div className="flex items-center justify-between mb-6 h-12 px-1">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-md transition-all ${
              isFarmerRoute 
                ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white' 
                : isAdminRoute
                ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white'
                : 'bg-gradient-to-tr from-primary-600 to-emerald-500 text-white'
            }`}>
              {isFarmerRoute ? <Sprout size={22} /> : isAdminRoute ? <Shield size={22} /> : <Compass size={22} />}
            </div>
            <div className={`transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              <h2 className="text-sm font-extrabold tracking-tight text-white leading-tight">
                {isFarmerRoute ? 'Farmer Portal' : isAdminRoute ? 'Admin Control' : 'Scheme System'}
              </h2>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${
                isFarmerRoute ? 'text-emerald-400' : isAdminRoute ? 'text-indigo-400' : 'text-primary-400'
              }`}>
                {isFarmerRoute ? 'AI Hyperlocal Advisory' : isAdminRoute ? 'Governance Enclave' : 'Enterprise Platform'}
              </p>
            </div>
          </div>

          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="p-1.5 rounded-xl hover:bg-slate-800/80 text-slate-400 hover:text-white transition-colors focus:outline-none lg:block hidden cursor-pointer"
          >
            {isOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="p-1.5 rounded-xl hover:bg-slate-800/80 text-slate-400 hover:text-white transition-colors lg:hidden block ml-auto cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Dynamic Context Card: Farmer Identity or Admin Security Status */}
        {isOpen && (
          <div className="mb-5">
            {isFarmerRoute ? (
              farmerData ? (
                <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-2xl p-3 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0">
                      {farmerData?.name?.charAt(0) || 'F'}
                    </div>
                    <div className="truncate">
                      <div className="font-bold text-slate-100 truncate">{farmerData?.name || 'Verified Farmer'}</div>
                      <div className="text-[10px] text-emerald-400 flex items-center space-x-1">
                        <CheckCircle2 size={10} />
                        <span className="truncate">{farmerData?.district || 'Karnataka'}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleSidebarLogout}
                    title="Log Out of Farmer Account"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition-colors shrink-0 cursor-pointer"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-950/20 border border-emerald-800/30 rounded-2xl p-2.5 text-xs flex items-center space-x-2 text-slate-400">
                  <LogIn size={14} className="text-emerald-400 shrink-0" />
                  <span className="text-[11px] text-emerald-300/80">Sign in to load matches</span>
                </div>
              )
            ) : isAdminRoute ? (
              <div className="bg-indigo-950/40 border border-indigo-800/50 rounded-2xl p-3 text-xs flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <div className="font-bold text-slate-100">Administrator Role</div>
                  <div className="text-[10px] text-indigo-400 flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>System Session Active</span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}
        
        {/* Navigation Items */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden no-scrollbar">
          {/* Main Primary Routes */}
          <div className="space-y-1">
            <Link
              to="/"
              onClick={handleNavClick}
              title={!isOpen && !isMobile ? "Home Overview" : ""}
              className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                location.pathname === '/' 
                  ? 'bg-slate-800 text-white shadow-xs' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Home size={18} className={location.pathname === '/' ? 'text-white' : 'text-slate-400 group-hover:text-white'} />
              <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
                Home Hub
              </span>
            </Link>

            <Link
              to="/farmer"
              onClick={handleNavClick}
              title={!isOpen && !isMobile ? "Farmer Portal" : ""}
              className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                isFarmerRoute 
                  ? 'bg-emerald-600 text-white shadow-sm font-bold' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Sprout size={18} className={isFarmerRoute ? 'text-white' : 'text-emerald-400 group-hover:text-white'} />
              <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
                Farmer Portal
              </span>
              {isOpen && isFarmerRoute && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white"></span>
              )}
            </Link>

            <Link
              to="/admin"
              onClick={handleNavClick}
              title={!isOpen && !isMobile ? "Admin Control Panel" : ""}
              className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                isAdminRoute 
                  ? 'bg-indigo-600 text-white shadow-sm font-bold' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Settings size={18} className={isAdminRoute ? 'text-white' : 'text-indigo-400 group-hover:text-white'} />
              <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
                Admin Portal
              </span>
              {isOpen && isAdminRoute && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white"></span>
              )}
            </Link>
          </div>

          {/* Quick Cross-Portal Switcher Card */}
          {isOpen && (
            <div className="pt-4 mt-4 border-t border-slate-800/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">
                Quick Gateway Switcher
              </div>
              
              {isFarmerRoute ? (
                <Link
                  to="/admin"
                  onClick={handleNavClick}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 transition-all text-xs group cursor-pointer"
                >
                  <div className="flex items-center space-x-2">
                    <Shield size={14} className="text-indigo-400" />
                    <span className="font-semibold text-slate-300 group-hover:text-white">Admin Portal</span>
                  </div>
                  <ChevronRight size={13} className="text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ) : (
                <Link
                  to="/farmer"
                  onClick={handleNavClick}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 transition-all text-xs group cursor-pointer"
                >
                  <div className="flex items-center space-x-2">
                    <Sprout size={14} className="text-emerald-400" />
                    <span className="font-semibold text-slate-300 group-hover:text-white">Farmer Portal</span>
                  </div>
                  <ChevronRight size={13} className="text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              )}
            </div>
          )}
        </nav>
        
        {/* Footer Production Stack Badge */}
        <div className={`mt-auto pt-4 border-t border-slate-800 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
          <div className="bg-slate-900/80 rounded-2xl p-3 text-center border border-slate-800">
            <div className="flex items-center justify-center space-x-1.5 text-xs font-bold text-slate-200">
              <ShieldCheck size={14} className="text-emerald-400" />
              <span>Final Year Project Stack</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">PostgreSQL • FastAPI • Vite React</p>
          </div>
        </div>
      </div>

      {isMobile && !isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className={`fixed bottom-6 right-6 z-40 p-3.5 text-white rounded-full shadow-2xl transition-all focus:outline-none ${
            isFarmerRoute ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          <Menu size={22} />
        </button>
      )}
    </>
  );
};

export default Sidebar;
