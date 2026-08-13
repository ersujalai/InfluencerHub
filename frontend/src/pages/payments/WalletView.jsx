import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  FiCreditCard, FiArrowUpRight, FiArrowDownLeft, FiClock,
  FiCheckCircle, FiAlertCircle, FiX, FiCheck, FiSmartphone, FiGlobe, FiShield, FiArrowLeft
} from 'react-icons/fi';

// Simple deterministic mock QR code generator for the second reference QR look
const generateMockQRData = () => {
  const size = 29;
  const grid = Array(size).fill(0).map(() => Array(size).fill(0));

  // Helper to draw filled rect
  const drawRect = (rStart, rEnd, cStart, cEnd, val) => {
    for (let r = rStart; r <= rEnd; r++) {
      for (let c = cStart; c <= cEnd; c++) {
        grid[r][c] = val;
      }
    }
  };

  // 1. Top-Left Locator
  drawRect(0, 6, 0, 6, 1);
  drawRect(1, 5, 1, 5, 0);
  drawRect(2, 4, 2, 4, 1);

  // 2. Top-Right Locator
  drawRect(0, 6, 22, 28, 1);
  drawRect(1, 5, 23, 27, 0);
  drawRect(2, 4, 24, 26, 1);

  // 3. Bottom-Left Locator
  drawRect(22, 28, 0, 6, 1);
  drawRect(23, 27, 1, 5, 0);
  drawRect(24, 26, 2, 4, 1);

  // 4. Alignment block
  drawRect(20, 24, 20, 24, 1);
  drawRect(21, 23, 21, 23, 0);
  grid[22][22] = 1;

  // 5. Timing Patterns
  for (let i = 7; i <= 21; i++) {
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // Seeded pseudo-random layout to keep it completely stable
  let seed = 42;
  const pseudoRandom = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  // Fill empty pixels randomly to represent binary data
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isLocator =
        (r <= 6 && c <= 6) ||
        (r <= 6 && c >= 22) ||
        (r >= 22 && c <= 6) ||
        (r >= 20 && r <= 24 && c >= 20 && c <= 24) ||
        (r === 6 || c === 6);

      if (!isLocator) {
        grid[r][c] = pseudoRandom() > 0.45 ? 1 : 0;
      }
    }
  }

  // Return list of active coordinates
  const rects = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 1) {
        rects.push({ x: c * 3 + 6.5, y: r * 3 + 6.5 });
      }
    }
  }
  return rects;
};

const validateLuhn = (numStr) => {
  const digits = numStr.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
};

const validateCardField = (fieldName, value, allValues = {}) => {
  let error = '';

  if (fieldName === 'holder') {
    const trimmed = (value || '').trim();
    if (!trimmed) {
      error = 'Card holder name is required.';
    } else if (trimmed.length < 3) {
      error = 'Holder name must be at least 3 characters.';
    } else if (!/^[a-zA-Z\s.-]+$/.test(trimmed)) {
      error = 'Holder name must contain letters only.';
    }
  }

  if (fieldName === 'number') {
    const digits = (value || '').replace(/\D/g, '');
    if (!digits) {
      error = 'Card number is required.';
    } else if (digits.length < 13 || digits.length > 19) {
      error = 'Card number must be 15-16 digits.';
    } else if (/^0+$/.test(digits) || /^1+$/.test(digits)) {
      error = 'Card number cannot be all 0s or all 1s.';
    }
  }

  if (fieldName === 'expiry') {
    const val = (value || '').trim();
    if (!val) {
      error = 'Expiry date is required.';
    } else if (!/^\d{2}\/\d{2}$/.test(val)) {
      error = 'Enter format MM/YY.';
    } else {
      const [mmStr, yyStr] = val.split('/');
      const mm = parseInt(mmStr, 10);
      const yy = parseInt(yyStr, 10);
      if (mm < 1 || mm > 12) {
        error = 'Invalid month (01-12).';
      } else {
        const now = new Date();
        const currentYear = parseInt(now.getFullYear().toString().slice(-2), 10);
        const currentMonth = now.getMonth() + 1;
        if (yy < currentYear || (yy === currentYear && mm < currentMonth)) {
          error = 'Card has expired.';
        } else if (yy > currentYear + 25) {
          error = 'Invalid expiry year.';
        }
      }
    }
  }

  if (fieldName === 'cvc') {
    const digits = (value || '').replace(/\D/g, '');
    const cardDigits = (allValues.cardNumber || '').replace(/\D/g, '');
    const isAmex = cardDigits.startsWith('34') || cardDigits.startsWith('37');
    const expectedLen = isAmex ? 4 : 3;

    if (!digits) {
      error = 'CVV is required.';
    } else if (digits.length !== expectedLen) {
      error = `CVV must be ${expectedLen} digits.`;
    }
  }

  return error;
};

