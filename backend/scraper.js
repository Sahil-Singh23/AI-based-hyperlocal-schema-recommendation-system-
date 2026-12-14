require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

let supabase = null;
if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey);
} else {
  console.warn('WARNING: Supabase URL or Key is missing.');
}

const FALLBACK_FILE = path.join(__dirname, 'data', 'fallback_schemes.json');
const TARGET_CATEGORY = 'Agriculture%2CRural%20%26%20Environment';

// In-memory sync audit log ring buffer (last 200 events)
const syncLogs = [];

function logSync(level, message) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', { hour12: false });
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    timestamp: timeStr,
    iso: now.toISOString(),
    level: level.toUpperCase(), // 'INFO', 'SUCCESS', 'WARN', 'ERROR', 'STEP'
    message
  };
  syncLogs.push(entry);
  if (syncLogs.length > 250) {
    syncLogs.shift();
  }
  console.log(`[SYNC][${entry.level}][${entry.timestamp}] ${message}`);
  return entry;
}

function getSyncLogs() {
  return [...syncLogs];
}

// Initialize boot log
logSync('INFO', 'Scraper subsystem initialized. Ready for government scheme synchronization.');

// ─────────────────────────────────────────────────────────────
// Helper: upsert batch of normalized scheme records
// ─────────────────────────────────────────────────────────────
async function upsertBatch(records, existingMap) {
  let inserted = 0;
  let updated = 0;

  const validRecords = records.filter(r => r && r.slug);
  if (validRecords.length === 0) return { inserted: 0, updated: 0 };

  for (const r of validRecords) {
    if (existingMap[r.slug]) {
      updated++;
    } else {
      inserted++;
    }
  }

  const { data, error } = await supabase
    .from('schemes')
    .upsert(validRecords, { onConflict: 'slug' })
    .select('id, slug');

  if (error) {
    console.error('Batch upsert error:', error.message);
  } else if (data) {
    for (const item of data) {
      existingMap[item.slug] = item.id;
    }
  }

  return { inserted, updated };
}

