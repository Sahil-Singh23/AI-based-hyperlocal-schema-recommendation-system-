const nodemailer = require('nodemailer');

// In-memory store of recent email notifications (for admin & dashboard visibility)
const emailLogs = [];

function logEmailDispatch(entry) {
  emailLogs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    timestamp: new Date().toISOString(),
    timeFormatted: new Date().toLocaleTimeString('en-IN', { hour12: false }),
    ...entry
  });
  if (emailLogs.length > 100) {
    emailLogs.pop();
  }
}

function getEmailLogs() {
  return [...emailLogs];
}

// Cached transporter or test transporter
let cachedTransporter = null;
let isEthereal = false;

async function getTransporter() {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, isEthereal };
  }

  // Option A: User provided SMTP credentials (e.g. free Gmail App Password in .env)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    isEthereal = false;
    console.log(`[MAILER] Configured custom SMTP transporter (${process.env.SMTP_USER})`);
    return { transporter: cachedTransporter, isEthereal: false };
  }

  // Option B: 100% Free Zero-Cost Ethereal Test Account (Auto-generated on demand)
  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    isEthereal = true;
    console.log(`[MAILER] 100% Free Ethereal SMTP initialized. Demo test mailbox: ${testAccount.user}`);
    return { transporter: cachedTransporter, isEthereal: true };
  } catch (err) {
    console.error('[MAILER] Failed to create Ethereal test account:', err.message);
    throw err;
  }
}

/**
 * Builds responsive, publication-quality HTML email for Farmer Scheme Dossier
 */
