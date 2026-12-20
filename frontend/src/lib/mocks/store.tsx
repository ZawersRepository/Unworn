"use client";

import * as React from "react";

import {
  INITIAL_BIDS,
  INITIAL_EXCHANGES,
  INITIAL_LEDGER,
  INITIAL_LISTINGS,
  INITIAL_SWAP_OFFERS,
  type ExchangeItem,
  type FullListing,
  type PublicBid,
  type SwapOffer,
  type WalletLedgerEntry,
} from "@/lib/mocks/marketplace";
import {
  DEFAULT_ECONOMY_SETTINGS,
  MOCK_CONVERSATIONS,
  MOCK_DISPUTES,
  MOCK_NOTIFICATIONS,
  type MockConversation,
  type MockDispute,
  type MockNotification,
} from "@/lib/mocks/social-admin";

interface PreviewWallet {
  available: number;
  held: number;
  locked: number;
}

interface PreviewStoreValue {
  listings: FullListing[];
  bids: PublicBid[];
  swapOffers: SwapOffer[];
  exchanges: ExchangeItem[];
  ledger: WalletLedgerEntry[];
  wallet: PreviewWallet;
  conversations: MockConversation[];
  notifications: MockNotification[];
  disputes: MockDispute[];
  economySettings: typeof DEFAULT_ECONOMY_SETTINGS;
  simulatedOffsetHours: number;
  toggleLike: (listingId: string) => void;
  toggleSave: (listingId: string) => void;
  addListing: (listing: FullListing) => void;
  placeOrRaiseBid: (listingId: string, amount: number) => { ok: boolean; message: string };
  withdrawBid: (bidId: string) => void;
  createSwapOffer: (listingId: string, offeredListingId: string) => { ok: boolean; message: string };
  acceptBid: (bidId: string) => { exchangeId: string | null; message: string };
  acceptSwapOffer: (swapOfferId: string) => { exchangeId: string | null; message: string };
  confirmExchangeHandover: (exchangeId: string) => void;
  requestExchangeReturn: (exchangeId: string, reason: string) => void;
  openExchangeDispute: (exchangeId: string, reason: string) => void;
  advanceTime: (hours: number) => string;
  sendMessage: (convId: string, text: string) => void;
  markNotificationsRead: () => void;
  resolveDispute: (disputeId: string, outcome: "resolved_refund" | "resolved_release") => void;
  updateEconomySettings: (next: typeof DEFAULT_ECONOMY_SETTINGS) => void;
  spendTokens: (amount: number, description: string) => { ok: boolean; message: string };
}

const PreviewStoreContext = React.createContext<PreviewStoreValue | null>(null);

