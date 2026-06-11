const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Investment = require('./models/Investment');
const ReferralIncome = require('./models/ReferralIncome');
const ROIHistory = require('./models/ROIHistory');
const { distributeReferralIncome } = require('./services/referralService');
const { processAllROI } = require('./services/roiService');

dotenv.config();

const runTest = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB.');

    // Clear DB
    console.log('🧹 Clearing old test records...');
    await User.deleteMany({});
    await Investment.deleteMany({});
    await ReferralIncome.deleteMany({});
    await ROIHistory.deleteMany({});

    // Create 5 users forming a chain:
    // A -> B -> C -> D -> E
    console.log('👥 Creating 5 chained referral users...');
    const userA = await User.create({
      fullName: 'User A (Root)',
      email: 'usera@test.com',
      mobile: '1234567890',
      password: 'password123',
      accountStatus: 'active'
    });
    // Wait for userA to be saved to get its referralCode
    console.log(`Created: ${userA.fullName} (Ref Code: ${userA.referralCode})`);

    const userB = await User.create({
      fullName: 'User B (Level 4)',
      email: 'userb@test.com',
      mobile: '1234567891',
      password: 'password123',
      referredBy: userA._id,
      accountStatus: 'active'
    });
    console.log(`Created: ${userB.fullName} (Ref Code: ${userB.referralCode})`);

    const userC = await User.create({
      fullName: 'User C (Level 3)',
      email: 'userc@test.com',
      mobile: '1234567892',
      password: 'password123',
      referredBy: userB._id,
      accountStatus: 'active'
    });
    console.log(`Created: ${userC.fullName} (Ref Code: ${userC.referralCode})`);

    const userD = await User.create({
      fullName: 'User D (Level 2)',
      email: 'userd@test.com',
      mobile: '1234567893',
      password: 'password123',
      referredBy: userC._id,
      accountStatus: 'active'
    });
    console.log(`Created: ${userD.fullName} (Ref Code: ${userD.referralCode})`);

    const userE = await User.create({
      fullName: 'User E (Level 1 Investor)',
      email: 'usere@test.com',
      mobile: '1234567894',
      password: 'password123',
      referredBy: userD._id,
      accountStatus: 'active'
    });
    console.log(`Created: ${userE.fullName} (Ref Code: ${userE.referralCode})`);

    // Create an investment of $10,000 for User E
    // Starter: 100-4999 (0.5%), Growth: 5000-24999 (0.8%), Premium: 25000+ (1%)
    // $10,000 matches Growth plan (0.8% daily, 60 days duration)
    console.log('\n💵 Subscribing User E to a $10,000 Investment (Growth Tier)...');
    const investAmount = 10000;
    const planName = 'Growth';
    const duration = 60;
    const dailyPercent = 0.8;
    
    const now = new Date();
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + duration);

    const investment = await Investment.create({
      userId: userE._id,
      amount: investAmount,
      planName,
      planDuration: duration,
      dailyROIPercent: dailyPercent,
      startDate,
      endDate,
      status: 'active'
    });

    console.log(`✅ Investment created: $${investAmount} in ${planName} Plan. Expected end date: ${endDate.toLocaleDateString()}`);

    // Manually trigger referral income distribution
    console.log('\n🔗 Distributing referral commissions up the referral hierarchy...');
    await distributeReferralIncome(userE._id, investment);

    // Verify balances of parents
    console.log('\n🔬 Verification of Referral Income distribution:');
    const updatedA = await User.findById(userA._id);
    const updatedB = await User.findById(userB._id);
    const updatedC = await User.findById(userC._id);
    const updatedD = await User.findById(userD._id);

    // Expected:
    // Level 1: User D gets 5% of 10000 = $500
    // Level 2: User C gets 3% of 10000 = $300
    // Level 3: User B gets 2% of 10000 = $200
    // Level 4: User A gets 1% of 10000 = $100
    console.log(`User D (L1, 5%): walletBalance = $${updatedD.walletBalance} (Expected: $500)`);
    console.log(`User C (L2, 3%): walletBalance = $${updatedC.walletBalance} (Expected: $300)`);
    console.log(`User B (L3, 2%): walletBalance = $${updatedB.walletBalance} (Expected: $200)`);
    console.log(`User A (L4, 1%): walletBalance = $${updatedA.walletBalance} (Expected: $100)`);

    // Verify ReferralIncome records
    const incomeRecords = await ReferralIncome.find({}).populate('receiverId', 'fullName');
    console.log(`Total ReferralIncome documents stored: ${incomeRecords.length}`);
    incomeRecords.forEach(rec => {
      console.log(`- Receiver: ${rec.receiverId.fullName}, Level: ${rec.level}, Amount: $${rec.amount}`);
    });

    // ROI test
    console.log('\n🕒 Running Daily ROI Processing Service (First Run)...');
    const today = new Date();
    const run1 = await processAllROI(today);
    console.log('Run 1 Summary:', JSON.stringify(run1));

    // Verify User E's Wallet
    const updatedE_run1 = await User.findById(userE._id);
    // Expected: 0.8% of $10,000 = $80 ROI
    console.log(`Investor User E Wallet Balance after run 1: $${updatedE_run1.walletBalance} (Expected: $80)`);

    // Double execution idempotency check
    console.log('\n🕒 Running Daily ROI Processing Service (Second Run on same date) to test IDEMPOTENCY...');
    const run2 = await processAllROI(today);
    console.log('Run 2 Summary:', JSON.stringify(run2));

    const updatedE_run2 = await User.findById(userE._id);
    console.log(`Investor User E Wallet Balance after run 2: $${updatedE_run2.walletBalance} (Expected: STILL $80)`);
    
    if (updatedE_run2.walletBalance === 80) {
      console.log('🚀 IDEMPOTENCY VERIFIED: Daily ROI was NOT credited twice!');
    } else {
      console.error('❌ IDEMPOTENCY FAILED: ROI was credited twice!');
    }

    const roiRecords = await ROIHistory.find({});
    console.log(`Total ROIHistory records created: ${roiRecords.length} (Expected: 1)`);

  } catch (err) {
    console.error('❌ Test execution encountered an error:', err);
  } finally {
    console.log('\n👋 Closing DB connection...');
    await mongoose.disconnect();
    console.log('🏁 Connected closed.');
  }
};

runTest();
