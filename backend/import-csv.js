require('dotenv').config();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_KEY in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const csvPath = path.join(__dirname, 'data', 'schemes.csv');

if (!fs.existsSync(csvPath)) {
  console.error(`CSV file not found at ${csvPath}`);
  process.exit(1);
}

const results = [];

console.log("Reading CSV data...");
fs.createReadStream(csvPath)
  .pipe(csv())
  .on('data', (data) => results.push(data))
  .on('end', async () => {
    console.log(`Found ${results.length} records. Importing into PostgreSQL...`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const row of results) {
      const title = row.title || row['Scheme Name'];
      const slug = row.slug || row.Slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      const record = {
        title: title,
        ministry: row.ministry || row.Ministry || 'Unknown',
        category: row.category || row.Category || 'General',
        tags: row.tags || row.Tags || '',
        description: row.description || row.Description || '',
        slug: slug,
        source: 'csv_import'
      };
      
      const { error } = await supabase.from('schemes').upsert(record, { onConflict: 'slug' });
      
      if (error) {
        console.error(`Failed to import ${slug}:`, error.message);
        errorCount++;
      } else {
        successCount++;
      }
    }
    
    console.log(`Import complete! Successfully imported/upserted ${successCount} records. Errors: ${errorCount}`);
  });
