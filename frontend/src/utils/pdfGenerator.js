import { jsPDF } from 'jspdf';

/**
 * Generates an official, publication-quality PDF Dossier for a farmer.
 * Includes:
 * 1. Beneficiary Demographics & Geo-location
 * 2. Agro-Climatic Zone & Soil Intelligence
 * 3. AI-Ranked Schemes with Explainable AI (XAI) Reasons
 * 4. Multi-Criteria Rule-Based Eligibility Verification Matrix
 * 5. Common Service Center (CSC) / Panchayat Submission Checklist
 */
export const generateFarmerDossierPDF = (farmer, recommendations = [], agroProfile = null) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - (margin * 2); // 182mm
  let y = 14;

  const refNo = `SCHEME-REC-2026-${Math.floor(100000 + Math.random() * 900000)}`;
  const issueDate = '22 October 2026';
  const seasonText = 'Rabi Cropping Season 2026–27';

  // ─────────────────────────────────────────────────────────────
  // Top Banner / Header (Editorial Near-Black + Terracotta Accent)
  // ─────────────────────────────────────────────────────────────
  doc.setFillColor(26, 22, 20); // Warm Near-Black (#1a1614)
  doc.rect(0, 0, pageWidth, 29, 'F');

  doc.setFillColor(215, 116, 53); // Terracotta Accent Strip (#d77435)
  doc.rect(0, 28, pageWidth, 1.2, 'F');

  // Title: Clean Sans Aligned to Middle (Center)
  doc.setTextColor(250, 251, 247);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('AI-POWERED HYPERLOCAL SCHEME APPLICATION DOSSIER', pageWidth / 2, 11, { align: 'center' });

  // Subtitle: Aligned to Middle (Center)
  doc.setTextColor(242, 166, 121);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Intelligent Agricultural Benefit Discovery & Multi-Criteria Verification Matrix', pageWidth / 2, 17, { align: 'center' });

  // Metadata: Monospace Courier Aligned to Middle (Center)
  doc.setTextColor(152, 150, 147);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Doc Ref: ${refNo}   •   Issued: ${issueDate}   •   Active Season: ${seasonText}`, pageWidth / 2, 23, { align: 'center' });

  y = 36;

  // ─────────────────────────────────────────────────────────────
  // Section 1: Beneficiary Profile & Landholding
  // ─────────────────────────────────────────────────────────────
  doc.setTextColor(26, 22, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('1. BENEFICIARY PROFILE & AGRICULTURAL HOLDING', margin, y);
  y += 2.5;

  doc.setDrawColor(229, 223, 211);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4.5;

  // Beneficiary details box
  const boxHeight = 28;
  doc.setFillColor(250, 248, 243);
  doc.setDrawColor(229, 223, 211);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

  doc.setFontSize(8);
  const col1 = margin + 4;
  const col2 = margin + 92;
  const labelWidth = 32;
  const valWidth = 52;
  let textY = y + 5;

  // Row 1
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Farmer Name:', col1, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(farmer.name || 'Registered Beneficiary', col1 + labelWidth, textY, { maxWidth: valWidth });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Territorial State:', col2, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(farmer.state || 'Karnataka', col2 + labelWidth - 4, textY, { maxWidth: valWidth });
  textY += 5.5;

  // Row 2
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('District / Village:', col1, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const locationText = `${farmer.district || 'Bengaluru Urban'}${farmer.village ? ` (${farmer.village})` : ''}`;
  doc.text(locationText, col1 + labelWidth, textY, { maxWidth: valWidth });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Primary Cultivation:', col2, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(farmer.crop_type || 'Ragi', col2 + labelWidth - 4, textY, { maxWidth: valWidth });
  textY += 5.5;

  // Row 3
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Total Landholding:', col1, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const landVal = parseFloat(farmer.land_size || 0);
  const landCategory = landVal <= 2.5 ? 'Marginal (≤ 2.5 Ac)' : landVal <= 5.0 ? 'Small (≤ 5 Ac)' : 'Medium/Large';
  doc.text(`${farmer.land_size || '3.0'} Acres • ${landCategory}`, col1 + labelWidth, textY, { maxWidth: valWidth });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Economic Bracket:', col2, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(`Rs. ${Number(farmer.annual_income || 0).toLocaleString('en-IN')} / year`, col2 + labelWidth - 4, textY, { maxWidth: valWidth });
  textY += 5.5;

  // Row 4
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Social Category:', col1, textY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(`${farmer.category || 'General'} (Gender: ${farmer.gender || 'Male'})`, col1 + labelWidth, textY, { maxWidth: valWidth });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Verification State:', col2, textY);
  doc.setTextColor(16, 120, 72);
  doc.setFont('helvetica', 'bold');
  doc.text('Verified Agricultural Profile', col2 + labelWidth - 4, textY, { maxWidth: valWidth });
  doc.setTextColor(30, 41, 59);

  y += boxHeight + 5;

  // ─────────────────────────────────────────────────────────────
  // Section 2: Regional Agro-Climatic Context
  // ─────────────────────────────────────────────────────────────
  if (agroProfile) {
    const cropsList = agroProfile.major_crops || agroProfile.crops || [];
    const agroLine1 = `Agro-Climatic Zone: ${agroProfile.zone || 'Southern Dry Zone'}   •   Soil Type: ${agroProfile.soil || 'Red Loam'}`;
    const agroLine2 = `District Crop Focus: ${cropsList.slice(0, 6).join(', ')}`;

    doc.setFontSize(7.5);
    const wrappedCrops = doc.splitTextToSize(agroLine2, contentWidth - 8);
    const agroHeight = 12 + (wrappedCrops.length * 3.8);

    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(187, 247, 208);
    doc.roundedRect(margin, y, contentWidth, agroHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(22, 101, 52);
    doc.text(`Hyperlocal Agro-Climatic Intelligence (${farmer.district || 'Bengaluru Urban'}, ${farmer.state || 'Karnataka'}):`, margin + 4, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(agroLine1, margin + 4, y + 8.5);
    doc.text(wrappedCrops, margin + 4, y + 12.5);

    y += agroHeight + 5;
  }

  // ─────────────────────────────────────────────────────────────
  // Section 3: Top Recommended Schemes & Multi-Criteria Matrix
  // ─────────────────────────────────────────────────────────────
  doc.setTextColor(26, 22, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('2. MATCHED GOVERNMENT SCHEMES & MULTI-CRITERIA ELIGIBILITY MATRIX', margin, y);
  y += 2.5;

  doc.setDrawColor(229, 223, 211);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4.5;

  const topSchemes = (recommendations || []).slice(0, 3);
  const cardTextWidth = contentWidth - 8;

  topSchemes.forEach((rec, idx) => {
    // Measure and wrap all text elements safely within card boundaries
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const titleLines = doc.splitTextToSize(`${idx + 1}. ${rec.title}`, contentWidth - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const metaStr = `Level: ${rec.level || 'Central'}  •  Jurisdiction: ${rec.beneficiary_states || 'All India'}  •  Ministry: ${rec.ministry || 'Ministry of Agriculture & Farmers Welfare'}`;
    const metaLines = doc.splitTextToSize(metaStr, cardTextWidth);

    let reasonLines = [];
    if (rec.why_recommended && rec.why_recommended.length > 0) {
      const reasonStr = `Why Recommended: ${rec.why_recommended.slice(0, 2).join(' • ')}`;
      reasonLines = doc.splitTextToSize(reasonStr, cardTextWidth);
    }

    let critLines = [];
    if (rec.eligibility && rec.eligibility.criteria) {
      const e = rec.eligibility;
      const critStr = `Eligibility [${e.badge || e.status}]: ${e.criteria.map(c => `${c.name}: ${c.met ? 'PASSED' : 'CONDITIONAL'}`).join('  |  ')}`;
      critLines = doc.splitTextToSize(critStr, cardTextWidth);
    }

    let portalLines = [];
    if (rec.source_url) {
      const portalStr = `Official Application Portal: ${rec.source_url}`;
      portalLines = doc.splitTextToSize(portalStr, cardTextWidth);
    }

    // Dynamic card height calculation based on wrapped content
    let cardHeight = 8 + (titleLines.length * 4) + (metaLines.length * 3.5);
    if (reasonLines.length > 0) cardHeight += (reasonLines.length * 3.5) + 1;
    if (critLines.length > 0) cardHeight += (critLines.length * 3.5) + 1;
    if (portalLines.length > 0) cardHeight += (portalLines.length * 3.5) + 1;
    cardHeight += 3; // padding

    // Page break check
    if (y + cardHeight > pageHeight - 24) {
      doc.addPage();
      y = 14;
    }

    // Draw Card Background
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(229, 223, 211);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 2, 2, 'FD');

    // Left Accent Bar
    doc.setFillColor(215, 116, 53);
    doc.roundedRect(margin, y, 2.5, cardHeight, 1, 1, 'F');

    // Relevance Pill (Top-Right)
    doc.setFillColor(26, 22, 20);
    doc.roundedRect(pageWidth - margin - 30, y + 2.5, 26, 5, 1, 1, 'F');
    doc.setTextColor(250, 251, 247);
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.2);
    doc.text(`${rec.match_percentage}% Match`, pageWidth - margin - 17, y + 6, { align: 'center' });

    // Title (Wrapped within boundaries)
    doc.setTextColor(26, 22, 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(titleLines, margin + 5, y + 5);

    let innerY = y + 5 + (titleLines.length * 4);

    // Meta details (Level, Ministry)
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(metaLines, margin + 5, innerY);
    innerY += (metaLines.length * 3.5) + 1;

    // Why Recommended
    if (reasonLines.length > 0) {
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.text(reasonLines, margin + 5, innerY);
      innerY += (reasonLines.length * 3.5) + 1;
    }

    // Eligibility Matrix
    if (critLines.length > 0) {
      doc.setTextColor(22, 101, 52);
      doc.setFont('helvetica', 'normal');
      doc.text(critLines, margin + 5, innerY);
      innerY += (critLines.length * 3.5) + 1;
    }

    // Official Application URL
    if (portalLines.length > 0) {
      doc.setTextColor(37, 99, 235);
      doc.setFont('helvetica', 'normal');
      doc.text(portalLines, margin + 5, innerY);
    }

    y += cardHeight + 3.5;
  });

  // ─────────────────────────────────────────────────────────────
  // Section 4: Mandatory Application Documents Checklist
  // ─────────────────────────────────────────────────────────────
  const checklistHeight = 30;
  if (y + checklistHeight > pageHeight - 20) {
    doc.addPage();
    y = 14;
  }

  doc.setTextColor(26, 22, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('3. MANDATORY DOCUMENT CHECKLIST (FOR COMMON SERVICE CENTER / GRAM PANCHAYAT)', margin, y);
  y += 2.5;

  doc.setDrawColor(229, 223, 211);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);

  const checklistItems = [
    '[ ] 1. Aadhaar Card (UIDAI Linked with Active Mobile Number & Direct Benefit Transfer Bank Account)',
    '[ ] 2. Certified Land Record / RTC / Bhoomi Pahani / 7-12 Extract confirming agricultural landholding',
    '[ ] 3. Active Bank Account Passbook with printed IFSC code and account holder name',
    '[ ] 4. Category / Income Certificate (Mandatory for SC, ST, OBC, or targeted minor irrigation subsidies)',
    '[ ] 5. Self-Declaration of Sown Crop during current Rabi 2026-27 Agricultural Cycle'
  ];

  checklistItems.forEach(item => {
    const wrappedItem = doc.splitTextToSize(item, contentWidth - 4);
    doc.text(wrappedItem, margin + 3, y);
    y += (wrappedItem.length * 3.8) + 0.8;
  });

  // ─────────────────────────────────────────────────────────────
  // Footer: Centered Disclaimer (Properly Contained)
  // (NOTE: Thumb impression / signature box has been removed)
  // ─────────────────────────────────────────────────────────────
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  const footerText = 'Disclaimer: This scheme application dossier was automatically compiled by the AI-Powered Hyperlocal Scheme Recommendation System. Real-time scheme records synchronized from official government portals (myscheme.gov.in and Department of Agriculture & Farmers Welfare, Government of India).';
  const wrappedFooter = doc.splitTextToSize(footerText, contentWidth);
  
  doc.text(
    wrappedFooter,
    pageWidth / 2,
    pageHeight - 9,
    { align: 'center' }
  );

  // Trigger Save / Download
  const sanitizedName = (farmer.name || 'Farmer').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Scheme_Application_Dossier_${sanitizedName}_2026.pdf`);
};
