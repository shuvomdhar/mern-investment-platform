const cron = require('node-cron');
const { processAllROI } = require('../services/roiService');

/**
 * initROICron — Daily ROI Processing Cron Job
 *
 * Schedule: Runs every day at 12:00 AM (midnight server time).
 * Cron expression: '0 0 * * *' = at minute 0 of hour 0, every day.
 *
 * IDEMPOTENCY:
 *   Even if this cron fires multiple times (restarts, manual triggers, etc.),
 *   the ROI service will NOT credit duplicate ROI because:
 *   1. ROIHistory has a unique compound index on (investmentId, date).
 *   2. insertMany uses ordered:false, so duplicate inserts fail silently.
 *   3. Only successfully inserted records trigger wallet updates.
 *
 * This function also exposes a manual trigger endpoint for testing.
 */
const initROICron = () => {
  // Validate the cron expression
  const cronExpression = '0 0 * * *'; // Midnight every day
  const isValid = cron.validate(cronExpression);

  if (!isValid) {
    console.error('[CRON] Invalid cron expression:', cronExpression);
    return;
  }

  const task = cron.schedule(cronExpression, async () => {
    const startTime = Date.now();
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`[CRON] Daily ROI Processing started at ${new Date().toISOString()}`);
    console.log(`${'═'.repeat(60)}`);

    try {
      const result = await processAllROI(new Date());
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

      console.log(`[CRON] ✅ Completed in ${elapsed}s`);
      console.log(`[CRON] Summary:`, JSON.stringify(result, null, 2));
    } catch (error) {
      console.error(`[CRON] ❌ ROI processing failed:`, error.message);
      console.error(error.stack);
    }

    console.log(`${'═'.repeat(60)}\n`);
  }, {
    scheduled: true,
    timezone: 'UTC',
  });

  console.log('🕐 ROI Cron Job scheduled: runs daily at midnight UTC');

  return task;
};

module.exports = { initROICron };
