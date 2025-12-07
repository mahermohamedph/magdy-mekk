import cron from 'node-cron';
import { runAllSmartChecks } from './smart-notifications.js';

export const startJobs = () => {
  console.log('🚀 Starting SMART scheduled jobs...');

  // Run smart checks every hour
  cron.schedule('0 * * * *', async () => {
    console.log('⏰ Running: Smart notification checks (hourly)');
    await runAllSmartChecks();
  });

  // Run comprehensive checks daily at 9 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('⏰ Running: Daily comprehensive checks');
    await runAllSmartChecks();
  });

  // Run urgent checks every 15 minutes
  cron.schedule('*/15 * * * *', async () => {
    console.log('⏰ Running: Urgent checks (every 15 min)');
    const { checkUpcomingTrips, checkOverduePayments } = await import('./smart-notifications.js');
    await checkUpcomingTrips();
    await checkOverduePayments();
  });

  console.log('✅ Smart scheduled jobs started successfully!');
  console.log('   📊 Hourly: Full smart checks');
  console.log('   📅 Daily 9 AM: Comprehensive checks');
  console.log('   🚨 Every 15 min: Urgent checks');
};


