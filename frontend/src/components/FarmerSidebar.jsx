import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Sprout, Award, User, Compass, FileDown, 
  ShieldCheck, LogOut, LogIn, Menu, X, PhoneCall, 
  BrainCircuit, Mail
} from 'lucide-react';
import { logoutFarmer, getAuthFarmer } from '../services/api';

const FarmerSidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [authFarmer, setAuthFarmer] = useState(() => getAuthFarmer());
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'schemes';

  const refreshFarmer = () => {
    setAuthFarmer(getAuthFarmer());
  };

  useEffect(() => {
    refreshFarmer();
    window.addEventListener('farmer-auth-change', refreshFarmer);
    window.addEventListener('storage', refreshFarmer);
    return () => {
      window.removeEventListener('farmer-auth-change', refreshFarmer);
      window.removeEventListener('storage', refreshFarmer);
    };
  }, []);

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

  const handleLogout = () => {
    logoutFarmer();
    localStorage.removeItem('farmer_scheme_profile');
    localStorage.removeItem('kisan_farmer_account');
    setAuthFarmer(null);
    window.dispatchEvent(new Event('farmer-auth-change'));
  };

  const handleTabChange = (tabName) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', tabName);
      return next;
    });
    if (isMobile) setIsOpen(false);
  };

  return (
    <>
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-[#1a1614]/75 z-40 backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        ></div>
      )}

      <aside className={`fixed lg:relative z-50 flex flex-col h-screen p-4 bg-[#1a1614] text-[#fafbf7] border-r border-white/10 transition-all duration-300 ease-in-out ${
        isOpen ? 'w-72 translate-x-0' : isMobile ? '-translate-x-full w-72' : 'w-20 translate-x-0'
      }`}>
        
        {/* Farmer Portal Header Branding */}
        <div className="flex items-center justify-between mb-5 h-12 px-1">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#1f1b19] border border-white/10 text-[#d77435] flex items-center justify-center shrink-0">
              <Sprout size={20} />
            </div>
            <div className={`transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#989693]">Citizen</div>
              <h2 className="font-display text-base font-medium tracking-tight text-[#fafbf7] leading-tight">
                Farmer Portal
              </h2>
            </div>
          </div>

          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="p-1.5 rounded-lg hover:bg-[#26211e] text-[#989693] hover:text-[#fafbf7] transition-colors focus:outline-none lg:block hidden cursor-pointer"
          >
            {isOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
          
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="p-1.5 rounded-lg hover:bg-[#26211e] text-[#989693] hover:text-[#fafbf7] transition-colors lg:hidden block ml-auto cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        {/* Farmer Profile Status Card */}
        {isOpen && (
          <div className="mb-5">
            {authFarmer ? (
              <div className="bg-[#1f1b19] border border-white/10 rounded-xl p-3 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#fafbf7] text-[#1a1614] font-serif font-semibold text-base flex items-center justify-center shrink-0">
                    {authFarmer.name?.charAt(0) || 'F'}
                  </div>
                  <div className="truncate">
                    <div className="font-medium text-[#fafbf7] truncate text-xs">{authFarmer.name}</div>
                    <div className="text-[10px] text-[#989693] flex items-center space-x-1 mt-0.5">
                      <ShieldCheck size={11} className="text-[#d77435]" />
                      <span className="truncate">{authFarmer.district || 'Karnataka'}, {authFarmer.crop_type || 'Ragi'}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign Out of Farmer Account"
                  className="p-1.5 rounded-lg text-[#989693] hover:text-rose-300 hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer"
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <div className="bg-[#1f1b19] border border-white/10 rounded-xl p-3 text-xs flex items-center space-x-2.5 text-[#fafbf7]/80">
                <div className="w-8 h-8 rounded-lg bg-[#26211e] border border-white/5 flex items-center justify-center shrink-0">
                  <LogIn size={14} className="text-[#d77435]" />
                </div>
                <div>
                  <div className="font-medium text-[#fafbf7] text-xs">Citizen Access</div>
                  <div className="text-[10px] text-[#989693]">Sign in to unlock personalized schemes</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dedicated Farmer Portal Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#989693] px-2.5 mb-2">
            {isOpen ? '01 · Services' : '•••'}
          </div>

          <button
            type="button"
            onClick={() => handleTabChange('schemes')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer text-left group ${
              activeTab === 'schemes'
                ? 'bg-[#fafbf7] text-[#1a1614] font-semibold'
                : 'text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7]'
            }`}
          >
            <Award size={16} className={`${activeTab === 'schemes' ? 'text-[#d77435]' : 'text-[#989693] group-hover:text-[#d77435]'} transition-colors shrink-0`} />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Recommended Schemes
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('profile')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer text-left group ${
              activeTab === 'profile'
                ? 'bg-[#fafbf7] text-[#1a1614] font-semibold'
                : 'text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7]'
            }`}
          >
            <User size={16} className={`${activeTab === 'profile' ? 'text-[#d77435]' : 'text-[#989693] group-hover:text-[#d77435]'} transition-colors shrink-0`} />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Profile & Land Details
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('weather')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer text-left group ${
              activeTab === 'weather'
                ? 'bg-[#fafbf7] text-[#1a1614] font-semibold'
                : 'text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7]'
            }`}
          >
            <Compass size={16} className={`${activeTab === 'weather' ? 'text-[#d77435]' : 'text-[#989693] group-hover:text-[#d77435]'} transition-colors shrink-0`} />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Agro-Climatic Advisory
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('benchmark')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer text-left group ${
              activeTab === 'benchmark'
                ? 'bg-[#fafbf7] text-[#1a1614] font-semibold'
                : 'text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7]'
            }`}
          >
            <BrainCircuit size={16} className={`${activeTab === 'benchmark' ? 'text-[#d77435]' : 'text-[#989693] group-hover:text-[#d77435]'} transition-colors shrink-0`} />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Why AI? (AI vs SQL)
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'schemes') {
                handleTabChange('schemes');
              }
              setTimeout(() => {
                const emailBtn = document.getElementById('email-dossier-btn');
                if (emailBtn) emailBtn.click();
              }, 200);
            }}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7] transition-all cursor-pointer text-left group"
          >
            <Mail size={16} className="text-[#989693] group-hover:text-[#d77435] transition-colors shrink-0" />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Email Scheme Dossier
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'schemes') {
                handleTabChange('schemes');
              }
              setTimeout(() => {
                const exportBtn = document.getElementById('dossier-export-btn');
                if (exportBtn) exportBtn.click();
              }, 200);
            }}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7] transition-all cursor-pointer text-left group"
          >
            <FileDown size={16} className="text-[#989693] group-hover:text-[#d77435] transition-colors shrink-0" />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Application Dossier (PDF)
            </span>
          </button>

          {/* Citizen Helpline Card */}
          {isOpen && (
            <div className="pt-4 mt-4 border-t border-dashed border-white/10">
              <div className="bg-[#1f1b19] border border-white/10 rounded-xl p-3 text-xs space-y-2">
                <div className="flex items-center space-x-2 text-[#f2a679] font-mono font-medium text-[10px] uppercase tracking-[0.12em]">
                  <PhoneCall size={13} className="text-[#d77435]" />
                  <span>Kisan / FRUITS Helpline</span>
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between items-center text-[#989693]">
                    <span>Toll-Free:</span>
                    <a href="tel:18001801551" className="font-mono font-semibold text-[#fafbf7] hover:text-[#d77435] hover:underline">
                      1800-180-1551
                    </a>
                  </div>
                  <div className="text-[10px] text-[#989693]/80">
                    Integrated Kisan Call Centre & FRUITS Assistance
                  </div>
                </div>
              </div>
            </div>
          )}
        </nav>
        
        {/* Footer Session / Log Out Bar */}
        {authFarmer && (
          <div className={`mt-auto pt-3 border-t border-white/10 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2.5 px-3 bg-[#1f1b19] hover:bg-rose-950/50 border border-white/10 hover:border-rose-500/30 text-[#989693] hover:text-rose-200 text-xs font-medium rounded-xl flex items-center justify-center space-x-2 transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span>Sign Out of Portal</span>
            </button>
          </div>
        )}
      </aside>

      {/* Floating Toggle on Mobile */}
      {isMobile && !isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 p-3.5 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] border border-white/15 rounded-full shadow-2xl transition-all focus:outline-none cursor-pointer"
        >
          <Menu size={20} />
        </button>
      )}
    </>
  );
};

export default FarmerSidebar;
