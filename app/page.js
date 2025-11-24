'use client';

import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Wallet, ArrowRightLeft, TrendingUp, DollarSign, RefreshCw, Lock, ChevronRight, ShieldCheck, Globe, Zap } from 'lucide-react';

// --- CONFIGURATION ---
const DEX_ADDRESS = "0x5cdCA114Bd61C1dD724Bc22a4071084ea545532e";
const XKX_ADDRESS = "0xC57fBC5B14CC735eC8727b990f6751d2ad37165";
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
    <div className="min-h-screen selection:bg-[#D4AF37] selection:text-black">

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#D4AF37] opacity-[0.04] blur-[150px] rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#C5A028] opacity-[0.03] blur-[150px] rounded-full"></div>
      </div>

      {/* Navbar */}
      <nav className="fixed w-full top-0 z-50 glass-panel border-b-0 border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gradient-to-br from-[#D4AF37] to-[#8A6E2F] rounded-full flex items-center justify-center shadow-gold">
              <span className="font-bold text-black text-xl font-serif">G</span>
            </div>
            <h1 className="text-2xl font-light tracking-wide text-white">GOLD<span className="font-bold text-[#D4AF37]">DEX</span></h1>
          </div>

          <div className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-4 text-sm">
              <span className="text-gray-500 uppercase tracking-widest text-xs font-medium">Live Price</span>
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <Globe size={14} />
                <span className="font-mono text-lg">${parseFloat(goldPrice).toFixed(2)}</span>
                <span className="text-xs text-gray-600">/g</span>
              </div>
            </div>

            {!account ? (
              <button
                onClick={connectWallet}
                className="btn-glow bg-[#D4AF37] text-black font-medium py-2.5 px-8 rounded-full transition-all shadow-lg shadow-[#D4AF37]/20 hover:shadow-[#D4AF37]/40 flex items-center gap-2 text-sm tracking-wide"
              >
                <Wallet size={16} /> CONNECT WALLET
              </button>
            ) : (
              <div className="glass-panel border border-[#D4AF37]/30 text-xs py-2 px-4 rounded-full flex items-center gap-3 shadow-gold">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></div>
                <span className="font-mono text-[#D4AF37] tracking-wider">{account.slice(0, 6)}...{account.slice(-4)}</span>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-40 pb-20 px-6 max-w-7xl mx-auto relative z-10">

        {/* Hero Section */}
        <div className="text-center mb-20 animate-float">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel border border-[#D4AF37]/20 mb-6">
            <Zap size={12} className="text-[#D4AF37]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">Powered by Polygon</span>
          </div>
          <h2 className="text-6xl md:text-8xl font-extralight mb-8 text-white tracking-tight">
            Digital <span className="font-serif italic text-[#D4AF37]">Gold</span> Standard
          </h2>
          <p className="text-gray-400 text-lg font-light max-w-2xl mx-auto leading-relaxed tracking-wide">
            The most secure way to trade gold on-chain. Pegged 1:1 with real-world assets.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

          {/* LEFT COLUMN: Portfolio & Stats */}
          <div className="lg:col-span-7 space-y-8">

            {/* Portfolio Card */}
            <div className="glass-panel rounded-[2rem] p-10 relative overflow-hidden group hover:border-[#D4AF37]/20 transition-all duration-700">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#D4AF37]/5 blur-[100px] rounded-full pointer-events-none group-hover:bg-[#D4AF37]/10 transition-all duration-700"></div>

              <div className="flex justify-between items-start mb-12">
                <div>
                  <h3 className="text-[#D4AF37] text-xs font-medium uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
                    Portfolio Overview
                  </h3>
                  <p className="text-3xl font-light text-white">Your Assets</p>
                </div>
                <div className="p-4 glass-panel rounded-full border border-white/5">
                  <ShieldCheck size={24} className="text-[#D4AF37]" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/[0.02] p-8 rounded-3xl border border-white/5 hover:border-[#D4AF37]/20 transition-all duration-500 group/card">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-green-500/5 flex items-center justify-center text-green-500 group-hover/card:bg-green-500/10 transition-colors">
                      <DollarSign size={22} />
                    </div>
                    <span className="text-gray-400 text-xs uppercase tracking-wider">USDT Balance</span>
                  </div>
                  <div className="text-4xl font-light text-white tracking-tight">${parseFloat(balanceUSDT).toFixed(2)}</div>
                </div>

                <div className="bg-white/[0.02] p-8 rounded-3xl border border-white/5 hover:border-[#D4AF37]/20 transition-all duration-500 group/card">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-[#D4AF37]/5 flex items-center justify-center text-[#D4AF37] group-hover/card:bg-[#D4AF37]/10 transition-colors">
                      <Lock size={22} />
                    </div>
                    <span className="text-gray-400 text-xs uppercase tracking-wider">Gold Holdings</span>
                  </div>
                  <div className="text-4xl font-light text-[#D4AF37] tracking-tight">{parseFloat(balanceXKX).toFixed(4)} <span className="text-lg text-gray-600 font-normal">g</span></div>
                </div>
              </div>
            </div>

            {/* Market Info */}
            <div className="grid grid-cols-3 gap-6">
              <div className="glass-panel p-8 rounded-3xl text-center hover:bg-white/[0.04] transition-all duration-500">
                <p className="text-gray-600 text-[10px] uppercase tracking-[0.2em] mb-3">Volume (24h)</p>
                <p className="text-2xl font-light text-white">$1.2M+</p>
              </div>
              <div className="glass-panel p-8 rounded-3xl text-center hover:bg-white/[0.04] transition-all duration-500">
                <p className="text-gray-600 text-[10px] uppercase tracking-[0.2em] mb-3">Total Supply</p>
                <p className="text-2xl font-light text-white">500kg</p>
              </div>
              <div className="glass-panel p-8 rounded-3xl text-center hover:bg-white/[0.04] transition-all duration-500">
                <p className="text-gray-600 text-[10px] uppercase tracking-[0.2em] mb-3">Holders</p>
                <p className="text-2xl font-light text-white">12.5k</p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Trading Interface */}
          <div className="lg:col-span-5">
            <div className="glass-panel rounded-[2.5rem] p-2 sticky top-32 shadow-2xl shadow-black/50 backdrop-blur-2xl border border-white/10">
              <div className="bg-[#050505]/60 rounded-[2rem] p-8 border border-white/5">

                {/* Tabs */}
                <div className="grid grid-cols-2 gap-2 p-1.5 bg-black/40 rounded-2xl mb-10 border border-white/5">
                  <button
                    onClick={() => setMode("BUY")}
                    className={`py-4 rounded-xl font-medium text-xs tracking-[0.1em] transition-all duration-500 ${mode === "BUY" ? "bg-[#1a1a1a] text-[#D4AF37] shadow-lg border border-[#D4AF37]/20" : "text-gray-600 hover:text-gray-400"}`}
                  >
                    BUY
                  </button>
                  <button
                    onClick={() => setMode("SELL")}
                    className={`py-4 rounded-xl font-medium text-xs tracking-[0.1em] transition-all duration-500 ${mode === "SELL" ? "bg-[#1a1a1a] text-red-400 shadow-lg border border-red-500/20" : "text-gray-600 hover:text-gray-400"}`}
                  >
                    SELL
                  </button>
                </div>

                {/* Input Area */}
                <div className="space-y-8">
                  <div className="relative group">
                    <label className="text-[10px] text-gray-500 ml-1 mb-3 block uppercase tracking-[0.2em]">Amount (Grams)</label>
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full glass-input py-4 pl-0 pr-16 text-4xl font-light text-white placeholder-gray-800 outline-none bg-transparent"
                      />
                      <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[#D4AF37] font-medium text-sm tracking-widest">XKX</span>
                    </div>
                  </div>

                  <div className="flex justify-center -my-4 relative z-10">
                    <div className="bg-[#050505] p-3 rounded-full border border-[#D4AF37]/20 shadow-xl">
                      <ArrowRightLeft size={14} className="text-[#D4AF37]" />
                    </div>
                  </div>

                  <div className="relative">
                    <label className="text-[10px] text-gray-500 ml-1 mb-3 block uppercase tracking-[0.2em]">Estimated Cost</label>
                    <div className="w-full py-4 text-4xl font-light text-gray-400 flex justify-between items-center border-b border-white/5">
                      <span>${estimatedTotal}</span>
                      <span className="text-xs text-gray-700 tracking-widest">USDT</span>
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="mt-10 space-y-4 pt-6">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600 tracking-wide">Rate</span>
                    <span className="text-gray-400 font-mono">1 XKX = ${parseFloat(goldPrice).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600 tracking-wide">Network Fee</span>
                    <span className="text-[#D4AF37] font-mono">~${fee}</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium pt-4 border-t border-white/5">
                    <span className="text-white tracking-wide">You Receive</span>
                    <span className={`font-mono ${mode === "BUY" ? "text-[#D4AF37]" : "text-green-400"}`}>
                      {mode === "BUY" ? `${amount || 0} XKX` : `$${netTotal} USDT`}
                    </span>
                  </div>
                </div>

                {/* Action Button */}
                {account ? (
                  <button
                    onClick={handleTrade}
                    disabled={isLoading || !amount}
                    className={`w-full mt-10 py-5 rounded-2xl font-medium text-sm tracking-[0.2em] shadow-lg transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-1 btn-glow
                      ${mode === "BUY"
                        ? "bg-[#D4AF37] text-black shadow-[#D4AF37]/20"
                        : "bg-red-900/80 text-white shadow-red-900/20 border border-red-500/20"
                      }`}
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-3">
                        <RefreshCw className="animate-spin" size={16} /> PROCESSING
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-3">
                        CONFIRM TRADE <ChevronRight size={16} />
                      </span>
                    )}
                  </button>
                ) : (
                  <button onClick={connectWallet} className="w-full mt-10 py-5 bg-white/5 hover:bg-white/10 text-gray-400 rounded-2xl font-medium text-sm tracking-[0.2em] transition-all border border-white/5 hover:border-white/10">
                    CONNECT WALLET
                  </button>
                )}

                {/* Status Message */}
                {status && (
                  <div className="mt-6 text-center text-xs text-[#D4AF37] animate-pulse font-medium tracking-wide">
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