export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const [listings, setListings] = React.useState<FullListing[]>(INITIAL_LISTINGS);
  const [bids, setBids] = React.useState<PublicBid[]>(INITIAL_BIDS);
  const [swapOffers, setSwapOffers] = React.useState<SwapOffer[]>(INITIAL_SWAP_OFFERS);
  const [exchanges, setExchanges] = React.useState<ExchangeItem[]>(INITIAL_EXCHANGES);
  const [ledger, setLedger] = React.useState<WalletLedgerEntry[]>(INITIAL_LEDGER);
  const [wallet, setWallet] = React.useState<PreviewWallet>({
    available: 12,
    held: 98,
    locked: 0,
  });
  const [conversations, setConversations] = React.useState<MockConversation[]>(MOCK_CONVERSATIONS);
  const [notifications, setNotifications] = React.useState<MockNotification[]>(MOCK_NOTIFICATIONS);
  const [disputes, setDisputes] = React.useState<MockDispute[]>(MOCK_DISPUTES);
  const [economySettings, setEconomySettings] = React.useState(DEFAULT_ECONOMY_SETTINGS);
  const [simulatedOffsetHours, setSimulatedOffsetHours] = React.useState(0);

  const toggleLike = React.useCallback((listingId: string) => {
    setListings((prev) =>
      prev.map((item) =>
        item.id === listingId
          ? {
              ...item,
              liked: !item.liked,
              likeCount: item.liked ? item.likeCount - 1 : item.likeCount + 1,
            }
          : item
      )
    );
  }, []);

  const toggleSave = React.useCallback((listingId: string) => {
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, saved: !item.saved } : item))
    );
  }, []);

  const addListing = React.useCallback((listing: FullListing) => {
    setListings((prev) => [listing, ...prev]);
  }, []);

  const placeOrRaiseBid = React.useCallback(
    (listingId: string, amount: number): { ok: boolean; message: string } => {
      const target = listings.find((l) => l.id === listingId);
      if (!target) return { ok: false, message: "Listing not found." };
      if (target.sellerId === "current-user") {
        return { ok: false, message: "You cannot bid on your own listing." };
      }
      const floor = target.minBid ?? target.startingBid ?? 1;
      if (amount < floor) {
        return { ok: false, message: `Bid must be at least ${floor} tokens.` };
      }

      const existing = bids.find(
        (b) => b.listingId === listingId && b.bidderId === "current-user" && b.status === "active"
      );
      const delta = existing ? amount - existing.amount : amount;
      if (existing && delta <= 0) {
        return { ok: false, message: "New bid must exceed your current active bid." };
      }
      if (delta > wallet.available) {
        return {
          ok: false,
          message: `Insufficient available tokens (need ${delta} more, ${wallet.available} available).`,
        };
      }

      const nextAvailable = wallet.available - delta;
      const nextHeld = wallet.held + delta;
      setWallet((w) => ({ ...w, available: nextAvailable, held: nextHeld }));
      setLedger((prev) => [
        {
          id: `led-${Date.now()}`,
          type: "hold",
          amount: 0,
          balanceAfter: nextAvailable + nextHeld + wallet.locked,
          description: existing
            ? `Raised bid by +${delta} tok on ${target.title}`
            : `Held ${amount} tok for bid on ${target.title}`,
          createdAt: "Just now",
        },
        ...prev,
      ]);

      if (existing) {
        setBids((prev) =>
          prev.map((b) =>
            b.id === existing.id
              ? { ...b, amount, expiresAtHours: economySettings.bid_window_hours, createdAt: "Just now" }
              : b
          )
        );
      } else {
        setBids((prev) => [
          {
            id: `bid-${Date.now()}`,
            listingId,
            bidderId: "current-user",
            bidderName: "You",
            amount,
            status: "active",
            expiresAtHours: economySettings.bid_window_hours,
            createdAt: "Just now",
          },
          ...prev,
        ]);
      }

      setListings((prev) =>
        prev.map((l) =>
          l.id === listingId
            ? { ...l, highestBidOrStart: Math.max(l.highestBidOrStart ?? 0, amount) }
            : l
        )
      );
      return { ok: true, message: existing ? `Bid raised to ${amount} tokens.` : `Bid of ${amount} tokens placed.` };
    },
    [bids, economySettings.bid_window_hours, listings, wallet.available, wallet.held, wallet.locked]
  );

  const withdrawBid = React.useCallback(
    (bidId: string) => {
      const target = bids.find((b) => b.id === bidId && b.status === "active");
      if (!target) return;
      setBids((prev) => prev.map((b) => (b.id === bidId ? { ...b, status: "withdrawn" } : b)));
      if (target.bidderId === "current-user") {
        setWallet((w) => ({
          ...w,
          available: w.available + target.amount,
          held: Math.max(0, w.held - target.amount),
        }));
        setLedger((prev) => [
          {
            id: `led-${Date.now()}`,
            type: "release",
            amount: 0,
            balanceAfter: wallet.available + wallet.held + wallet.locked,
            description: `Released ${target.amount} tok from withdrawn bid`,
            createdAt: "Just now",
          },
          ...prev,
        ]);
      }
    },
    [bids, wallet.available, wallet.held, wallet.locked]
  );

  const createSwapOffer = React.useCallback(
    (listingId: string, offeredListingId: string): { ok: boolean; message: string } => {
      const offered = listings.find((l) => l.id === offeredListingId);
      if (!offered) return { ok: false, message: "Select one of your active listings." };
      setSwapOffers((prev) => [
        {
          id: `swap-${Date.now()}`,
          listingId,
          offererId: "current-user",
          offererName: "You",
          offeredListingId,
          offeredListingTitle: offered.title,
          offeredListingImage: offered.imageUrl,
          status: "requested",
          createdAt: "Just now",
        },
        ...prev,
      ]);
      return { ok: true, message: `Swap offer sent using "${offered.title}".` };
    },
    [listings]
  );

  const acceptBid = React.useCallback(
    (bidId: string): { exchangeId: string | null; message: string } => {
      const bid = bids.find((b) => b.id === bidId && b.status === "active");
      if (!bid) return { exchangeId: null, message: "Bid is no longer active." };
      const listing = listings.find((l) => l.id === bid.listingId);
      if (!listing) return { exchangeId: null, message: "Listing not found." };

      const exchangeId = `ex-${Math.floor(110 + Math.random() * 800)}`;
      setBids((prev) =>
        prev.map((b) => {
          if (b.listingId !== bid.listingId) return b;
          if (b.id === bid.id) return { ...b, status: "won" };
          return b.status === "active" ? { ...b, status: "lost" } : b;
        })
      );
      setSwapOffers((prev) =>
        prev.map((s) =>
          s.listingId === bid.listingId && (s.status === "requested" || s.status === "item_selected")
            ? { ...s, status: "cancelled" }
            : s
        )
      );
      setListings((prev) =>
        prev.map((l) => (l.id === bid.listingId ? { ...l, status: "reserved" } : l))
      );
      setExchanges((prev) => [
        {
          id: exchangeId,
          listingId: listing.id,
          listingTitle: listing.title,
          listingImage: listing.imageUrl,
          kind: "bid",
          amount: bid.amount,
          sellerId: listing.sellerId,
          sellerName: listing.sellerName ?? "Seller",
          buyerId: bid.bidderId,
          buyerName: bid.bidderName,
          status: "awaiting_handover",
          sellerConfirmed: false,
          buyerConfirmed: false,
          autoConfirmHoursLeft: null,
          returnWindowHoursLeft: null,
          escrowReleased: false,
          updatedAt: "Just now",
        },
        ...prev,
      ]);
      return { exchangeId, message: "Bid accepted. Other offers were cancelled and released." };
    },
    [bids, listings]
  );

  const acceptSwapOffer = React.useCallback(
    (swapOfferId: string): { exchangeId: string | null; message: string } => {
      const swap = swapOffers.find((s) => s.id === swapOfferId);
      if (!swap) return { exchangeId: null, message: "Swap offer not found." };
      const listing = listings.find((l) => l.id === swap.listingId);
      if (!listing) return { exchangeId: null, message: "Listing not found." };

      const exchangeId = `ex-${Math.floor(110 + Math.random() * 800)}`;
      setSwapOffers((prev) =>
        prev.map((s) =>
          s.listingId === swap.listingId
            ? s.id === swap.id
              ? { ...s, status: "confirmed" }
              : { ...s, status: "cancelled" }
            : s
        )
      );
      setBids((prev) =>
        prev.map((b) =>
          b.listingId === swap.listingId && b.status === "active" ? { ...b, status: "lost" } : b
        )
      );
      setListings((prev) =>
        prev.map((l) => (l.id === swap.listingId ? { ...l, status: "reserved" } : l))
      );
      setExchanges((prev) => [
        {
          id: exchangeId,
          listingId: listing.id,
          listingTitle: listing.title,
          listingImage: listing.imageUrl,
          kind: "swap",
          amount: 0,
          sellerId: listing.sellerId,
          sellerName: listing.sellerName ?? "Seller",
          buyerId: swap.offererId,
          buyerName: swap.offererName,
          status: "awaiting_handover",
          sellerConfirmed: false,
          buyerConfirmed: false,
          autoConfirmHoursLeft: null,
          returnWindowHoursLeft: null,
          escrowReleased: false,
          updatedAt: "Just now",
        },
        ...prev,
      ]);
      return { exchangeId, message: "Swap confirmed. Exchange created." };
    },
    [listings, swapOffers]
  );

  const confirmExchangeHandover = React.useCallback(
    (exchangeId: string) => {
      setExchanges((prev) =>
        prev.map((ex) => {
          if (ex.id !== exchangeId) return ex;
          const buyerConfirmed = ex.buyerId === "current-user" ? true : ex.buyerConfirmed;
          const sellerConfirmed = ex.sellerId === "current-user" ? true : ex.sellerConfirmed;
          const both = buyerConfirmed && sellerConfirmed;
          return {
            ...ex,
            buyerConfirmed,
            sellerConfirmed,
            status: both ? "completed" : "one_confirmed",
            autoConfirmHoursLeft: both ? 0 : economySettings.auto_confirm_days * 24,
            returnWindowHoursLeft: both ? economySettings.return_window_hours : null,
            updatedAt: "Just now",
          };
        })
      );
    },
    [economySettings.auto_confirm_days, economySettings.return_window_hours]
  );

  const requestExchangeReturn = React.useCallback((exchangeId: string, reason: string) => {
    void reason;
    setExchanges((prev) =>
      prev.map((ex) =>
        ex.id === exchangeId ? { ...ex, status: "return_requested", updatedAt: "Just now" } : ex
      )
    );
  }, []);

  const openExchangeDispute = React.useCallback((exchangeId: string, reason: string) => {
    void reason;
    setExchanges((prev) =>
      prev.map((ex) =>
        ex.id === exchangeId ? { ...ex, status: "disputed", updatedAt: "Just now" } : ex
      )
    );
  }, []);

  const advanceTime = React.useCallback(
    (hours: number): string => {
      setSimulatedOffsetHours((prev) => prev + hours);
      let releasedCount = 0;
      let autoConfirmedCount = 0;

      setExchanges((prev) =>
        prev.map((ex) => {
          if (ex.status === "one_confirmed" && ex.autoConfirmHoursLeft !== null) {
            const remaining = ex.autoConfirmHoursLeft - hours;
            if (remaining <= 0) {
              autoConfirmedCount += 1;
              const postReturnRemaining = economySettings.return_window_hours + remaining;
              const shouldRelease = postReturnRemaining <= 0;
              if (shouldRelease && ex.kind === "bid" && !ex.escrowReleased) {
                releasedCount += 1;
              }
              return {
                ...ex,
                sellerConfirmed: true,
                buyerConfirmed: true,
                status: "completed",
                autoConfirmHoursLeft: 0,
                returnWindowHoursLeft: Math.max(0, postReturnRemaining),
                escrowReleased: shouldRelease ? true : ex.escrowReleased,
                updatedAt: "Advanced by dev clock",
              };
            }
            return { ...ex, autoConfirmHoursLeft: remaining };
          }
          if (
            ex.status === "completed" &&
            !ex.escrowReleased &&
            ex.returnWindowHoursLeft !== null
          ) {
            const remaining = ex.returnWindowHoursLeft - hours;
            if (remaining <= 0) {
              releasedCount += 1;
              return {
                ...ex,
                returnWindowHoursLeft: 0,
                escrowReleased: true,
                updatedAt: "Escrow released by dev clock",
              };
            }
            return { ...ex, returnWindowHoursLeft: remaining };
          }
          return ex;
        })
      );

      setBids((prev) =>
        prev.map((b) =>
          b.status === "active"
            ? b.expiresAtHours - hours <= 0
              ? { ...b, status: "expired", expiresAtHours: 0 }
              : { ...b, expiresAtHours: b.expiresAtHours - hours }
            : b
        )
      );

      return `Advanced +${hours}h • auto-confirmed ${autoConfirmedCount}, released ${releasedCount} escrow(s).`;
    },
    [economySettings.return_window_hours]
  );

  const sendMessage = React.useCallback((convId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === convId
          ? {
              ...conv,
              unread: 0,
              messages: [
                ...conv.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: "me",
                  text: trimmed,
                  timestamp: "Just now",
                },
              ],
            }
          : conv
      )
    );
  }, []);

  const markNotificationsRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const resolveDispute = React.useCallback(
    (disputeId: string, outcome: "resolved_refund" | "resolved_release") => {
      setDisputes((prev) =>
        prev.map((d) => (d.id === disputeId ? { ...d, status: outcome } : d))
      );
    },
    []
  );

  const updateEconomySettings = React.useCallback((next: typeof DEFAULT_ECONOMY_SETTINGS) => {
    setEconomySettings(next);
  }, []);

  const spendTokens = React.useCallback(
    (amount: number, description: string): { ok: boolean; message: string } => {
      if (amount <= 0) {
        return { ok: false, message: "Amount must be greater than zero." };
      }
      if (wallet.available < amount) {
        return {
          ok: false,
          message: `You need ${amount} tokens, but your available balance is ${wallet.available}.`,
        };
      }
      const balanceAfter = wallet.available - amount;
      setWallet((prev) => ({
        ...prev,
        available: prev.available - amount,
      }));
      setLedger((prev) => [
        {
          id: `led-${Date.now()}`,
          type: "transfer_out",
          amount: -amount,
          balanceAfter,
          description,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      return { ok: true, message: "Tokens deducted." };
    },
    [wallet.available]
  );

  const value = React.useMemo<PreviewStoreValue>(
    () => ({
      listings,
      bids,
      swapOffers,
      exchanges,
      ledger,
      wallet,
      conversations,
      notifications,
      disputes,
      economySettings,
      simulatedOffsetHours,
      toggleLike,
      toggleSave,
      addListing,
      placeOrRaiseBid,
      withdrawBid,
      createSwapOffer,
      acceptBid,
      acceptSwapOffer,
      confirmExchangeHandover,
      requestExchangeReturn,
      openExchangeDispute,
      advanceTime,
      sendMessage,
      markNotificationsRead,
      resolveDispute,
      updateEconomySettings,
      spendTokens,
    }),
    [
      listings,
      bids,
      swapOffers,
      exchanges,
      ledger,
      wallet,
      conversations,
      notifications,
      disputes,
      economySettings,
      simulatedOffsetHours,
      toggleLike,
      toggleSave,
      addListing,
      placeOrRaiseBid,
      withdrawBid,
      createSwapOffer,
      acceptBid,
      acceptSwapOffer,
      confirmExchangeHandover,
      requestExchangeReturn,
      openExchangeDispute,
      advanceTime,
      sendMessage,
      markNotificationsRead,
      resolveDispute,
      updateEconomySettings,
      spendTokens,
    ]
  );

  return (
    <PreviewStoreContext.Provider value={value}>{children}</PreviewStoreContext.Provider>
  );
}

export function usePreviewStore(): PreviewStoreValue {
  const ctx = React.useContext(PreviewStoreContext);
  if (!ctx) {
    throw new Error("usePreviewStore must be used inside PreviewStoreProvider");
  }
  return ctx;
}
