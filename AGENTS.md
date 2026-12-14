<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use `sectorLabel` for displayed sector names; preserve source keys in filters, saved selections and financial calculations to avoid changing behavior when labels change.
- Render the global sector selector inline beside stock filters, not as a floating layout control, so navigation actions remain grouped.
- Calculate portfolio balances and realized returns in the shared pure chronological ledger; retain original purchases and sales so closed positions keep their event history.
- Feed portfolio monthly timelines from the complete ledger positions, never the active-only summary, so closing an asset cannot remove realized sales or eligible payouts from their months.
- Compute monthly sale-volume control from complete chronological ledgers across the user's portfolios; keep gross positive-gain tax estimates separate from performance and label them as non-definitive, because losses, operation types and external trades are not a full tax ledger. Persist its limit through owner-scoped authenticated settings and share the timeline year.
- Insert portfolio sales through an authenticated, owner-scoped atomic snapshot RPC after validating the dated balance; concurrent sale submissions must not oversell a position.
- Resolve blank simulator purchase prices on the server from the exact date's unadjusted daily close; never silently substitute another trading day.
- Manual quote refresh uses ordered batches with portfolio tickers first and writes to the shared per-ticker cache; subscribers read that cache so navigation cannot mask refreshed prices with older query data.
- Store macroeconomic series in the database catalog (macro_series/macro_observations) refreshed server-side from public BCB/Ipeadata APIs; valuations read premises via useMacroContext so new series need no code beyond a catalog row.
- Refresh macro indicators in bounded per-series requests with progressive cache invalidation; deduplicate and sort dated observations before upsert because official APIs can repeat periods across date windows.
- Share stock ordering through one selector, pure comparator and session-scoped query state across asset lists; portfolio rows retain active-before-closed priority and sorting never changes ledger calculations.
- Share configurable asset metrics through a normalized unique-key model and query-cache preference with browser persistence; table and position-card renderers use the same metadata without altering financial calculations. Main assets use page-level vertical scrolling and synchronized horizontal scrollers across sectors and the sticky header; pin ticker and price with opaque cells and shared widths so other metrics pass underneath on every viewport.
- Keep portfolio chart viewing in a dedicated fullscreen dialog component using the public TradingView embed; chart controls stay separate from position-history toggles to avoid nested buttons.
- Sector ranking math lives in pure src/lib/ranking.ts (100 shares, Data Com window, corporate-event quantity adjust); server fn only fetches data, so rules stay testable.
- Keep stock-search draft state inside its isolated input and apply list filtering through a cancellable, tested debounce, so typing does not rerender the asset list or refresh quote subscriptions on each key.

- Alternative data providers (HG Brasil, Bolsai, Partnr) keep per-user keys in user_settings and are called only from authenticated server functions; pure priority/merge/TTL rules live in src/lib/providers/merge.ts, alt quotes are cached client-side by per-source TTL and usage is counted per browser day, so free daily quotas are not burned by polling and keys never reach the browser. Alt dividends only fill years missing from B3; HG Brasil is the Selic-meta fallback inside refreshAllMacro.

- Automatic quote polling is tiered via pure quoteTiers/isMarketOpen in src/lib/quote-refresh.ts: held + group tickers poll every minute in a shared query, sold and other displayed tickers poll in background (immediately when the list is a small search result), and polling stops outside B3 hours after capturing the close, to save free API quotas.
- Portfolios link to user-owned brokers through a composite (broker_id, user_id) foreign key with ON DELETE SET NULL (broker_id), so a portfolio can never point at another user's broker and deleting a broker only unlinks; the per-portfolio sales bar sums the scope from pure salesScopePortfolioIds. Broker registration lives only in the Ajustes page (BrokersPanel) to keep the portfolio sidebar compact, while the per-portfolio broker selector stays in the portfolio list.
- Scrollbars are hidden app-wide in src/styles.css; the root-mounted DragScroll (pure axis rules in src/lib/drag-scroll.ts) gives every inner scroller mouse drag-to-scroll, skipping form controls and the asset list that has its own synced drag, so content stays reachable without visible bars.
- Global Esc handling lives in EscapeToHome (pure rules in src/lib/escape-nav.ts) mounted in the authenticated layout, listening in bubble phase so dialogs/menus close first and only an unhandled Esc blurs a field or navigates home.
- Compute monthly contributions with pure monthlyContributions from the selected portfolio's original purchase lots and shared timeline year; gross quantity × purchase price retains closed-position contributions without subtracting sales or counting payouts.
- Group movement totals with monthlyPortfolioMovements and popup reports with portfolioMovementReport; use complete ledger payouts dated through today and distinguish cash-flow results from trading performance, so closed positions and unpaid distributions cannot distort the report.
- Keep movement-dialog text sizing in useMovementFont with account-scoped browser storage loaded after mount; size only the report body so fixed header controls remain accessible at every level.
- Attribute paid holding-period distributions proportionally to FIFO-depleted shares in the shared ledger without changing moving-average sale cost; evolution charts use realized price gains plus payment-month cash distributions once, never gross sale proceeds as profit.
- Advanced search evaluates and ranks in pure `src/lib/advanced-search.ts`; historical screens use authenticated bounded daily-close batches, cancel obsolete scans, and never use generated price variations or estimated free float as observations, so screening remains reproducible.
- Market analysis assisted reading uses browser speech synthesis with short text chunks and lifecycle cancellation; read rendered text and keep controls in the fixed dialog header so long analyses remain accessible without changing server content.
- International sentiment uses pure dated price-movement blocks in `src/lib/international-sentiment.ts`, excludes leveraged ETFs, consolidates ADR share classes and separates stale sovereign risk from the score; it is a heuristic, not foreign capital flow or an official index.
- PortfolioChartsGrid staggers real-time iframe starts via chartLoadDelay and cancels pending timers on page/source changes or close, avoiding simultaneous provider requests without waiting for iframe load events.
- Chart headers share ChartHoldingSummary, usePortfolioHoldings and the per-ticker quote cache; reuse PortfolioRebalanceButton as a nested dialog so chart state and financial calculations remain unchanged. Highlight inherits ticker sizing and respects reduced motion.
- Keep mobile carousel gestures in the pure mobile-carousel helper; track drag movement across the full gesture and preserve vertical touch scrolling so swipes never trigger navigation.
- Chart dialogs use DialogContent fullscreen without centering/zoom animations, minmax tracks and dynamic safe-area sizing; useChartMobile retains one chart on rotated phones. Detail charts measure header space; shared chart-urls preserves view-specific controls and compacts mobile TradingView.
- Stream official ZIPs with byte limits; authenticate imports, confirm B3 instruments, retain CVM versions and use annual consolidated ratios. Check public preference before BRAPI; missing data never wakes it. Invalidate quote/history caches on switching; label B3 prices unadjusted and dated.