const WalletView = () => {
  const { user } = useAuth();

  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Deposit state
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositStep, setDepositStep] = useState('amount'); // 'amount', 'select', 'gpay', 'card', 'netbanking'
  const [paymentMethod, setPaymentMethod] = useState(''); // 'gpay', 'card', 'netbanking'

  // Card specific states
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [cardFocused, setCardFocused] = useState(''); // '', 'number', 'holder', 'expiry', 'cvv'
  const [cardErrors, setCardErrors] = useState({});
  const [cardTouched, setCardTouched] = useState({});
  const [depositing, setDepositing] = useState(false);

  // GPay / PhonePe / UPI states
  const [upiId, setUpiId] = useState('');
  const [timeLeft, setTimeLeft] = useState(180); // 3 minutes Countdown

  // Net Banking states
  const [selectedBank, setSelectedBank] = useState('');
  const [nbUsername, setNbUsername] = useState('');
  const [nbPassword, setNbPassword] = useState('');
  const [nbOtp, setNbOtp] = useState('');
  const [nbStep, setNbStep] = useState('select_bank'); // 'select_bank', 'login', 'otp'

  // Withdrawal state
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawEmail, setWithdrawEmail] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  // UPI QR Code expiration countdown timer effect
  useEffect(() => {
    if (depositStep !== 'gpay' || !depositOpen) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [depositStep, depositOpen]);

  const fetchWallet = async () => {
    try {
      const response = await api.get('/payments/wallet/');
      setWallet(response.data);
    } catch (err) {
      console.error('Error fetching wallet balance:', err);
      setErrorMsg('Failed to load wallet balance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleDepositSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!depositAmount || parseFloat(depositAmount) <= 0) return;

    if (paymentMethod === 'card') {
      const holderErr = validateCardField('holder', cardHolder);
      const numberErr = validateCardField('number', cardNumber);
      const expiryErr = validateCardField('expiry', cardExpiry);
      const cvcErr = validateCardField('cvc', cardCvc, { cardNumber });

      const errors = {};
      if (holderErr) errors.holder = holderErr;
      if (numberErr) errors.number = numberErr;
      if (expiryErr) errors.expiry = expiryErr;
      if (cvcErr) errors.cvc = cvcErr;

      setCardTouched({ holder: true, number: true, expiry: true, cvc: true });
      setCardErrors(errors);

      if (Object.keys(errors).length > 0) {
        return;
      }
    }

    setDepositing(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await api.post('/payments/wallet/deposit/', {
        amount: depositAmount
      });
      setWallet(response.data);

      let methodText = 'Stripe Card Checkout';
      if (paymentMethod === 'gpay') {
        methodText = `Google Pay UPI (${upiId || 'Quick QR Scan'})`;
      } else if (paymentMethod === 'netbanking') {
        methodText = `Net Banking (${selectedBank})`;
      }

      setSuccessMsg(`Successfully deposited ₹${parseFloat(depositAmount).toFixed(2)} via simulated ${methodText}!`);
      setDepositOpen(false);

      // Reset forms
      setDepositStep('amount');
      setPaymentMethod('');
      setDepositAmount('');
      setCardNumber('');
      setCardHolder('');
      setCardExpiry('');
      setCardCvc('');
      setCardErrors({});
      setCardTouched({});
      setUpiId('');
      setSelectedBank('');
      setNbUsername('');
      setNbPassword('');
      setNbOtp('');
      setNbStep('select_bank');
    } catch (err) {
      console.error('Error depositing funds:', err);
      setErrorMsg('Simulated transaction failed.');
    } finally {
      setDepositing(false);
    }
  };

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) return;

    setWithdrawing(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await api.post('/payments/wallet/withdraw/', {
        amount: withdrawAmount
      });
      setWallet(response.data);
      setSuccessMsg(`Successfully withdrew ₹${parseFloat(withdrawAmount).toFixed(2)} to PayPal/Bank Account!`);
      setWithdrawOpen(false);
      setWithdrawAmount('');
      setWithdrawEmail('');
    } catch (err) {
      console.error('Error withdrawing funds:', err);
      if (err.response && err.response.data && err.response.data.amount) {
        setErrorMsg(err.response.data.amount[0]);
      } else {
        setErrorMsg('Withdrawal payout failed.');
      }
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 rounded-full border-4 border-indigo-500/25 border-t-indigo-500 animate-spin"></div>
      </div>
    );
  }

  const isBiz = user?.role?.toUpperCase() === 'BUSINESS';

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
          <FiCreditCard className="text-indigo-400" /> Platform Wallet
        </h1>
        <p className="text-sm text-gray-400 mt-1">Manage your platform balances, fund campaigns, and review transactions history.</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center gap-3">
          <FiCheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm flex items-center gap-3">
          <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Balance Card Grid */}
        <div className="p-8 rounded-3xl bg-gray-900/35 border border-gray-800/80 glassmorphism relative overflow-hidden flex flex-col justify-between min-h-[220px] group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-colors"></div>

          <div className="space-y-1">
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Spendable Balance</p>
            <h2 className="text-4xl font-extrabold text-indigo-400">₹{parseFloat(wallet.balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          </div>

          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-850">
            {isBiz ? (
              <button
                onClick={() => setDepositOpen(true)}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/15"
              >
                <FiArrowUpRight /> Deposit
              </button>
            ) : (
              <button
                onClick={() => setWithdrawOpen(true)}
                className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-750 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <FiArrowDownLeft /> Withdraw
              </button>
            )}
          </div>
        </div>

        {/* Info card */}
        <div className="p-6 rounded-3xl bg-gray-900/15 border border-gray-850 md:col-span-2 space-y-4">
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Payment Operations Guide</h3>
          <div className="text-xs text-gray-400 space-y-3 leading-relaxed">
            <p>
              {isBiz
                ? 'As a Business brand, you can deposit funds using simulated credit cards. When you agree to collaboration contracts, the campaign budget is locked into an Escrow account, securing the project. Once influencer content milestones are complete and approved, you can release the escrowed budget directly to the creator.'
                : 'As an Influencer, when contracts are signed, the campaign funds are held in a secure Escrow pool by the platform. Upon completing content deliverables and getting brand approval, the locked funds are instantly credited to your platform wallet balance. You can withdraw earnings to a PayPal address or Bank Account.'}
            </p>
            <div className="p-3 rounded-xl bg-gray-950/40 border border-gray-850 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span className="text-[10px] text-gray-500 font-semibold">Simulated Stripe Payouts Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History statement */}
      <div className="p-6 rounded-3xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-6">
        <div>
          <h3 className="text-sm font-bold text-gray-250 flex items-center gap-2">
            <FiClock className="text-indigo-400" /> Transaction Logs
          </h3>
          <p className="text-[10px] text-gray-550 mt-1">Review balance updates, deposits, escrow locks, and releases.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-850 text-gray-500 uppercase tracking-wider text-[9px] font-bold">
                <th className="pb-3 font-semibold">Description</th>
                <th className="pb-3 font-semibold">Type</th>
                <th className="pb-3 font-semibold">Date</th>
                <th className="pb-3 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {wallet.transactions.map((tx) => {
                const isIncoming = ['DEPOSIT', 'ESCROW_RELEASE'].includes(tx.transaction_type);

                let badgeClass = '';
                if (tx.transaction_type === 'DEPOSIT') badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
                else if (tx.transaction_type === 'WITHDRAWAL') badgeClass = 'bg-amber-500/10 text-amber-400 border-amber-500/25';
                else if (tx.transaction_type === 'ESCROW_LOCK') badgeClass = 'bg-red-500/10 text-red-400 border-red-500/25';
                else if (tx.transaction_type === 'ESCROW_RELEASE') badgeClass = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';

                return (
                  <tr key={tx.id} className="border-b border-gray-850/50 hover:bg-gray-950/20 transition-colors">
                    <td className="py-4 text-gray-300 font-medium max-w-[280px] truncate">{tx.description}</td>
                    <td className="py-4">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase border ${badgeClass}`}>
                        {tx.transaction_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 text-gray-500">{new Date(tx.created_at).toLocaleDateString()}</td>
                    <td className={`py-4 font-bold text-right ${isIncoming ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isIncoming ? '+' : '-'}₹{parseFloat(tx.amount).toFixed(2)}
                    </td>
                  </tr>
                );
              })}

              {wallet.transactions.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-gray-500 italic">
                    No transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deposit Modal (Multi-Method Interactive Checkout) */}
      {depositOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-3xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-up relative overflow-hidden">
            {/* Header backdrop subtle light */}
            <div className="absolute top-0 left-0 right-0 h-[100px] bg-gradient-to-b from-indigo-500/10 to-transparent pointer-events-none"></div>

            {/* Close Button */}
            <button
              onClick={() => {
                setDepositOpen(false);
                setDepositStep('amount');
                setPaymentMethod('');
                setDepositAmount('');
                setCardNumber('');
                setCardHolder('');
                setCardExpiry('');
                setCardCvc('');
                setCardErrors({});
                setCardTouched({});
                setUpiId('');
                setSelectedBank('');
                setNbUsername('');
                setNbPassword('');
                setNbOtp('');
                setNbStep('select_bank');
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-white bg-gray-900/50 hover:bg-gray-800 p-1.5 rounded-full transition-colors z-10"
            >
              <FiX className="w-5 h-5" />
            </button>

            {/* STEP 1: Enter Amount */}
            {depositStep === 'amount' && (
              <div className="space-y-6 pt-2">
                <div>
                  <h3 className="text-xl font-bold bg-gradient-to-r from-gray-100 to-gray-300 bg-clip-text text-transparent flex items-center gap-2">
                    <FaRupeeSign className="text-indigo-400" /> Enter Deposit Amount
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">Specify how much you wish to top up in your spendable wallet.</p>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-gray-500">₹</span>
                    <input
                      type="number"
                      required
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full pl-10 pr-4 py-4 bg-gray-900 border border-gray-800 rounded-2xl text-lg font-bold text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                    />
                  </div>

                  {/* Preset quick chip options */}
                  <div className="flex gap-2">
                    {['1000', '5000', '10000', '25000'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDepositAmount(amt)}
                        className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${depositAmount === amt
                          ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500'
                          : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                          }`}
                      >
                        + ₹{amt}
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setDepositOpen(false)}
                      className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 text-xs font-bold rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!depositAmount || parseFloat(depositAmount) <= 0}
                      onClick={() => {
                        setDepositStep('select');
                      }}
                      className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-colors shadow-lg shadow-indigo-600/10"
                    >
                      Continue
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Select Payment Option */}
            {depositStep === 'select' && (
              <div className="space-y-6 pt-2">
                <div className="text-center space-y-1">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                    <FiShield className="w-6 h-6 animate-pulse" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-100 pt-2">Select Payment Option</h3>
                  <p className="text-xs text-gray-400">Select your preferred payment method to deposit ₹{parseFloat(depositAmount).toLocaleString()}</p>
                </div>

                <div className="space-y-3">
                  {/* Google Pay / UPI */}
                  <button
                    onClick={() => {
                      setPaymentMethod('gpay');
                      setDepositStep('gpay');
                      setTimeLeft(180);
                    }}
                    className="w-full p-4 rounded-2xl bg-gray-900 border border-gray-800/80 hover:border-indigo-500/50 flex items-center justify-between text-left transition-all hover:bg-indigo-950/10 group cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                        <FiSmartphone className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-200">GPay / PhonePe / UPI</h4>
                        <p className="text-[10px] text-gray-500 mt-0.5">Pay instantly using mobile applications</p>
                      </div>
                    </div>
                    <span className="text-gray-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all">➔</span>
                  </button>

                  {/* Credit / Debit Card */}
                  <button
                    onClick={() => {
                      setPaymentMethod('card');
                      setDepositStep('card');
                    }}
                    className="w-full p-4 rounded-2xl bg-gray-900 border border-gray-800/80 hover:border-indigo-500/50 flex items-center justify-between text-left transition-all hover:bg-indigo-950/10 group cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform">
                        <FiCreditCard className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-200">Credit / Debit Card</h4>
                        <p className="text-[10px] text-gray-500 mt-0.5">Support Visa, MasterCard, RuPay, Amex</p>
                      </div>
                    </div>
                    <span className="text-gray-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all">➔</span>
                  </button>

                  {/* Net Banking */}
                  <button
                    onClick={() => {
                      setPaymentMethod('netbanking');
                      setDepositStep('netbanking');
                      setNbStep('select_bank');
                    }}
                    className="w-full p-4 rounded-2xl bg-gray-900 border border-gray-800/80 hover:border-indigo-500/50 flex items-center justify-between text-left transition-all hover:bg-indigo-950/10 group cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                        <FiGlobe className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-200">Net Banking</h4>
                        <p className="text-[10px] text-gray-500 mt-0.5">Secure direct bank account transfer</p>
                      </div>
                    </div>
                    <span className="text-gray-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all">➔</span>
                  </button>
                </div>

                <div className="flex flex-col gap-4 pt-2 border-t border-gray-900">
                  <button
                    type="button"
                    onClick={() => setDepositStep('amount')}
                    className="mx-auto text-xs font-bold text-gray-500 hover:text-indigo-400 transition-colors flex items-center gap-1.5 py-1"
                  >
                    <FiArrowLeft /> Back to Amount
                  </button>
                  <div className="flex items-center justify-center gap-2 text-[9px] text-gray-500 font-bold uppercase tracking-wider">
                    <FiShield className="text-emerald-500 shrink-0 w-3.5 h-3.5" /> 256-bit secured connection
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Google Pay / UPI */}
            {depositStep === 'gpay' && (
              <div className="space-y-6 pt-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-150 flex items-center gap-2">
                    <FiSmartphone className="text-indigo-400" /> Google Pay / UPI checkout
                  </h3>
                  <p className="text-xs text-gray-505 mt-1">Scan the active QR code or enter your VPA ID to pay.</p>
                </div>

                <div className="p-4 rounded-3xl bg-gray-900 border border-gray-800 max-w-[210px] w-full mx-auto relative overflow-hidden flex flex-col items-center justify-center shadow-2xl">
                  <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-bold text-emerald-400 uppercase tracking-widest leading-none">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> Active
                  </div>

                  <div className="w-[165px] h-[165px] bg-white p-2.5 rounded-2xl mt-5 flex items-center justify-center select-none relative overflow-hidden z-0">
                    {/* Laser line scanner effect inside the white box */}
                    <div className="qr-laser-line"></div>

                    <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900 select-none">
                      {/* Accurate High-density QR code path points matching the second reference image */}
                      {generateMockQRData().map((pt, idx) => (
                        <rect key={idx} x={pt.x} y={pt.y} width="3" height="3" fill="currentColor" />
                      ))}
                    </svg>
                  </div>

                  <div className="w-full text-center mt-3 space-y-1">
                    <p className="text-[10px] text-gray-400 font-bold">Time Remaining: <span className="text-indigo-405 font-mono">
                      {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
                    </span></p>
                    <p className="text-[8px] text-gray-500">Amount: ₹{parseFloat(depositAmount).toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest">Enter UPI VPA ID</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. business@okhdfcbank"
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-800 rounded-xl text-xs text-gray-250 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDepositStep('select');
                      setPaymentMethod('');
                    }}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-850 border border-gray-800 text-gray-300 text-xs font-semibold rounded-xl transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={depositing || !upiId.trim() || timeLeft === 0}
                    onClick={handleDepositSubmit}
                    className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-all shadow-lg"
                  >
                    {depositing ? 'Processing...' : `PAY ₹${parseFloat(depositAmount).toLocaleString()}`}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Credit / Debit Card Details */}
            {depositStep === 'card' && (
              <div className="space-y-4 pt-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-150 flex items-center gap-2">
                    <FiCreditCard className="text-indigo-400" /> Credit / Debit Card Details
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Fields below update and flip the 3D card layout.</p>
                </div>

                {/* 3D Payment Card Frame selector */}
                <div className={`payment-card-container ${cardFocused === 'cvv' ? 'flipped' : ''}`}>
                  <div className="payment-card-3d font-mono select-none">

                    {/* CARD FRONT */}
                    <div className="payment-card-front text-left border border-white/5 relative overflow-hidden flex flex-col justify-between">
                      {/* Decorative backdrop light spheres */}
                      <span className="absolute -top-12 -right-12 w-28 h-28 bg-indigo-505/20 rounded-full blur-2xl pointer-events-none"></span>
                      <span className="absolute -bottom-16 -left-16 w-24 h-24 bg-purple-500/25 rounded-full blur-xl pointer-events-none"></span>

                      {/* Header block */}
                      <div className="flex justify-between items-start z-10">
                        {/* Gold Chip */}
                        <div className="w-9 h-7 rounded bg-gradient-to-tr from-yellow-300 via-amber-400 to-amber-600 opacity-90 relative overflow-hidden flex items-center justify-center border border-amber-400/25">
                          <div className="absolute inset-0.5 border border-amber-900/10 grid grid-cols-3 gap-0.5 rounded-sm">
                            {[...Array(9)].map((_, i) => <span key={i} className="border-t border-r border-amber-905/10" />)}
                          </div>
                        </div>
                        {/* Visa/Master logo */}
                        <span className="text-xs font-black italic tracking-wider text-indigo-300 bg-black/20 px-2 py-0.5 rounded border border-gray-800/10">
                          {cardNumber.startsWith('4') ? 'VISA' : (cardNumber.startsWith('5') || cardNumber.startsWith('2')) ? 'MASTERCARD' : (cardNumber.startsWith('34') || cardNumber.startsWith('37')) ? 'AMEX' : 'RUPAY'}
                        </span>
                      </div>

                      {/* Card Number */}
                      <div className="text-base text-gray-100 font-mono tracking-[0.16em] z-10 py-1 transition-all">
                        {cardNumber || '•••• •••• •••• ••••'}
                      </div>

                      {/* Footer: Name & Expiry */}
                      <div className="flex justify-between items-end z-10 pr-2">
                        <div className="space-y-0.5">
                          <p className="text-[6.5px] text-gray-400 font-bold uppercase tracking-widest opacity-60">Card Holder</p>
                          <p className="text-xs font-bold text-gray-250 truncate max-w-[170px] uppercase font-mono tracking-wider">
                            {cardHolder || 'AMIT PATEL'}
                          </p>
                        </div>
                        <div className="space-y-0.5 text-right">
                          <p className="text-[6.5px] text-gray-400 font-bold uppercase tracking-widest opacity-60">Expires</p>
                          <p className="text-xs font-bold text-gray-250 font-mono tracking-wider">
                            {cardExpiry || 'MM/YY'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* CARD BACK */}
                    <div className="payment-card-back border border-white/5 relative flex flex-col justify-between py-6">
                      <div className="w-full h-8.5 bg-gray-950 opacity-95"></div>
                      <div className="px-5 space-y-4">
                        <div className="flex items-center justify-end gap-2 pr-2">
                          <div className="flex-1 h-7.5 bg-gray-100 border border-gray-300 rounded flex items-center justify-end px-3">
                            <span className="font-mono text-gray-850 text-xs italic tracking-wider font-extrabold">{cardCvc || '•••'}</span>
                          </div>
                          <span className="text-[8px] text-gray-405 font-black uppercase tracking-wider">CVV</span>
                        </div>
                        <p className="text-[5.5px] text-gray-500 leading-normal px-2 text-center opacity-70">
                          Secure simulated credit card sandbox. Do not enter real credit card credentials here.
                        </p>
                      </div>
                    </div>

                  </div>
                </div>

                <form onSubmit={handleDepositSubmit} className="space-y-3 pt-1">
                  <div>
                    <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex justify-between items-center">
                      <span>Card Holder Name</span>
                      {cardTouched.holder && !cardErrors.holder && cardHolder && (
                        <span className="text-emerald-400 flex items-center gap-0.5 text-[8px] font-bold"><FiCheck className="w-3 h-3" /> Valid</span>
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^a-zA-Z\s.-]/g, '');
                        setCardHolder(val);
                        if (cardTouched.holder) {
                          setCardErrors(prev => ({ ...prev, holder: validateCardField('holder', val) }));
                        }
                      }}
                      onFocus={() => setCardFocused('holder')}
                      onBlur={() => {
                        setCardFocused('');
                        setCardTouched(prev => ({ ...prev, holder: true }));
                        setCardErrors(prev => ({ ...prev, holder: validateCardField('holder', cardHolder) }));
                      }}
                      placeholder="e.g. Amit Patel"
                      className={`w-full px-3.5 py-2.5 bg-gray-900 border rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none transition-all ${
                        cardTouched.holder && cardErrors.holder
                          ? 'border-red-500/80 bg-red-500/5 text-red-200 focus:ring-1 focus:ring-red-500/50'
                          : 'border-gray-800 focus:ring-1 focus:ring-indigo-500'
                      }`}
                    />
                    {cardTouched.holder && cardErrors.holder && (
                      <p className="text-[10px] text-red-400 font-medium flex items-center gap-1 mt-1">
                        <FiAlertCircle className="w-3 h-3 shrink-0" /> {cardErrors.holder}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex justify-between items-center">
                      <span>Card Number</span>
                      {cardTouched.number && !cardErrors.number && cardNumber && (
                        <span className="text-emerald-400 flex items-center gap-0.5 text-[8px] font-bold"><FiCheck className="w-3 h-3" /> Valid</span>
                      )}
                    </label>
                    <input
                      type="text"
                      required
                      value={cardNumber}
                      onChange={(e) => {
                        const formatted = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19);
                        setCardNumber(formatted);
                        if (cardTouched.number) {
                          setCardErrors(prev => ({ ...prev, number: validateCardField('number', formatted) }));
                        }
                      }}
                      onFocus={() => setCardFocused('number')}
                      onBlur={() => {
                        setCardFocused('');
                        setCardTouched(prev => ({ ...prev, number: true }));
                        setCardErrors(prev => ({ ...prev, number: validateCardField('number', cardNumber) }));
                      }}
                      placeholder="4242 4242 4242 4242"
                      className={`w-full px-3.5 py-2.5 bg-gray-900 border rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none transition-all ${
                        cardTouched.number && cardErrors.number
                          ? 'border-red-500/80 bg-red-500/5 text-red-200 focus:ring-1 focus:ring-red-500/50'
                          : 'border-gray-800 focus:ring-1 focus:ring-indigo-500'
                      }`}
                    />
                    {cardTouched.number && cardErrors.number && (
                      <p className="text-[10px] text-red-400 font-medium flex items-center gap-1 mt-1">
                        <FiAlertCircle className="w-3 h-3 shrink-0" /> {cardErrors.number}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex justify-between items-center">
                        <span>Expiry Date</span>
                        {cardTouched.expiry && !cardErrors.expiry && cardExpiry && (
                          <span className="text-emerald-400 flex items-center gap-0.5 text-[8px] font-bold"><FiCheck className="w-3 h-3" /> Valid</span>
                        )}
                      </label>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          const formatted = val.length > 2 ? `${val.slice(0, 2)}/${val.slice(2, 4)}` : val;
                          const finalVal = formatted.slice(0, 5);
                          setCardExpiry(finalVal);
                          if (cardTouched.expiry) {
                            setCardErrors(prev => ({ ...prev, expiry: validateCardField('expiry', finalVal) }));
                          }
                        }}
                        onFocus={() => setCardFocused('expiry')}
                        onBlur={() => {
                          setCardFocused('');
                          setCardTouched(prev => ({ ...prev, expiry: true }));
                          setCardErrors(prev => ({ ...prev, expiry: validateCardField('expiry', cardExpiry) }));
                        }}
                        placeholder="MM/YY"
                        className={`w-full px-3 py-2.5 bg-gray-900 border rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none transition-all text-center ${
                          cardTouched.expiry && cardErrors.expiry
                            ? 'border-red-500/80 bg-red-500/5 text-red-200 focus:ring-1 focus:ring-red-500/50'
                            : 'border-gray-800 focus:ring-1 focus:ring-indigo-500'
                        }`}
                      />
                      {cardTouched.expiry && cardErrors.expiry && (
                        <p className="text-[10px] text-red-400 font-medium flex items-center gap-1 mt-1">
                          <FiAlertCircle className="w-3 h-3 shrink-0" /> {cardErrors.expiry}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex justify-between items-center">
                        <span>CVV (CVC)</span>
                        {cardTouched.cvc && !cardErrors.cvc && cardCvc && (
                          <span className="text-emerald-400 flex items-center gap-0.5 text-[8px] font-bold"><FiCheck className="w-3 h-3" /> Valid</span>
                        )}
                      </label>
                      <input
                        type="text"
                        required
                        value={cardCvc}
                        onChange={(e) => {
                          const formatted = e.target.value.replace(/\D/g, '').slice(0, 4);
                          setCardCvc(formatted);
                          if (cardTouched.cvc) {
                            setCardErrors(prev => ({ ...prev, cvc: validateCardField('cvc', formatted, { cardNumber }) }));
                          }
                        }}
                        onFocus={() => setCardFocused('cvv')}
                        onBlur={() => {
                          setCardFocused('');
                          setCardTouched(prev => ({ ...prev, cvc: true }));
                          setCardErrors(prev => ({ ...prev, cvc: validateCardField('cvc', cardCvc, { cardNumber }) }));
                        }}
                        placeholder="123"
                        className={`w-full px-3 py-2.5 bg-gray-900 border rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none transition-all text-center ${
                          cardTouched.cvc && cardErrors.cvc
                            ? 'border-red-500/80 bg-red-500/5 text-red-200 focus:ring-1 focus:ring-red-500/50'
                            : 'border-gray-800 focus:ring-1 focus:ring-indigo-500'
                        }`}
                      />
                      {cardTouched.cvc && cardErrors.cvc && (
                        <p className="text-[10px] text-red-400 font-medium flex items-center gap-1 mt-1">
                          <FiAlertCircle className="w-3 h-3 shrink-0" /> {cardErrors.cvc}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-gray-900 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDepositStep('select');
                        setPaymentMethod('');
                      }}
                      className="px-4 py-2.5 bg-gray-900 hover:bg-gray-850 border border-gray-800 text-gray-300 text-xs font-semibold rounded-xl transition-colors"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={depositing}
                      className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-all shadow-lg"
                    >
                      {depositing ? 'Processing...' : `PAY ₹${parseFloat(depositAmount).toLocaleString()}`}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 5: Net Banking Selection & Login */}
            {depositStep === 'netbanking' && (
              <div className="space-y-4 pt-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-150 flex items-center gap-2">
                    <FiGlobe className="text-indigo-400 animate-pulse" /> Net Banking Transfer
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Secure bank portal redirect checkout simulation</p>
                </div>

                {nbStep === 'select_bank' && (
                  <div className="space-y-4">
                    <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest">Select From Top Banks</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { id: 'SBI', name: 'State Bank of India', code: 'SBI', color: 'bg-blue-600/10 border-blue-500/20 text-blue-400' },
                        { id: 'HDFC', name: 'HDFC Bank', code: 'HDFC', color: 'bg-red-655/10 border-red-500/20 text-red-400' },
                        { id: 'ICICI', name: 'ICICI Bank', code: 'ICICI', color: 'bg-amber-600/10 border-amber-500/20 text-amber-400' },
                        { id: 'AXIS', name: 'Axis Bank', code: 'AXIS', color: 'bg-purple-600/10 border-purple-500/20 text-purple-400' },
                        { id: 'KOTAK', name: 'Kotak Bank', code: 'KOTAK', color: 'bg-red-800/10 border-red-900/25 text-red-300' }
                      ].map((bank) => (
                        <button
                          key={bank.id}
                          onClick={() => setSelectedBank(bank.name)}
                          className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all group ${selectedBank === bank.name
                            ? 'bg-indigo-650/15 border-indigo-500 shadow-md shadow-indigo-650/10'
                            : 'bg-gray-900 border-gray-800 hover:border-gray-700'
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black border ${bank.color}`}>
                              {bank.code}
                            </span>
                            <span className="text-xs font-bold text-gray-250 truncate max-w-[120px]">{bank.name}</span>
                          </div>
                          {selectedBank === bank.name && <span className="text-indigo-400 text-xs">✓</span>}
                        </button>
                      ))}
                    </div>

                    <div className="flex justify-end gap-3 pt-3 border-t border-gray-900">
                      <button
                        type="button"
                        onClick={() => {
                          setDepositStep('select');
                          setPaymentMethod('');
                        }}
                        className="px-4 py-2.5 bg-gray-900 hover:bg-gray-850 border border-gray-805 text-gray-300 text-xs font-semibold rounded-xl transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={!selectedBank}
                        onClick={() => setNbStep('login')}
                        className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-all"
                      >
                        Proceed to Login
                      </button>
                    </div>
                  </div>
                )}

                {nbStep === 'login' && (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-indigo-950/20 border border-indigo-900/30 text-center text-xs text-indigo-300">
                      Authenticating via Portal: <span className="font-bold text-gray-200">{selectedBank}</span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Netbanking Username</label>
                        <input
                          type="text"
                          value={nbUsername}
                          onChange={(e) => setNbUsername(e.target.value)}
                          placeholder="Enter customer ID / Username"
                          className="w-full px-3.5 py-2.5 bg-gray-900 border border-gray-800 rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[8.5px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Portal Password</label>
                        <input
                          type="password"
                          value={nbPassword}
                          onChange={(e) => setNbPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 bg-gray-900 border border-gray-800 rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-3 border-t border-gray-900">
                      <button
                        type="button"
                        onClick={() => setNbStep('select_bank')}
                        className="px-4 py-2.5 bg-gray-900 hover:bg-gray-850 border border-gray-805 text-gray-300 text-xs font-semibold rounded-xl transition-colors"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={depositing || !nbUsername || !nbPassword}
                        onClick={handleDepositSubmit}
                        className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-all font-semibold shadow-lg"
                      >
                        {depositing ? 'Processing...' : `AUTHORIZE ₹${parseFloat(depositAmount).toLocaleString()}`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      )}

      {/* Withdrawal Modal (PayPal/Bank transfer simulation) */}
      {withdrawOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-up relative">
            <button
              onClick={() => setWithdrawOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-gray-150 flex items-center gap-2">
                <FaRupeeSign className="text-indigo-400" /> Withdraw Earnings
              </h3>
              <p className="text-xs text-gray-500 mt-1">Deduct earnings from platform balance to external accounts.</p>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              {/* Withdrawal Amount */}
              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Withdraw Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="e.g. 1500"
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Account Address details */}
              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">PayPal Email or IBAN bank details</label>
                <input
                  type="text"
                  required
                  value={withdrawEmail}
                  onChange={(e) => setWithdrawEmail(e.target.value)}
                  placeholder="e.g. creator@paypal.com"
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWithdrawOpen(false)}
                  className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawing || !withdrawAmount}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  {withdrawing ? 'Processing Payout...' : 'Confirm Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletView;
