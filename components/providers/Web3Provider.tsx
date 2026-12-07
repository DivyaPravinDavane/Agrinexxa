"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import Web3 from "web3";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, cb: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface Web3ContextValue {
  account: string | null;
  chainId: string | null;
  balanceEth: string | null;
  isDemoWallet: boolean;
  hasMetaMask: boolean;
  connecting: boolean;
  connectWallet: () => Promise<string | null>;
  connectDemoWallet: () => string;
  disconnectWallet: () => void;
  signMessage: (message: string) => Promise<string>;
  sendDemoOrLivePayment: (toAddress: string, ethAmount: string) => Promise<string>;
}

const Web3Context = createContext<Web3ContextValue>({
  account: null,
  chainId: null,
  balanceEth: null,
  isDemoWallet: false,
  hasMetaMask: false,
  connecting: false,
  connectWallet: async () => null,
  connectDemoWallet: () => "",
  disconnectWallet: () => {},
  signMessage: async () => "",
  sendDemoOrLivePayment: async () => "",
});

const DEMO_WALLET = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [balanceEth, setBalanceEth] = useState<string | null>(null);
  const [isDemoWallet, setIsDemoWallet] = useState(false);
  const [hasMetaMask, setHasMetaMask] = useState(false);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    setHasMetaMask(typeof window !== "undefined" && Boolean(window.ethereum));
    try {
      const savedDemo = localStorage.getItem("agrinexxa_demo_wallet");
      if (savedDemo) {
        setAccount(savedDemo);
        setChainId("0x13882"); // Polygon Amoy testnet
        setBalanceEth("1.4250");
        setIsDemoWallet(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const connectDemoWallet = useCallback(() => {
    setAccount(DEMO_WALLET);
    setChainId("0x13882");
    setBalanceEth("1.4250");
    setIsDemoWallet(true);
    try {
      localStorage.setItem("agrinexxa_demo_wallet", DEMO_WALLET);
    } catch {
      // ignore
    }
    return DEMO_WALLET;
  }, []);

  const connectWallet = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      return connectDemoWallet();
    }
    setConnecting(true);
    try {
      const web3 = new Web3(window.ethereum as never);
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      if (accounts && accounts.length > 0) {
        const addr = web3.utils.toChecksumAddress(accounts[0]);
        const cid = String(await web3.eth.getChainId());
        const balWei = await web3.eth.getBalance(addr);
        const balEth = Number(web3.utils.fromWei(balWei, "ether")).toFixed(4);
        setAccount(addr);
        setChainId(cid);
        setBalanceEth(balEth);
        setIsDemoWallet(false);
        localStorage.removeItem("agrinexxa_demo_wallet");
        return addr;
      }
      return null;
    } catch (err) {
      console.error("Web3 connect error:", err);
      return null;
    } finally {
      setConnecting(false);
    }
  }, [connectDemoWallet]);

  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setChainId(null);
    setBalanceEth(null);
    setIsDemoWallet(false);
    try {
      localStorage.removeItem("agrinexxa_demo_wallet");
    } catch {
      // ignore
    }
  }, []);

  const signMessage = useCallback(
    async (message: string) => {
      if (isDemoWallet || !window.ethereum || !account) {
        // Deterministic Web3.js keccak256 demo signature
        return Web3.utils.sha3(`AGRINEXXA_SIG|${account || DEMO_WALLET}|${message}`) || "0x0";
      }
      const web3 = new Web3(window.ethereum as never);
      return web3.eth.personal.sign(message, account, "");
    },
    [account, isDemoWallet]
  );

  const sendDemoOrLivePayment = useCallback(
    async (toAddress: string, ethAmount: string) => {
      if (isDemoWallet || !window.ethereum || !account) {
        const simulatedHash =
          Web3.utils.sha3(`TX|${account || DEMO_WALLET}|${toAddress}|${ethAmount}|${Date.now()}`) ||
          "0x0";
        return simulatedHash;
      }
      const web3 = new Web3(window.ethereum as never);
      const valueWei = web3.utils.toWei(ethAmount, "ether");
      const receipt = await web3.eth.sendTransaction({
        from: account,
        to: toAddress,
        value: valueWei,
      });
      return String(receipt.transactionHash);
    },
    [account, isDemoWallet]
  );

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        balanceEth,
        isDemoWallet,
        hasMetaMask,
        connecting,
        connectWallet,
        connectDemoWallet,
        disconnectWallet,
        signMessage,
        sendDemoOrLivePayment,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  return useContext(Web3Context);
}
