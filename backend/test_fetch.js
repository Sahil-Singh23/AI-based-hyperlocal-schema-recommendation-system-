require('dotenv').config({ path: './.env' });
const { aggregateSchemes } = require('./scraper');

async function testFetch() {
  console.log('Starting fetch test...');
  try {
    const result = await aggregateSchemes();
    console.log('Fetch Result:', result);
  } catch (error) {
    console.error('Fetch Error:', error);
  }
}

testFetch();