// ─────────────────────────────────────────────────────────────
// Helper to transform raw myScheme API item to DB record
// ─────────────────────────────────────────────────────────────
function mapMySchemeItem(item) {
  const f = item.fields || {};
  const title = (f.schemeName || '').trim();
  if (!title) return null;

  const slug = 'ms-' + (f.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  const tagsArray = Array.isArray(f.tags) ? f.tags : [];
  const statesArray = Array.isArray(f.beneficiaryState) ? f.beneficiaryState : ['All'];
  const categoryStr = Array.isArray(f.schemeCategory)
    ? f.schemeCategory.join(', ')
    : (f.schemeCategory || 'Agriculture,Rural & Environment');

  let closeDate = null;
  if (f.schemeCloseDate) {
    try {
      closeDate = new Date(f.schemeCloseDate).toISOString().split('T')[0];
    } catch (_) {}
  }

  return {
    title,
    short_title: f.schemeShortTitle || null,
    description: f.briefDescription || '',
    ministry: f.nodalMinistryName || 'Government of India',
    category: categoryStr,
    tags: tagsArray.join(', '),
    tags_array: tagsArray,
    beneficiary_states: statesArray.join(', '),
    beneficiary_states_array: statesArray,
    level: f.level || 'Central',
    scheme_for: f.schemeFor || 'Individual',
    slug,
    close_date: closeDate,
    source: 'myscheme.gov.in',
    source_url: `https://www.myscheme.gov.in/schemes/${f.slug || ''}`,
    last_updated: new Date().toISOString()
  };
}

// ─────────────────────────────────────────────────────────────
// Primary Source: Scrapes ONLY Agriculture, Rural & Environment
// from myscheme.gov.in and automatically updates the fallback file
// ─────────────────────────────────────────────────────────────
async function fetchMySchemeAgriculture(existingMap) {
  let totalAdded = 0;
  let totalUpdated = 0;
  const PAGE_SIZE = 100;
  let from = 0;
  let totalAvailable = null;
  const scrapedSchemes = [];

  logSync('STEP', 'Connecting to myscheme.gov.in REST Search API (Category: Agriculture, Rural & Environment)...');

  while (true) {
    try {
      const url = `https://www.myscheme.gov.in/api/apisetu/search/schemes?lang=en&q=%5B%7B%22identifier%22%3A%22schemeCategory%22%2C%22value%22%3A%22${TARGET_CATEGORY}%22%7D%5D&keyword=&sort=&from=${from}&size=${PAGE_SIZE}`;

      logSync('INFO', `Requesting batch offset ${from} (Window size: ${PAGE_SIZE})...`);

      const response = await axios.get(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; FYP-SchemeBot/1.0)'
        },
        timeout: 20000
      });

      const hitsData = response.data?.data?.hits;
      if (!hitsData) {
        logSync('WARN', `No hits payload returned at offset ${from}.`);
        break;
      }

      if (totalAvailable === null) {
        totalAvailable = hitsData.page?.total || 0;
        logSync('SUCCESS', `Portal reported ${totalAvailable} total schemes in Agriculture & Rural category.`);
      }

      const items = hitsData.items || [];
      if (items.length === 0) {
        logSync('INFO', 'Reached end of available records stream.');
        break;
      }

      const batchRecords = [];
      for (const item of items) {
        const record = mapMySchemeItem(item);
        if (record) {
          batchRecords.push(record);
          scrapedSchemes.push(record);
        }
      }

      const { inserted, updated } = await upsertBatch(batchRecords, existingMap);
      totalAdded += inserted;
      totalUpdated += updated;

      from += items.length;
      logSync('INFO', `Processed records ${from}/${totalAvailable} — Batch Upsert (New: +${inserted}, Updated: +${updated})`);

      if (from >= totalAvailable) break;
      await new Promise(r => setTimeout(r, 200));

    } catch (e) {
      logSync('ERROR', `Live API fetch paused at offset ${from}: ${e.message}`);
      break;
    }
  }

  // If live scrape got data, save it as our default fallback
  if (scrapedSchemes.length > 0) {
    try {
      fs.writeFileSync(FALLBACK_FILE, JSON.stringify(scrapedSchemes, null, 2));
      logSync('SUCCESS', `Local fallback JSON updated with ${scrapedSchemes.length} verified schemes.`);
    } catch (fsErr) {
      logSync('WARN', `Failed to update local cache: ${fsErr.message}`);
    }
  }

  return { addedCount: totalAdded, updatedCount: totalUpdated, totalFetched: scrapedSchemes.length };
}

