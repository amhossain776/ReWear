# ReWear — Second-Hand Fashion C2C Marketplace

**Course:** CSE327 - Software Engineering  
**Team Members:**
- Sarah Khurshed (`2321344642`)
- Asima Tasnim (`2321580642`)
- Asif Mohammad Hossain (`2322472042`)

ReWear is a cross-platform React Native (Expo + TypeScript) & Supabase C2C mobile marketplace for buying, selling, and exchanging pre-loved clothing, apparel, footwear, and accessories.

---

## Key Features Implemented
- **Guest, Buyer, Seller, and Administrator Roles** matching the ReWear Use-Case Diagram (`Figure 1`).
- **Mandatory Product Transparency & Photo Verification**: Sellers must upload at least one contemporary photo and disclose `Product Condition` using exact domain terminology (`Brand new`, `Like new`, `Gently used`, `Moderately used`, `Heavily used`), original purchase details, total usage duration, and any damage/wear.
- **Cash on Delivery Checkout & Concurrency Guard (`ReWear.UC.04` & `Figure 4`)**: Atomically verifies product availability, marks items as `reserved`, notifies the seller (`"Item Sold!"`), and handles the `Product Already Sold` exception cleanly.
- **Peer-to-Peer Product Exchange System**: Propose direct item-for-item barters without monetary transactions, and accept, reject, or cancel requests in real time.
- **Real-Time Buyer-Seller Messaging & Notifications**: Instant chat threads and live alerts.
- **Complaint & Moderation System**: Formal dispute reports with photographic evidence upload plus an Admin Dashboard for user suspension, listing moderation, category management, complaint resolution, and analytics.
- **Light Mode, Dark Mode, and Night Mode**: Switch anytime from the header pill or Profile screen (`Night Mode` provides ultra-low-glare OLED + warm amber eye comfort).

---

## Six Core Software Design Patterns (`src/patterns/`)
1. **Singleton Pattern** — `src/patterns/singleton/SupabaseClient.ts` (`SupabaseClientSingleton`)
2. **Facade Pattern** — `src/patterns/facade/BackendManager.ts` (`BackendManager`)
3. **Observer (Publish-Subscribe) Pattern** — `src/patterns/observer/RealtimeEventBus.ts` (`RealtimeEventBus`)
4. **Strategy Pattern** — `src/patterns/strategy/ProductSortStrategy.ts` (`ProductFeedContext` + 4 runtime sort strategies)
5. **Proxy Pattern** — `src/patterns/proxy/ImageCacheProxy.tsx` (`ImageCacheProxy` + `ImageCacheProxyService`)
6. **Decorator Pattern** — `src/patterns/decorator/withAuth.tsx` (`withAuth` & `withAdminRole` HOCs)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure live Supabase backend
cp .env.example .env
# Run supabase/schema.sql and supabase/seed.sql in your Supabase SQL Editor.
# Note: If .env is omitted, ReWear runs with its built-in prototype dataset
# mirroring supabase/schema.sql so every screen works immediately.

# 3. Start Expo
npx expo start

# 4. Run typecheck and Jest tests
npm run typecheck
npm test
```

### Demo Prototype Accounts
- **Buyer:** `asima@rewear.app` / `asima123`
- **Seller:** `sarah@rewear.app` / `sarah123`
- **Administrator:** `asif@rewear.app` / `asif123`
