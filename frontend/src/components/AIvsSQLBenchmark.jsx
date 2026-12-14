import { useState } from 'react';
import { 
  Database, BrainCircuit, ArrowRight, CheckCircle2, 
  XCircle, Sparkles, Scale, RefreshCw, AlertTriangle, Layers, Info
} from 'lucide-react';
import { runAIvsSQLComparison } from '../services/api';

const PRESET_SCENARIOS = [
  {
    label: 'Mandya Sugarcane Drip Borewell',
    query: 'sugarcane borewell drip irrigation subsidy',
    state: 'Karnataka',
    district: 'Mandya',
    crop: 'Sugarcane',
    land: 2.0
  },
  {
    label: 'Kolar Marginal Female Paddy',
    query: 'marginal woman farmer paddy seeds assistance',
    state: 'Karnataka',
    district: 'Kolar',
    crop: 'Paddy',
    land: 1.5
  },
  {
    label: 'Kalaburagi Dryland Pulses Insurance',
    query: 'drought pulses weather crop loss insurance',
    state: 'Karnataka',
    district: 'Kalaburagi',
    crop: 'Pulses',
    land: 3.0
  }
];

const AIvsSQLBenchmark = () => {
  const [queryText, setQueryText] = useState('sugarcane borewell drip irrigation subsidy');
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRunComparison = async (scenario = null) => {
    const sc = scenario || PRESET_SCENARIOS[selectedPreset];
    setLoading(true);
    setError(null);

    try {
      const data = await runAIvsSQLComparison({
        query_text: scenario ? scenario.query : queryText,
        state: sc.state,
        district: sc.district,
        crop_type: sc.crop,
        land_size: sc.land
      });
      setBenchmarkResult(data);
    } catch (err) {
      console.error('Benchmark execution error:', err);
      setError(err.message || 'Failed to execute comparative benchmark.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (idx) => {
    setSelectedPreset(idx);
    const p = PRESET_SCENARIOS[idx];
    setQueryText(p.query);
    handleRunComparison(p);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e5dfd3] shadow-xs overflow-hidden p-6 sm:p-8 space-y-6">
      
      {/* Component Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-dashed border-[#e5dfd3] pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.12em] bg-[#fdf4ee] text-[#d77435] border border-[#d77435]/30">
            <Scale size={12} className="text-[#d77435]" />
            <span>Academic Scientific Benchmark</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1a1614] tracking-[-0.02em]">
            Traditional SQL Database vs. Hyperlocal AI Engine
          </h2>
          <p className="text-xs sm:text-sm text-[#66635f] max-w-2xl leading-relaxed">
            Live empirical comparison demonstrating why relational keyword searches (<code className="font-mono text-[#d77435] bg-[#fdf4ee] px-1.5 py-0.5 rounded border border-[#d77435]/20">SQL ILIKE</code>) fail smallholders due to administrative vocabulary divergence, and how our AI semantic vector space resolves it.
          </p>
        </div>

        <button
          onClick={() => handleRunComparison()}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] text-xs font-medium rounded-full transition-all hover:-translate-y-0.5 cursor-pointer shrink-0 disabled:opacity-50"
        >
          {loading ? <RefreshCw size={14} className="animate-spin text-[#d77435]" /> : <BrainCircuit size={14} className="text-[#d77435]" />}
          <span>{loading ? 'Evaluating Model...' : 'Run Live Benchmark'}</span>
        </button>
      </div>

      {/* Preset Scenario Selectors */}
      <div className="space-y-2">
        <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#66635f]">
          Select or Test a Real Agricultural Archetype:
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_SCENARIOS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSelectPreset(idx)}
              className={`px-3.5 py-2 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                selectedPreset === idx
                  ? 'bg-[#1a1614] text-[#fafbf7] border-[#1a1614]'
                  : 'bg-[#f4f1ea] hover:bg-[#ebe6da] text-[#1a1614] border-[#e5dfd3]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Query Bar */}
      <div className="flex gap-2">
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Enter farmer need query (e.g., drip borewell subsidy)..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#faf8f3] border border-[#e5dfd3] text-xs sm:text-sm text-[#1a1614] placeholder:text-[#989693] focus:outline-none focus:ring-2 focus:ring-[#d77435]/40 focus:border-[#d77435]"
        />
        <button
          onClick={() => handleRunComparison()}
          disabled={loading}
          className="px-5 py-2.5 bg-[#1a1614] hover:bg-[#26211e] text-[#fafbf7] text-xs font-medium rounded-xl transition-colors cursor-pointer shrink-0 disabled:opacity-50"
        >
          Test Query
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Comparative Columns Result Display */}
      {benchmarkResult ? (
        <div className="space-y-6 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column: Traditional SQL Database */}
            <div className="bg-[#faf8f3] border border-[#e5dfd3] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-dashed border-[#e5dfd3] pb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                    <Database size={15} />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-semibold text-[#1a1614]">1. Traditional Database (SQL)</h3>
                    <div className="text-[11px] text-[#66635f] font-mono">Lexical Keyword WHERE ILIKE</div>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-medium ${
                  benchmarkResult.sql_engine.matches_count === 0 
                    ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}>
                  {benchmarkResult.sql_engine.matches_count} Discovered
                </span>
              </div>

              {/* Limitation Callout */}
              <div className="p-3 bg-white rounded-xl border border-[#e5dfd3] text-xs text-[#66635f] leading-relaxed flex items-start space-x-2">
                <XCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#1a1614]">Lexical Barrier: </strong>
                  {benchmarkResult.sql_engine.diagnosis}
                </div>
              </div>

              {/* Results List */}
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#66635f]">
                  SQL Exact Substring Matches:
                </div>
                {benchmarkResult.sql_engine.matches_count === 0 ? (
                  <div className="p-6 text-center text-xs text-[#66635f] italic bg-white rounded-xl border border-dashed border-[#e5dfd3]">
                    0 schemes found. Government policy texts do not use exact layman words "{benchmarkResult.query}".
                  </div>
                ) : (
                  benchmarkResult.sql_engine.results.map((s, idx) => (
                    <div key={idx} className="p-2.5 bg-white rounded-xl border border-[#e5dfd3] text-xs">
                      <div className="font-semibold text-[#1a1614]">{s.title}</div>
                      <div className="text-[10px] text-[#66635f]">{s.ministry}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right Column: Hyperlocal AI Vector Model */}
            <div className="bg-[#f4f1ea] border border-[#d77435]/40 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-dashed border-[#d77435]/30 pb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#1a1614] text-[#d77435] flex items-center justify-center">
                    <BrainCircuit size={15} />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-semibold text-[#1a1614]">2. Hyperlocal AI Engine</h3>
                    <div className="text-[11px] text-[#66635f] font-mono">TF-IDF Vector Space + Agro Prior</div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full font-mono text-[11px] font-medium bg-[#1a1614] text-[#fafbf7]">
                  {benchmarkResult.ai_engine.matches_count} High-Value Matches
                </span>
              </div>

              {/* Advantage Callout */}
              <div className="p-3 bg-white rounded-xl border border-[#e5dfd3] text-xs text-[#66635f] leading-relaxed flex items-start space-x-2">
                <CheckCircle2 size={15} className="text-[#2d6a4f] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#1a1614]">Semantic Proximity: </strong>
                  {benchmarkResult.ai_engine.diagnosis}
                </div>
              </div>

              {/* AI Discovered List */}
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#66635f]">
                  AI Ranked Welfare Discoveries:
                </div>
                {benchmarkResult.ai_engine.top_results.map((s, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-[#e5dfd3] text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1a1614] text-xs leading-snug">{s.title}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#fdf4ee] text-[#d77435] border border-[#d77435]/30 font-mono font-medium text-[10px] shrink-0">
                        {s.match_percentage}% AI Match
                      </span>
                    </div>
                    {s.vector_angle_deg && (
                      <div className="text-[10px] text-[#66635f] font-mono">
                        Vector Proximity Angle: θ = {s.vector_angle_deg}°
                      </div>
                    )}
                    {s.vocabulary_bridge && s.vocabulary_bridge.length > 0 && (
                      <div className="text-[10px] text-[#1a1614] bg-[#faf8f3] border border-[#e5dfd3] px-2 py-1 rounded flex items-center space-x-1">
                        <span className="text-[#d77435]">●</span>
                        <span>Mapped "{s.vocabulary_bridge[0].farmer_concept}" → "{s.vocabulary_bridge[0].bureaucratic_term}"</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Scientific Verdict & Conference Paper Defense Box */}
          <div className="p-5 bg-[#1a1614] text-[#fafbf7] rounded-2xl border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="font-mono font-medium text-[#f2a679] flex items-center space-x-1.5">
                <Sparkles size={13} className="text-[#d77435]" />
                <span>Empirical Discovery Gain: {benchmarkResult.scientific_verdict.discovery_gain}</span>
              </div>
              <p className="text-[#989693] leading-relaxed">
                {benchmarkResult.scientific_verdict.paper_contribution_note}
              </p>
            </div>
            <div className="px-3.5 py-1.5 bg-[#1f1b19] rounded-full text-center shrink-0 border border-white/10 font-mono text-[11px] text-[#fafbf7]">
              Target: IEEE / ACM Paper
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-[#66635f] text-xs italic bg-[#faf8f3] rounded-xl border border-dashed border-[#e5dfd3]">
          Click "Run Live Benchmark" above to execute the comparative evaluation against the database corpus.
        </div>
      )}

    </div>
  );
};

export default AIvsSQLBenchmark;
