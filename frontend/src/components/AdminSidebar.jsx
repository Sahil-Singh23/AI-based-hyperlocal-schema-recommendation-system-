import { useState, useEffect } from 'react';
import { 
  Shield, ShieldCheck, FileDown, 
  Menu, X, BrainCircuit
} from 'lucide-react';

const AdminSidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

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

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
        
        {/* Admin Portal Header Branding */}
        <div className="flex items-center justify-between mb-5 h-12 px-1">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#1f1b19] border border-white/10 text-[#d77435] flex items-center justify-center shrink-0">
              <Shield size={20} />
            </div>
            <div className={`transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#989693]">Governance</div>
              <h2 className="font-display text-base font-medium tracking-tight text-[#fafbf7] leading-tight">
                Admin Portal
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

        {/* Administrator Role Status Card */}
        {isOpen && (
          <div className="mb-5">
            <div className="bg-[#1f1b19] border border-white/10 rounded-xl p-3 text-xs flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#d77435]/15 border border-[#d77435]/30 text-[#d77435] flex items-center justify-center shrink-0">
                <ShieldCheck size={15} />
              </div>
              <div>
                <div className="font-medium text-[#fafbf7]">Administrator Role</div>
                <div className="font-mono text-[10px] text-[#989693] flex items-center space-x-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>Session Active</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Admin Portal Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#989693] px-2.5 mb-2">
            {isOpen ? '01 · Navigation' : '•••'}
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('verification-section')}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7] transition-all cursor-pointer text-left group"
          >
            <ShieldCheck size={16} className="text-[#989693] group-hover:text-[#d77435] transition-colors shrink-0" />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Account
            </span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('ai-benchmark-section')}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7] transition-all cursor-pointer text-left group"
          >
            <BrainCircuit size={16} className="text-[#989693] group-hover:text-[#d77435] transition-colors shrink-0" />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              AI vs SQL Benchmark
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const exportBtn = document.getElementById('admin-export-csv-btn');
              if (exportBtn) exportBtn.click();
              else scrollToSection('export-section');
            }}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#989693] hover:bg-[#1f1b19] hover:text-[#fafbf7] transition-all cursor-pointer text-left group"
          >
            <FileDown size={16} className="text-[#989693] group-hover:text-[#d77435] transition-colors shrink-0" />
            <span className={`whitespace-nowrap transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 hidden lg:block'}`}>
              Export Scheme Database
            </span>
          </button>
        </nav>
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

export default AdminSidebar;
