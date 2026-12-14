import { Link } from 'react-router-dom';
import { Sprout, Shield, ArrowRight, BrainCircuit, Sparkles, Mail, Scale } from 'lucide-react';

const Home = () => {
  return (
    <div className="min-h-screen bg-[#1a1614] text-[#fafbf7] flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-[#d77435] selection:text-[#1a1614]">
      {/* Subtle architectural hairline grid & warm ambient radial glow */}
      <div className="absolute inset-0 am-hairline-grid pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[360px] bg-[#d77435]/[0.07] blur-[140px] rounded-full pointer-events-none" />

      <main className="max-w-3xl w-full text-center space-y-8 z-10 py-12">
        {/* Project Branding Icon & AI Badge */}
        <div className="space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#1f1b19] text-[#d77435] border border-white/10 shadow-2xl">
            <Sprout size={30} strokeWidth={1.75} />
          </div>

          <div>
            <span className="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full font-mono text-[11px] font-medium uppercase tracking-[0.14em] bg-[#1f1b19] text-[#fafbf7]/90 border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d77435]"></span>
              <span className="text-[#989693]">01 ·</span>
              <span>Hyperlocal Artificial Intelligence Core</span>
            </span>
          </div>
        </div>

        {/* Project Title with Clean Display Typography */}
        <div className="space-y-4">
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#fafbf7] tracking-[-0.025em] leading-[1.15]">
            <span className="text-[#d77435]">AI-Powered</span> Hyperlocal Scheme Recommendation System{' '}
            <span className="text-[#fafbf7]/90">for Farmers</span>
          </h1>
          <p className="text-sm sm:text-base text-[#989693] max-w-xl mx-auto font-normal leading-relaxed">
            Eliminating administrative vocabulary divergence using TF-IDF vector embeddings, agro-climatic heuristic multipliers, and proactive free email welfare alerts.
          </p>
        </div>

        {/* AI Capabilities Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1 font-mono text-[11px]">
          <span className="px-3.5 py-1.5 rounded-full bg-[#1f1b19] border border-white/10 text-[#fafbf7]/90 flex items-center space-x-1.5">
            <BrainCircuit size={13} className="text-[#d77435]" />
            <span>TF-IDF Vector Space (12k Dims)</span>
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-[#1f1b19] border border-white/10 text-[#fafbf7]/90 flex items-center space-x-1.5">
            <Sparkles size={13} className="text-[#d77435]" />
            <span>Explainable AI (XAI) Attribution</span>
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-[#1f1b19] border border-white/10 text-[#fafbf7]/90 flex items-center space-x-1.5">
            <Mail size={13} className="text-[#d77435]" />
            <span>Free Real Email Notifications</span>
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-[#1f1b19] border border-white/10 text-[#fafbf7]/90 flex items-center space-x-1.5">
            <Scale size={13} className="text-[#d77435]" />
            <span>AI vs SQL Empirical Benchmark</span>
          </span>
        </div>

        {/* Hairline Divider */}
        <div className="max-w-md mx-auto border-t border-dashed border-white/10 pt-2" />

        {/* Two Portal Navigation Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-md mx-auto">
          {/* Primary Warm-Cream Pill CTA */}
          <Link
            to="/farmer"
            className="w-full sm:w-auto flex-1 inline-flex items-center justify-center space-x-2.5 px-7 py-3.5 bg-[#fafbf7] hover:bg-[#f4f1ea] text-[#1a1614] font-semibold text-sm rounded-full shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 group cursor-pointer"
          >
            <Sprout size={17} className="text-[#d77435]" />
            <span>Farmers Portal</span>
            <ArrowRight size={16} className="text-[#1a1614]/70 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Secondary Ghost Button with Crisp Contrast Border */}
          <Link
            to="/admin"
            className="w-full sm:w-auto flex-1 inline-flex items-center justify-center space-x-2.5 px-7 py-3.5 bg-[#1f1b19] hover:bg-[#26211e] text-[#fafbf7] font-medium text-sm rounded-xl border border-white/15 hover:border-[#d77435]/60 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 group cursor-pointer"
          >
            <Shield size={17} className="text-[#d77435]" />
            <span>Admin Portal</span>
            <ArrowRight size={16} className="text-[#989693] group-hover:text-[#fafbf7] group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Home;
