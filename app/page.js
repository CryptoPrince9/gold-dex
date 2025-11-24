'use client';

import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Wallet, ArrowRightLeft, TrendingUp, DollarSign, RefreshCw, Lock, ChevronRight, ShieldCheck, Globe } from 'lucide-react';

// --- CONFIGURATION ---
const DEX_ADDRESS = "0x5cdCA114Bd61C1dD724Bc22a4071084ea545532e";
const XKX_ADDRESS = "0xC57f3BC5B14CC735eC8727b990f6751d2ad37165";
const USDT_ADDRESS = "0xc2132D05D31c914a87C6611C10748AEb04B58e8F";
const RPC_URL = "https://polygon-rpc.com";

const DEX_ABI = [
  "function buyWithUSDT(uint256 _amountXKX) external",
  "function sellXKX(uint256 _amountXKX) external",
  "function getGoldPricePerGramInUSD() public view returns (uint256)"
];

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)"
];

export default function GoldDashboard() {
  // State
  const [account, setAccount] = useState(null);
  const [goldPrice, setGoldPrice] = useState("0.00");
  const [mode, setMode] = useState("BUY");
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState("");

  // User Dashboard Data
  const [balanceUSDT, setBalanceUSDT] = useState("0.00");
  const [balanceXKX, setBalanceXKX] = useState("0.00");

  // --- INITIALIZATION ---
  useEffect(() => {
    fetchGlobalData();
    const interval = setInterval(fetchGlobalData, 10000);
    return () => clearInterval(interval);
  }, [account]);

  const fetchGlobalData = async () => {
    try {
      // Fetch Live Gold Price (Free API)
      try {
        const response = await fetch('https://data-asg.goldprice.org/dbXRates/USD');
        const data = await response.json();
        if (data.items && data.items.length > 0) {
          const pricePerOunce = data.items[0].xauPrice;
          const pricePerGram = pricePerOunce / 31.1034768;
          setGoldPrice(pricePerGram.toFixed(2));
        }
      } catch (apiErr) {
        console.error("API Fetch Error:", apiErr);
      }

      if (account && window.ethereum) {
        const web3Provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await web3Provider.getSigner();

        const usdtContract = new ethers.Contract(USDT_ADDRESS, ERC20_ABI, signer);
        const xkxContract = new ethers.Contract(XKX_ADDRESS, ERC20_ABI, signer);

        const usdtBal = await usdtContract.balanceOf(account);
        const xkxBal = await xkxContract.balanceOf(account);

        setBalanceUSDT(ethers.formatUnits(usdtBal, 6));
        setBalanceXKX(ethers.formatUnits(xkxBal, 18));
      }
    } catch (err) {
      console.error("Data Fetch Error:", err);
    }
  };

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        setAccount(await signer.getAddress());
      } catch (error) {
        console.error("Connection failed", error);
      }
    } else {
      setStatus("Please install MetaMask to trade.");
      setTimeout(() => setStatus(""), 5000);
    }
  };

  // --- TRANSACTION LOGIC ---
  const handleTrade = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    setIsLoading(true);
    setStatus("Initiating Transaction...");

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, signer);
      const amountWei = ethers.parseUnits(amount, 18);

      if (mode === "BUY") {
        const usdt = new ethers.Contract(USDT_ADDRESS, ERC20_ABI, signer);
        const cost = parseFloat(goldPrice) * parseFloat(amount);
        const costWithBuffer = cost * 1.01;
        const costUSDTWei = ethers.parseUnits(costWithBuffer.toFixed(6), 6);

        setStatus("Step 1/2: Approving USDT...");
        const txApprove = await usdt.approve(DEX_ADDRESS, costUSDTWei);
        await txApprove.wait();

        setStatus("Step 2/2: Buying Gold XKX...");
        const txBuy = await dex.buyWithUSDT(amountWei);
        await txBuy.wait();

      } else {
        const xkx = new ethers.Contract(XKX_ADDRESS, ERC20_ABI, signer);

        setStatus("Step 1/2: Approving XKX...");
        const txApprove = await xkx.approve(DEX_ADDRESS, amountWei);
        await txApprove.wait();

        setStatus("Step 2/2: Selling for USDT...");
        const txSell = await dex.sellXKX(amountWei);
        await txSell.wait();
      }

      setStatus("Success! Updating balances...");
      setAmount("");
      await fetchGlobalData();
      setTimeout(() => setStatus(""), 3000);

    } catch (err) {
      console.error(err);
      setStatus("Failed: " + (err.reason || err.message.slice(0, 50)));
    }
    setIsLoading(false);
  };

  // Calculations for UI
  const estimatedTotal = amount ? (parseFloat(amount) * parseFloat(goldPrice)).toFixed(2) : "0.00";
  const fee = amount ? (parseFloat(estimatedTotal) * 0.001).toFixed(2) : "0.00";
  const netTotal = (parseFloat(estimatedTotal) - parseFloat(fee)).toFixed(2);

  return (
    <div className="min-h-screen bg-[#0B0E11] text-gray-100 font-sans selection:bg-[#FFD700] selection:text-black overflow-x-hidden">

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#FFD700] opacity-[0.03] blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#FFD700] opacity-[0.02] blur-[120px] rounded-full"></div>
      </div>

      {/* Navbar */}
      <nav className="fixed w-full top-0 z-50 glass-panel border-b-0">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FFD700] to-[#B8860B] rounded-xl flex items-center justify-center shadow-gold transform rotate-3 hover:rotate-0 transition-all duration-300">
              <span className="font-bold text-black text-xl">G</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Gold<span className="text-[#FFD700]">Dex</span></h1>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-3 text-sm glass-panel px-4 py-2 rounded-full border border-white/5">
              <span className="text-gray-400 flex items-center gap-2"><Globe size={14} /> Live Gold Price:</span>
              <span className="text-[#FFD700] font-mono font-bold text-lg">${parseFloat(goldPrice).toFixed(2)} <span className="text-xs text-gray-500">/g</span></span>
            </div>

            {!account ? (
              <button
                onClick={connectWallet}
                className="bg-gradient-to-r from-[#FFD700] to-[#B8860B] hover:from-[#FFC000] hover:to-[#DAA520] text-black font-bold py-2.5 px-6 rounded-xl transition-all shadow-lg shadow-[#FFD700]/20 hover:shadow-[#FFD700]/40 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <Wallet size={18} /> Connect Wallet
              </button>
            ) : (
              <div className="glass-panel border border-[#FFD700]/20 text-sm py-2 px-4 rounded-xl flex items-center gap-3 shadow-gold">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></div>
                <span className="font-mono text-[#FFD700]">{account.slice(0, 6)}...{account.slice(-4)}</span>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto relative z-10">

        {/* Hero Section */}
        <div className="text-center mb-16 animate-float">
          <h2 className="text-5xl md:text-7xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white via-gray-200 to-gray-600">
            Trade Gold on the <br /> <span className="text-[#FFD700]">Blockchain</span>
          </h2>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
            Secure, instant, and pegged to real-world gold prices. Experience the future of asset trading with Gold-Dex.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: Portfolio & Stats */}
          <div className="lg:col-span-7 space-y-6">

            {/* Portfolio Card */}
            <div className="glass-panel rounded-3xl p-8 relative overflow-hidden group hover:border-[#FFD700]/30 transition-all duration-500">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#FFD700]/5 blur-[80px] rounded-full pointer-events-none group-hover:bg-[#FFD700]/10 transition-all duration-500"></div>

              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-gray-400 text-sm font-medium uppercase tracking-widest mb-1 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-[#FFD700]" /> Your Portfolio
                  </h3>
                  <p className="text-2xl font-bold text-white">Asset Overview</p>
                </div>
                <div className="p-3 glass-panel rounded-xl">
                  <Lock size={20} className="text-[#FFD700]" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-black/40 p-6 rounded-2xl border border-white/5 hover:border-[#FFD700]/20 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                      <DollarSign size={20} />
                    </div>
                    <span className="text-gray-400 text-sm font-medium">USDT Balance</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-white tracking-tight">${parseFloat(balanceUSDT).toFixed(2)}</div>
                </div>

                <div className="bg-black/40 p-6 rounded-2xl border border-white/5 hover:border-[#FFD700]/20 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-[#FFD700]/10 flex items-center justify-center text-[#FFD700]">
                      <TrendingUp size={20} />
                    </div>
                    <span className="text-gray-400 text-sm font-medium">Gold XKX Holdings</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-[#FFD700] tracking-tight">{parseFloat(balanceXKX).toFixed(4)} <span className="text-lg text-gray-500">g</span></div>
                </div>
              </div>
            </div>

            {/* Market Info */}
            <div className="grid grid-cols-3 gap-4">
              <div className="glass-panel p-6 rounded-2xl text-center hover:bg-white/5 transition-all">
                <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">24h Volume</p>
                <p className="text-xl font-bold text-white">$1.2M+</p>
              </div>
              <div className="glass-panel p-6 rounded-2xl text-center hover:bg-white/5 transition-all">
                <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Total Supply</p>
                <p className="text-xl font-bold text-white">500kg</p>
              </div>
              <div className="glass-panel p-6 rounded-2xl text-center hover:bg-white/5 transition-all">
                <p className="text-gray-500 text-xs uppercase tracking-wider mb-2">Holders</p>
                <p className="text-xl font-bold text-white">12.5k</p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Trading Interface */}
          <div className="lg:col-span-5">
            <div className="glass-panel rounded-3xl p-1 sticky top-32 shadow-2xl shadow-black/50 backdrop-blur-xl">
              <div className="bg-[#0B0E11]/80 rounded-[20px] p-6 border border-white/5">

                {/* Tabs */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-black/40 rounded-xl mb-8">
                  <button
                    onClick={() => setMode("BUY")}
                    className={`py-3 rounded-lg font-bold text-sm transition-all duration-300 ${mode === "BUY" ? "bg-green-600 text-white shadow-lg shadow-green-900/50" : "text-gray-500 hover:text-gray-300 hover:bg-white/5"}`}
                  >
                    BUY GOLD
                  </button>
                  <button
                    onClick={() => setMode("SELL")}
                    className={`py-3 rounded-lg font-bold text-sm transition-all duration-300 ${mode === "SELL" ? "bg-red-600 text-white shadow-lg shadow-red-900/50" : "text-gray-500 hover:text-gray-300 hover:bg-white/5"}`}
                  >
                    SELL GOLD
                  </button>
                </div>

                {/* Input Area */}
                <div className="space-y-6">
                  <div className="relative group">
                    <label className="text-xs text-gray-400 ml-1 mb-2 block uppercase tracking-wider font-medium">Amount (Grams)</label>
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full glass-input rounded-xl py-5 pl-5 pr-20 text-2xl font-mono text-white placeholder-gray-600 outline-none"
                      />
                      <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[#FFD700] font-bold text-lg">XKX</span>
                    </div>
                  </div>

                  <div className="flex justify-center -my-2 relative z-10">
                    <div className="bg-[#1A1D21] p-2 rounded-full border border-gray-700 shadow-xl">
                      <ArrowRightLeft size={16} className="text-gray-400 rotate-90" />
                    </div>
                  </div>

                  <div className="relative">
                    <label className="text-xs text-gray-400 ml-1 mb-2 block uppercase tracking-wider font-medium">Estimated Value</label>
                    <div className="w-full bg-black/20 border border-white/5 rounded-xl py-5 px-5 text-2xl font-mono text-gray-300 flex justify-between items-center">
                      <span>${estimatedTotal}</span>
                      <span className="text-sm text-gray-600 font-sans">USDT</span>
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="mt-8 space-y-3 border-t border-white/5 pt-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Exchange Rate</span>
                    <span className="text-gray-300 font-mono">1 XKX = ${parseFloat(goldPrice).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Network Fee</span>
                    <span className="text-[#FFD700] font-mono">~${fee}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold pt-2">
                    <span className="text-gray-300">You Receive</span>
                    <span className={`font-mono ${mode === "BUY" ? "text-green-400" : "text-green-400"}`}>
                      {mode === "BUY" ? `${amount || 0} XKX` : `$${netTotal} USDT`}
                    </span>
                  </div>
                </div>

                {/* Action Button */}
                {account ? (
                  <button
                    onClick={handleTrade}
                    disabled={isLoading || !amount}
                    className={`w-full mt-8 py-4 rounded-xl font-bold text-lg shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-1
                      ${mode === "BUY"
                        ? "bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white shadow-green-900/30"
                        : "bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white shadow-red-900/30"
                      }`}
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <RefreshCw className="animate-spin" size={20} /> Processing...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        {mode} NOW <ChevronRight size={20} />
                      </span>
                    )}
                  </button>
                ) : (
                  <button onClick={connectWallet} className="w-full mt-8 py-4 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl font-bold transition-all border border-white/5 hover:border-white/10">
                    Connect Wallet to Trade
                  </button>
                )}

                {/* Status Message */}
                {status && (
                  <div className="mt-4 text-center text-sm text-[#FFD700] animate-pulse font-medium bg-[#FFD700]/5 py-2 rounded-lg border border-[#FFD700]/10">
                    {status}
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}