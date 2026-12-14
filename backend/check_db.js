require('dotenv').config({ path: './.env' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function checkDatabase() {
  console.log('Checking Supabase schemes table...');
  const { data, count, error } = await supabase
    .from('schemes')
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.error('Error fetching data:', error);
  } else {
    console.log(`\n✅ There are currently [${count}] schemes stored in the database!`);
  }
}

checkDatabase();