function buildDossierHtml(farmer, recommendations = [], agroProfile = null) {
  const farmerName = farmer.name || 'Valued Farmer';
  const state = farmer.state || 'Karnataka';
  const district = farmer.district || 'Bengaluru Urban';
  const crop = farmer.crop_type || 'Ragi';
  const land = farmer.land_size ? `${farmer.land_size} Acres` : 'Smallholder';
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const schemesHtml = recommendations.slice(0, 5).map((scheme, idx) => {
    const matchPct = scheme.match_percentage || Math.round((scheme.score || 0.8) * 100);
    const whyList = (scheme.why_recommended || [])
      .slice(0, 3)
      .map(r => `<li style="margin: 3px 0; font-size: 13px; color: #334155;">✨ ${r}</li>`)
      .join('');

    const portalUrl = scheme.source_url || 'https://www.myscheme.gov.in';

    return `
      <div style="background: #ffffff; border: 1px solid #e5dfd3; border-radius: 14px; padding: 18px; margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
          <div style="font-family: 'Geist Mono', ui-monospace, monospace; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #d77435; letter-spacing: 0.08em;">
            Rank #${idx + 1} · ${scheme.level || 'Central'} Scheme
          </div>
          <span style="background: #1a1614; color: #fafbf7; font-family: 'Geist Mono', ui-monospace, monospace; font-weight: 600; font-size: 11px; padding: 3px 10px; border-radius: 9999px;">
            ${matchPct}% AI Match
          </span>
        </div>
        <h3 style="margin: 4px 0 8px 0; font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif; font-size: 16px; font-weight: 700; color: #1a1614; line-height: 1.3;">
          ${scheme.title}
        </h3>
        <p style="margin: 0 0 12px 0; font-size: 13px; color: #66635f; line-height: 1.5;">
          ${(scheme.description || '').substring(0, 180)}...
        </p>
        
        <div style="background: #faf8f3; border: 1px solid #e5dfd3; border-radius: 10px; padding: 10px 14px; margin-bottom: 12px;">
          <div style="font-family: 'Geist Mono', ui-monospace, monospace; font-size: 10px; font-weight: 600; color: #66635f; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px;">
            Explainable AI (XAI) Attribution:
          </div>
          <ul style="margin: 0; padding-left: 16px;">
            ${whyList || '<li style="font-size: 13px; color: #1a1614;">Matched based on your crop and geographic zone</li>'}
          </ul>
        </div>

        <div style="text-align: right;">
          <a href="${portalUrl}" target="_blank" style="display: inline-block; background: #1a1614; color: #fafbf7; font-weight: 600; font-size: 12px; text-decoration: none; padding: 8px 18px; border-radius: 9999px;">
            View Scheme Details & Apply →
          </a>
        </div>
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Your AI Farmer Scheme Recommendations</title>
    </head>
    <body style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #faf8f3; color: #1a1614; margin: 0; padding: 20px;">
      <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5dfd3;">
        
        <!-- Header Banner -->
        <div style="background: #1a1614; padding: 28px 24px; color: #fafbf7; text-align: center; border-bottom: 2px solid #d77435;">
          <div style="font-size: 26px; margin-bottom: 6px;">🌾</div>
          <h1 style="margin: 0; font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif; font-size: 21px; font-weight: 700; letter-spacing: -0.02em; color: #fafbf7;">
            AI-Powered Hyperlocal Welfare Dossier
          </h1>
          <p style="margin: 6px 0 0 0; font-size: 13px; color: #989693;">
            Personalized Agricultural Scheme Discovery & Advisory
          </p>
          <div style="display: inline-block; margin-top: 12px; background: #1f1b19; border: 1px solid rgba(255,255,255,0.12); color: #f2a679; border-radius: 9999px; padding: 4px 12px; font-family: 'Geist Mono', ui-monospace, monospace; font-size: 11px; font-weight: 500;">
            Issued on: ${dateStr}
          </div>
        </div>

        <!-- Body Content -->
        <div style="padding: 24px;">
          <p style="font-size: 15px; color: #1a1614; margin-top: 0;">
            Namaste <strong>${farmerName}</strong>,
          </p>
          <p style="font-size: 14px; color: #66635f; line-height: 1.55;">
            Our <strong style="color: #1a1614;">AI Hyperlocal Recommendation Engine</strong> has analyzed your farm profile, regional soil conditions, and active cropping season. Here are your highest-matching government subsidy and welfare programs:
          </p>

          <!-- Farmer Profile Chip Box -->
          <div style="background: #faf8f3; border: 1px solid #e5dfd3; border-radius: 12px; padding: 12px 16px; margin: 18px 0;">
            <div style="font-family: 'Geist Mono', ui-monospace, monospace; font-size: 10px; font-weight: 600; color: #d77435; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              Your Evaluated Profile:
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; color: #1a1614;">
              <span><strong>Location:</strong> ${district}, ${state}</span> · 
              <span><strong>Crop:</strong> ${crop}</span> · 
              <span><strong>Land:</strong> ${land}</span>
            </div>
          </div>

          <!-- Schemes List -->
          <div style="margin-top: 24px;">
            <h2 style="font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif; font-size: 16px; font-weight: 700; color: #1a1614; margin-bottom: 14px; border-bottom: 1px dashed #e5dfd3; padding-bottom: 6px;">
              Top Verified Government Schemes (${recommendations.length} Matched):
            </h2>
            ${schemesHtml}
          </div>

          <!-- Application Advisory Box -->
          <div style="background: #fdf4ee; border-left: 3px solid #d77435; padding: 14px 16px; border-radius: 0 10px 10px 0; margin-top: 24px;">
            <div style="font-size: 13px; font-weight: 600; color: #1a1614; margin-bottom: 4px;">
              Application Checklist:
            </div>
            <p style="font-size: 12px; color: #66635f; margin: 0; line-height: 1.5;">
              Carry your Aadhaar Card, Land Record (Pahani / RTC), Bank Passbook with NPCI Aadhaar seeding, and Caste/Income Certificate to your nearest Gram Panchayat or Common Service Center (CSC).
            </p>
          </div>

          <!-- Helpline Support -->
          <div style="margin-top: 28px; padding-top: 18px; border-top: 1px dashed #e5dfd3; text-align: center;">
            <div style="font-size: 12px; color: #66635f;">
              Need help? Call the National Kisan Call Centre (Toll-Free): <strong style="color: #d77435;">1800-180-1551</strong>
            </div>
            <p style="font-family: 'Geist Mono', ui-monospace, monospace; font-size: 11px; color: #989693; margin-top: 6px;">
              Generated autonomously by AI-Based Hyperlocal Scheme Recommendation System.
            </p>
          </div>
        </div>

      </div>
    </body>
    </html>
  `;
}

/**
 * Builds responsive HTML alert email for a newly discovered matching scheme
 */
function buildNewSchemeAlertHtml(farmer, scheme, matchScore, reasons = []) {
  const farmerName = farmer.name || 'Valued Farmer';
  const matchPct = matchScore ? Math.round(matchScore * 100) : 92;
  const portalUrl = scheme.source_url || 'https://www.myscheme.gov.in';

  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><title>New Scheme Alert</title></head>
    <body style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #faf8f3; color: #1a1614; padding: 20px;">
      <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #e5dfd3;">
        <div style="background: #1a1614; padding: 22px; color: #fafbf7; text-align: center; border-bottom: 2px solid #d77435;">
          <h2 style="margin: 0; font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif; font-size: 19px; font-weight: 700;">New Government Scheme Match</h2>
        </div>
        <div style="padding: 24px;">
          <p style="font-size: 14px; color: #1a1614;">Hello <strong>${farmerName}</strong>,</p>
          <p style="font-size: 14px; color: #66635f;">
            A newly published or updated agricultural welfare scheme matches your declared crop (<strong style="color: #1a1614;">${farmer.crop_type || 'Crops'}</strong>) and region (<strong style="color: #1a1614;">${farmer.district || 'Your District'}</strong>):
          </p>
          
          <div style="background: #faf8f3; border: 1px solid #e5dfd3; border-radius: 10px; padding: 16px; margin: 16px 0;">
            <div style="font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif; font-weight: 700; color: #1a1614; font-size: 16px; margin-bottom: 4px;">
              ${scheme.title}
            </div>
            <div style="font-family: 'Geist Mono', ui-monospace, monospace; font-size: 11px; color: #d77435; margin-bottom: 8px;">
              AI Relevance Score: <strong>${matchPct}% Match</strong>
            </div>
            <p style="font-size: 13px; color: #66635f; margin: 0;">
              ${(scheme.description || '').substring(0, 200)}...
            </p>
          </div>

          <div style="text-align: center; margin: 24px 0;">
            <a href="${portalUrl}" style="background: #1a1614; color: #fafbf7; text-decoration: none; padding: 10px 22px; border-radius: 9999px; font-weight: 600; font-size: 13px;">
              Apply on Government Portal →
            </a>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Dispatch Scheme Recommendation Dossier to farmer's email
 */
async function sendDossierEmail(toEmail, farmer, recommendations, agroProfile) {
  if (!toEmail) {
    throw new Error('Farmer email address is required.');
  }

  const { transporter, isEthereal: usingEthereal } = await getTransporter();
  const htmlContent = buildDossierHtml(farmer, recommendations, agroProfile);

  const mailOptions = {
    from: process.env.SMTP_FROM || '"AI Kisan Welfare Portal" <no-reply@kisan-welfare.gov.in>',
    to: toEmail.trim(),
    subject: `🌾 Your Verified Agricultural Scheme Dossier (${farmer.district || 'Karnataka'})`,
    html: htmlContent
  };

  const info = await transporter.sendMail(mailOptions);
  const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) : null;

  logEmailDispatch({
    type: 'DOSSIER_DISPATCH',
    recipientEmail: toEmail,
    recipientName: farmer.name || 'Farmer',
    subject: mailOptions.subject,
    messageId: info.messageId,
    previewUrl,
    isEthereal: usingEthereal,
    status: 'Delivered'
  });

  console.log(`[MAILER] Scheme dossier sent to ${toEmail}. MessageID: ${info.messageId}`);
  if (previewUrl) {
    console.log(`[MAILER] 📧 Free Test Email Live Web Preview: ${previewUrl}`);
  }

  return {
    success: true,
    messageId: info.messageId,
    previewUrl,
    isEthereal: usingEthereal,
    message: usingEthereal 
      ? `Email sent successfully! (Free demo mode: view live email at preview link)`
      : `Scheme dossier email sent successfully to ${toEmail}.`
  };
}

/**
 * Dispatch New Scheme Alert to farmer's email
 */
async function sendNewSchemeAlertEmail(toEmail, farmer, scheme, matchScore, reasons) {
  if (!toEmail) return null;

  const { transporter, isEthereal: usingEthereal } = await getTransporter();
  const htmlContent = buildNewSchemeAlertHtml(farmer, scheme, matchScore, reasons);

  const mailOptions = {
    from: process.env.SMTP_FROM || '"AI Kisan Welfare Alerts" <alerts@kisan-welfare.gov.in>',
    to: toEmail.trim(),
    subject: `🔔 New Agricultural Scheme Available: ${scheme.title}`,
    html: htmlContent
  };

  const info = await transporter.sendMail(mailOptions);
  const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) : null;

  logEmailDispatch({
    type: 'NEW_SCHEME_ALERT',
    recipientEmail: toEmail,
    recipientName: farmer.name || 'Farmer',
    subject: mailOptions.subject,
    schemeTitle: scheme.title,
    messageId: info.messageId,
    previewUrl,
    isEthereal: usingEthereal,
    status: 'Delivered'
  });

  return { success: true, messageId: info.messageId, previewUrl };
}

/**
 * Dispatch Test Email for Demo or Defense
 */
async function sendTestNotificationEmail(toEmail, farmerName = 'Valued Farmer') {
  if (!toEmail) throw new Error('Email address is required.');

  const mockFarmer = {
    name: farmerName,
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    crop_type: 'Ragi',
    land_size: 3.0
  };

  const mockRecs = [
    {
      title: 'Pradhan Mantri Krishi Sinchayee Yojana (PMKSY) - Micro Irrigation',
      description: 'Provides up to 90% capital subsidy for drip and sprinkler irrigation installations for small and marginal farmers.',
      match_percentage: 96,
      level: 'Central',
      why_recommended: ['Direct crop match for Ragi cultivation', 'High priority for 3.0 acre landholding category', 'Water conservation priority for semi-arid agro-zone']
    },
    {
      title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY) - Rabi Season',
      description: 'Comprehensive risk insurance coverage against yield loss and post-harvest damages due to non-preventable natural risks.',
      match_percentage: 91,
      level: 'Central',
      why_recommended: ['Active enrollment window for current Rabi cropping calendar', 'Universal coverage for smallholder cereal farmers']
    }
  ];

  return await sendDossierEmail(toEmail, mockFarmer, mockRecs, null);
}

module.exports = {
  sendDossierEmail,
  sendNewSchemeAlertEmail,
  sendTestNotificationEmail,
  getEmailLogs
};
