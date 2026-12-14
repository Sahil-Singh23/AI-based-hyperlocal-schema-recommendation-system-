const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');

// Import jsPDF from frontend node_modules
const { jsPDF } = require('../frontend/node_modules/jspdf');

const sampleFarmer = {
  id: 101,
  name: "Ramesh Patil",
  state: "Karnataka",
  district: "Mandya",
  village: "Maddur",
  crop_type: "Sugarcane",
  land_size: 2.0,
  annual_income: 120000,
  category: "General",
  gender: "Male",
  age: 45
};

const sampleRecs = [
  {
    scheme_id: 5905,
    title: "Karnataka Sugarcane Subsurface Drip & Mechanization Initiative",
    match_percentage: 24.04,
    score: 0.24,
    description: "Karnataka State program for sugarcane growers offering up to 90% capital subsidy for subsurface micro-irrigation.",
    why_recommended: ["Official State Scheme for Karnataka", "Direct match for your crop: Sugarcane", "Water/Irrigation support"],
    eligibility: {
      status: "Fully Eligible",
      badge: "100% Eligible",
      met_count: 4,
      total_criteria: 4,
      criteria: [
        { name: "Landholding Limit", met: true, detail: "Farmer land: 2.0 acres" },
        { name: "Crop Alignment", met: true, detail: "Target crop: Sugarcane" },
        { name: "State / District Scope", met: true, detail: "Applicable in Karnataka" },
        { name: "Social Category", met: true, detail: "Universal Category" }
      ]
    }
  },
  {
    scheme_id: 102,
    title: "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY - Per Drop More Crop)",
    match_percentage: 19.82,
    score: 0.20,
    description: "Centrally sponsored scheme focused on micro-irrigation systems.",
    why_recommended: ["National Central Government Scheme (All India)", "Irrigation water management"],
    eligibility: {
      status: "Fully Eligible",
      badge: "100% Eligible",
      met_count: 4,
      total_criteria: 4,
      criteria: [
        { name: "Landholding Limit", met: true, detail: "Universal" },
        { name: "Crop Alignment", met: true, detail: "All field crops" },
        { name: "State / District Scope", met: true, detail: "All India" },
        { name: "Social Category", met: true, detail: "Open to all" }
      ]
    }
  }
];

function generateTestDossier(farmer, recommendations) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 14;

  // Header Banner
  doc.setFillColor(16, 120, 72);
  doc.rect(0, 0, pageWidth, 29, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('AI-POWERED HYPERLOCAL SCHEME APPLICATION DOSSIER', pageWidth / 2, 11, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Intelligent Agricultural Benefit Discovery & Multi-Criteria Verification Matrix', pageWidth / 2, 17, { align: 'center' });

  // Section 1: Beneficiary Profile
  y = 36;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('1. BENEFICIARY PROFILE & AGRICULTURAL HOLDING', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Farmer Name: ${farmer.name} | State: ${farmer.state} | District: ${farmer.district}`, margin, y);
  y += 5;
  doc.text(`Crop: ${farmer.crop_type} | Land: ${farmer.land_size} Acres | Income: Rs. ${farmer.annual_income}`, margin, y);

  // Section 2: Recommended Schemes
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('2. AI-RANKED AGRICULTURAL SCHEMES & EXPLANATIONS', margin, y);
  y += 6;

  recommendations.forEach((rec, idx) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`${idx + 1}. ${rec.title} [Match: ${rec.match_percentage}%]`, margin, y);
    y += 5;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.text(`Reasons: ${rec.why_recommended.join(' | ')}`, margin + 4, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`Eligibility: ${rec.eligibility.status} (${rec.eligibility.badge})`, margin + 4, y);
    y += 7;
  });

  return doc.output('arraybuffer');
}

function runBenchmark(iterations = 25) {
  const times = [];
  let lastBuffer = null;

  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now();
    lastBuffer = generateTestDossier(sampleFarmer, sampleRecs);
    const t1 = performance.now();
    times.push(t1 - t0);
  }

  // Save sample PDF to benchmark directory
  const outputPath = path.join(__dirname, 'sample_generated_dossier.pdf');
  fs.writeFileSync(outputPath, Buffer.from(lastBuffer));

  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  times.sort((a, b) => a - b);
  const median = times[Math.floor(times.length / 2)];
  const p95 = times[Math.floor(times.length * 0.95)];
  const min = times[0];
  const max = times[times.length - 1];

  const result = {
    iterations,
    pdf_size_bytes: lastBuffer.byteLength,
    output_file: outputPath,
    mean_ms: Math.round(mean * 100) / 100,
    median_ms: Math.round(median * 100) / 100,
    p95_ms: Math.round(p95 * 100) / 100,
    min_ms: Math.round(min * 100) / 100,
    max_ms: Math.round(max * 100) / 100
  };

  console.log(JSON.stringify(result));
}

runBenchmark();
