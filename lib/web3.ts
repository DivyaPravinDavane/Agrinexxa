import Web3 from "web3";

// Deterministic keccak256 on-chain proof hash using Web3.js utils
// Works on both server and client without requiring an active RPC node
export function computeCommissionProofHash(params: {
  type: string;
  beneficiaryAgentId: string;
  sourceUserId: string;
  orderId?: string | null;
  level: number;
  amount: number;
}): string {
  const raw = [
    params.type,
    params.beneficiaryAgentId,
    params.sourceUserId,
    params.orderId || "REG",
    String(params.level),
    params.amount.toFixed(2),
  ].join("|");
  return Web3.utils.sha3(raw) || "0x0";
}

export function computeReferralProofHash(ancestorId: string, descendantId: string, depth: number): string {
  return Web3.utils.sha3(`AGRINEXXA_REF|${ancestorId}|${descendantId}|L${depth}`) || "0x0";
}

export function isValidEvmAddress(address: string): boolean {
  try {
    return Web3.utils.isAddress(address);
  } catch {
    return false;
  }
}

export function shortenAddress(address?: string | null): string {
  if (!address) return "";
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Approximate INR -> ETH/MATIC conversion for Web3 checkout display
export const INR_PER_ETH = 245000;
export function inrToEth(inr: number): string {
  return (inr / INR_PER_ETH).toFixed(5);
}
