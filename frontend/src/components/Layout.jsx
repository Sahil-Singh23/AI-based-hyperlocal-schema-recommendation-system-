import { useLocation } from 'react-router-dom';
import FarmerSidebar from './FarmerSidebar';
import AdminSidebar from './AdminSidebar';

const Layout = ({ children }) => {
  const location = useLocation();
  const isFarmer = location.pathname.startsWith('/farmer');
  const isAdmin = location.pathname.startsWith('/admin');

  // Home Page (root `/`): Completely FULL SCREEN without any sidebar!
  if (!isFarmer && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#1a1614] text-[#fafbf7] font-sans selection:bg-[#d77435]/30 selection:text-[#fafbf7]">
        {children}
      </div>
    );
  }

  // Farmer Portal & Admin Portal: Render dedicated portal layouts with their respective sidebars
  return (
    <div className="flex h-screen overflow-hidden font-sans bg-[#faf8f3] text-[#1a1614] selection:bg-[#d77435]/20 selection:text-[#1a1614]">
      {/* Dedicated Portal-Specific Sidebar */}
      {isFarmer ? <FarmerSidebar /> : <AdminSidebar />}

      <div className="flex-1 flex flex-col min-w-0 h-screen relative">
        {/* Subtle Editorial Hairline Grid Backdrop */}
        <div className="absolute inset-0 am-light-grid pointer-events-none -z-10 opacity-70" />
        <div className="absolute top-0 left-0 w-full h-72 bg-gradient-to-b from-[#f4f1ea] to-transparent pointer-events-none -z-10" />

        <main className="flex-1 overflow-x-hidden overflow-y-auto w-full z-10 scroll-smooth">
          <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-10 pt-8 sm:pt-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