// ─────────────────────────────────────────────────────────────
// Default Fallback: Loads schemes from fallback_schemes.json
// Used if the live myscheme API is unreachable or returned 0
// ─────────────────────────────────────────────────────────────
async function loadFromFallback(existingMap) {
  let totalAdded = 0;
  let totalUpdated = 0;

  if (!fs.existsSync(FALLBACK_FILE)) {
    console.warn('[fallback] No fallback JSON file found.');
    return { addedCount: 0, updatedCount: 0 };
  }

  try {
    const raw = fs.readFileSync(FALLBACK_FILE, 'utf-8');
    const schemesData = JSON.parse(raw);
    console.log(`[fallback] Loading ${schemesData.length} schemes from default fallback JSON...`);

    const records = schemesData.map(item => {
      const slug = item.slug || ('ms-' + (item.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      const tagsArray = Array.isArray(item.tags_array)
        ? item.tags_array
        : (item.tags ? item.tags.split(',').map(t => t.trim()) : []);
      const statesArray = Array.isArray(item.beneficiary_states_array)
        ? item.beneficiary_states_array
        : (item.beneficiary_states ? item.beneficiary_states.split(',').map(s => s.trim()) : ['All']);

      return {
        title: item.title,
        short_title: item.short_title || null,
        description: item.description || '',
        ministry: item.ministry || 'Government of India',
        category: item.category || 'Agriculture,Rural & Environment',
        tags: tagsArray.join(', '),
        tags_array: tagsArray,
        beneficiary_states: statesArray.join(', '),
        beneficiary_states_array: statesArray,
        level: item.level || 'Central',
        scheme_for: item.scheme_for || 'Individual',
        slug,
        close_date: item.close_date || null,
        source: 'myscheme.gov.in (fallback)',
        source_url: item.source_url || null,
        last_updated: new Date().toISOString()
      };
    });

    const { inserted, updated } = await upsertBatch(records, existingMap);
    totalAdded += inserted;
    totalUpdated += updated;
    console.log(`[fallback] Ingested ${records.length} schemes (Inserted: ${totalAdded}, Updated: ${totalUpdated})`);

  } catch (err) {
    console.error('[fallback] Error reading fallback file:', err.message);
  }

  return { addedCount: totalAdded, updatedCount: totalUpdated };
}

// ─────────────────────────────────────────────────────────────
// Master Aggregator:
// 1. Tries scraping live Agriculture schemes from myscheme.gov.in API
// 2. If API fails or gets 0 schemes, gracefully uses default fallback
// ─────────────────────────────────────────────────────────────
async function aggregateSchemes() {
  if (!supabase) {
    logSync('ERROR', 'Sync halted: Supabase PostgreSQL credentials missing.');
    return { success: false, error: 'Database not configured. Check .env' };
  }

  logSync('STEP', '=== Initiating Government Scheme Aggregation Cycle ===');

  try {
    logSync('INFO', 'Validating database schema and caching existing scheme slugs...');
    const { data: existing, error: existingError } = await supabase
      .from('schemes')
      .select('slug, id');
    if (existingError) throw existingError;

    const existingMap = {};
    existing.forEach(s => existingMap[s.slug] = s.id);

    logSync('INFO', `Database connected: Found ${Object.keys(existingMap).length} schemes currently indexed.`);

    // Try live Agriculture scrape
    const liveResult = await fetchMySchemeAgriculture(existingMap);
    let totalAdded = liveResult.addedCount;
    let totalUpdated = liveResult.updatedCount;

    // If live API failed to fetch schemes, fall back to stored JSON
    if (liveResult.totalFetched === 0) {
      logSync('WARN', 'Live API returned 0 schemes or was throttled. Activating high-reliability offline dataset fallback...');
      const fallbackResult = await loadFromFallback(existingMap);
      totalAdded += fallbackResult.addedCount;
      totalUpdated += fallbackResult.updatedCount;
      logSync('SUCCESS', `Fallback ingestion complete. Added: ${fallbackResult.addedCount}, Updated: ${fallbackResult.updatedCount}`);
    }

    // Update data source record in Supabase
    logSync('INFO', 'Updating metadata registry in data_sources table...');
    const { count: currentTotal } = await supabase
      .from('schemes')
      .select('*', { count: 'exact', head: true });

    await supabase.from('data_sources').upsert({
      name: 'MyScheme.gov.in Agriculture API',
      url: 'https://www.myscheme.gov.in/api/apisetu/search/schemes',
      source_type: 'REST',
      last_sync: new Date().toISOString(),
      total_schemes: currentTotal || (totalAdded + totalUpdated)
    }, { onConflict: 'name' });

    logSync('SUCCESS', `Aggregation Cycle Complete. New Schemes: ${totalAdded}, Updated: ${totalUpdated}, Total in DB: ${currentTotal}`);

    return {
      success: true,
      fetched: totalAdded + totalUpdated,
      inserted: totalAdded,
      updated: totalUpdated,
      total_in_db: currentTotal,
      logs: getSyncLogs()
    };

  } catch (error) {
    logSync('ERROR', `Aggregation Cycle Failed: ${error.message}`);
    return { success: false, error: error.message, logs: getSyncLogs() };
  }
}

module.exports = { aggregateSchemes, getSyncLogs, logSync };
