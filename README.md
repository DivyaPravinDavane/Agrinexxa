# Agri Nexxa — Multi-Level Agent & Agri-Commerce Platform

Built with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Web3.js v4**, **Recharts**, and **Prisma ORM**.

## Key Features
- **Agricultural Storefront**: Home with animated 4-step *How It Works*, interactive 10-level MLM payout simulator, searchable/filterable catalog, product detail pages with **Share & Earn**, Cart & Checkout (COD, UPI, and **Web3.js Crypto**), and Order Tracking.
- **Zero-Friction Customer-to-Agent Program**: Any customer can become an agent in **1 click** from the navbar or dashboard. Generates a unique referral code (`AGR-XXXX`) and tracks referrals via a **30-day `?ref=CODE` cookie** in `middleware.ts`.
- **10-Level MLM Commission Engine**:
  - Indexed **Closure Table** (`AgentClosure`) for fast 1..10 level ancestor & downline queries.
  - Supports both **Order Commissions** and **Registration Commissions** (percentage or fixed per level).
  - **Idempotent** commission creation + automatic **Commission Reversal** on order cancellation/refund.
  - **Append-only Wallet Ledger** (`WalletLedger`) with fund locking on withdrawal requests.
- **Web3.js Integration**:
  - Connect MetaMask (or built-in Demo Wallet) directly in the Navbar, Checkout, Agent Profile, and Admin Payouts.
  - Deterministic `web3.utils.sha3` (`keccak256`) on-chain proof hashes for every commission transaction + wallet signature verification.
  - Web3 Crypto Checkout and Admin Web3 Payout disbursement.
- **Admin Console**: Manage agents & inspect any agent's downline tree, update order statuses to trigger/reverse commissions, configure 10-level commission rules with margin-ceiling warnings (>15%), process withdrawals with CSV export, and inspect immutable audit logs.

## Demo Accounts (Pre-Seeded)
| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Top Agent** | `divya@gmail.com` | `agent123` | Ref code `AGR-DIVYA`, 3-level downline, wallet & history |
| **Super Admin** | `admin@agrinexxa.in` | `admin123` | Full Admin Console access |
| **Customer** | `farmer@agrinexxa.in` | `agent123` | Test 1-click "Become an Agent" upgrade |

## Running Locally
Requires **Node.js 20+**.

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Switching to MySQL / MariaDB (phpMyAdmin)
By default, `prisma/schema.prisma` uses SQLite (`file:./dev.db`) so it runs immediately with zero setup. To deploy against MySQL/MariaDB managed via phpMyAdmin:
1. Update `provider = "mysql"` in `prisma/schema.prisma`.
2. Set `DATABASE_URL="mysql://user:password@host:3306/agrinexxa"` in `.env`.
3. Run `npx prisma db push && npm run db:seed`.
