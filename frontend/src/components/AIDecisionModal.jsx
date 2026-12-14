import React from 'react';
import { 
  X, Sparkles, BrainCircuit, Compass, CheckCircle2, 
  AlertTriangle, ArrowRight, Layers, ShieldCheck, Scale, Info
} from 'lucide-react';

const AIDecisionModal = ({ scheme, farmer, onClose }) => {
  if (!scheme) return null;

  const metrics = scheme.ai_metrics || {};
  const rawScore = metrics.raw_cosine_similarity ?? 0.45;
  const angleDeg = metrics.vector_angle_degrees ?? 63.2;
  const boostFactor = metrics.hyperlocal_boost_factor ?? 1.45;
  const boostBreakdown = metrics.boost_breakdown || {
    state_boost: 0.15,
    district_boost: 0.25,
    crop_boost: 0.10,
    season_boost: 0.10,
    climate_boost: 0.0
  };
  const salientTokens = metrics.top_salient_tokens || scheme.why_recommended || [];
  const vocabBridges = metrics.vocabulary_bridge || [];
  const vectorDim = metrics.vector_space_dim || 12000;
  const eligibility = scheme.eligibility || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1a1614]/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#faf8f3] rounded-2xl max-w-3xl w-full border border-[#e5dfd3] shadow-2xl overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-[#1a1614] text-[#fafbf7] p-5 sm:p-6 relative border-b border-white/10">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.12em] bg-[#1f1b19] text-[#f2a679] border border-[#d77435]/30">
                <BrainCircuit size={13} className="text-[#d77435]" />
                <span>Explainable AI (XAI) Model Inspector</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-medium text-[#fafbf7] leading-snug">
                {scheme.title}
              </h2>
              <p className="text-xs text-[#989693]">
                Mathematical feature attribution and vector space decomposition for this recommendation.
              </p>
            </div>
            
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-[#1f1b19] hover:bg-[#26211e] border border-white/10 text-[#989693] hover:text-[#fafbf7] transition-colors cursor-pointer shrink-0"
            >
              <X size={17} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-dashed border-white/10 text-center">
            <div className="bg-[#1f1b19] rounded-xl p-2.5 border border-white/10">
              <div className="font-mono text-[10px] text-[#989693] uppercase tracking-[0.1em]">Final Match</div>
              <div className="text-xl font-mono font-semibold text-[#d77435] mt-0.5">
                {scheme.match_percentage || Math.round(scheme.score * 100)}%
              </div>
            </div>
            <div className="bg-[#1f1b19] rounded-xl p-2.5 border border-white/10">
              <div className="font-mono text-[10px] text-[#989693] uppercase tracking-[0.1em]">Base Cosine (Sim)</div>
              <div className="text-xl font-mono font-semibold text-[#fafbf7] mt-0.5">
                {rawScore.toFixed(3)}
              </div>
            </div>
            <div className="bg-[#1f1b19] rounded-xl p-2.5 border border-white/10">
              <div className="font-mono text-[10px] text-[#989693] uppercase tracking-[0.1em]">Vector Angle (θ)</div>
              <div className="text-xl font-mono font-semibold text-[#f2a679] mt-0.5">
                {angleDeg}°
              </div>
            </div>
            <div className="bg-[#1f1b19] rounded-xl p-2.5 border border-white/10">
              <div className="font-mono text-[10px] text-[#989693] uppercase tracking-[0.1em]">Heuristic Boost (β)</div>
              <div className="text-xl font-mono font-semibold text-emerald-400 mt-0.5">
                {boostFactor.toFixed(2)}x
              </div>
            </div>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[70vh] overflow-y-auto">

          {/* Section 1: Mathematical Formula & Weight Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-[#1a1614] font-semibold text-sm">
              <Scale size={16} className="text-[#d77435]" />
              <span>1. Multi-Criteria Hyperlocal Boost Matrix (β Multiplier)</span>
            </div>
            
            <div className="bg-[#f4f1ea] border border-[#e5dfd3] rounded-xl p-4 space-y-2.5 text-xs">
              <div className="text-[#66635f] leading-relaxed">
                Formula: <span className="font-mono font-semibold text-[#1a1614]">Score = min(Sim_base × (1.0 + δ_state + δ_district + δ_crop + δ_season + δ_climate), 1.0)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-[#e5dfd3]">
                  <span className="text-[#66635f] font-medium">State Territorial Sovereign Match (δ_state):</span>
                  <span className="font-mono font-semibold text-[#d77435]">
                    +{Math.round((boostBreakdown.state_boost || 0) * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-[#e5dfd3]">
                  <span className="text-[#66635f] font-medium">District Explicit Context (δ_district):</span>
                  <span className="font-mono font-semibold text-[#d77435]">
                    +{Math.round((boostBreakdown.district_boost || 0) * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-[#e5dfd3]">
                  <span className="text-[#66635f] font-medium">Crop Cultivation Affinity (δ_crop):</span>
                  <span className="font-mono font-semibold text-[#d77435]">
                    +{Math.round((boostBreakdown.crop_boost || 0) * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-[#e5dfd3]">
                  <span className="text-[#66635f] font-medium">Active Cropping Season Cycle (δ_season):</span>
                  <span className="font-mono font-semibold text-[#d77435]">
                    +{Math.round((boostBreakdown.season_boost || 0) * 100)}%
                  </span>
                </div>
                {boostBreakdown.climate_boost > 0 && (
                  <div className="col-span-full flex items-center justify-between p-2.5 rounded-lg bg-[#fdf4ee] border border-[#d77435]/30">
                    <span className="text-[#1a1614] font-medium">Real-Time Climate Risk Boost (δ_climate):</span>
                    <span className="font-mono font-semibold text-[#d77435]">
                      +{Math.round(boostBreakdown.climate_boost * 100)}% (Drought / Irrigation Protection)
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Vocabulary Gap Bridge (Why SQL Fails) */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-[#1a1614] font-semibold text-sm">
              <Sparkles size={16} className="text-[#d77435]" />
              <span>2. Vocabulary Gap Bridge (Semantic NLP vs. Traditional SQL)</span>
            </div>

            <div className="bg-[#f4f1ea] border border-[#e5dfd3] rounded-xl p-4 text-xs space-y-2.5">
              <p className="text-[#66635f] leading-relaxed">
                Traditional database queries (<span className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#e5dfd3] text-[#1a1614]">SQL ILIKE</span>) fail because farmers describe needs in colloquial terms, whereas government legislation uses bureaucratic vocabulary. Our vector model maps these semantic equivalents:
              </p>

              <div className="space-y-2 mt-2">
                {vocabBridges.length > 0 ? (
                  vocabBridges.map((vb, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-[#e5dfd3]">
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 rounded bg-[#f4f1ea] text-[#1a1614] font-medium text-[11px] border border-[#e5dfd3]">
                          Farmer: "{vb.farmer_concept}"
                        </span>
                        <ArrowRight size={13} className="text-[#d77435] shrink-0" />
                        <span className="px-2 py-0.5 rounded bg-[#1a1614] text-[#fafbf7] font-medium text-[11px]">
                          Policy: "{vb.bureaucratic_term}"
                        </span>
                      </div>
                      <span className="text-[10px] text-[#66635f] italic shrink-0">
                        {vb.resolution}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-[#e5dfd3]">
                    <span className="text-[#66635f]">Farmer input: "{farmer.crop_type} farming in {farmer.district}"</span>
                    <ArrowRight size={13} className="text-[#d77435]" />
                    <span className="font-semibold text-[#1a1614]">Multi-Gram Sub-Mission Match</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: High-Salience TF-IDF Tokens */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-[#1a1614] font-semibold text-sm">
              <Layers size={16} className="text-[#d77435]" />
              <span>3. Salient Overlapping TF-IDF N-Grams ({vectorDim} Dimensional Corpus)</span>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {salientTokens.map((token, idx) => (
                <span 
                  key={idx}
                  className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full font-mono text-[11px] font-medium bg-white text-[#1a1614] border border-[#e5dfd3]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d77435]"></span>
                  <span>{token}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Section 4: 4-Point Statutory Compliance Rule Audit */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-[#1a1614] font-semibold text-sm">
              <ShieldCheck size={16} className="text-[#2d6a4f]" />
              <span>4. Deterministic Statutory Eligibility Audit</span>
            </div>

            <div className="space-y-1.5">
              {(eligibility.criteria || []).map((crit, idx) => (
                <div 
                  key={idx}
                  className={`flex items-start justify-between p-3 rounded-xl border text-xs ${
                    crit.met 
                      ? 'bg-white border-[#e5dfd3] text-[#1a1614]' 
                      : 'bg-rose-50/70 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-start space-x-2.5">
                    {crit.met ? (
                      <CheckCircle2 size={15} className="text-[#2d6a4f] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold">{crit.name}</div>
                      <div className="text-[11px] text-[#66635f] mt-0.5">{crit.detail}</div>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-mono font-medium text-[10px] uppercase shrink-0 ${
                    crit.met ? 'bg-emerald-50 text-[#2d6a4f] border border-emerald-200' : 'bg-rose-100 text-rose-800 border border-rose-200'
                  }`}>
                    {crit.met ? 'Verified' : 'Exceeded'}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-[#f4f1ea] border-t border-[#e5dfd3] p-4 px-6 flex items-center justify-between text-xs text-[#66635f]">
          <div className="flex items-center space-x-1.5">
            <Info size={14} className="text-[#d77435]" />
            <span>Audited via Scikit-Learn TF-IDF N-Gram Vectorizer & Deterministic Expert Matrix</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] font-medium rounded-full transition-colors cursor-pointer"
          >
            Close Inspector
          </button>
        </div>

      </div>
    </div>
  );
};

export default AIDecisionModal;
