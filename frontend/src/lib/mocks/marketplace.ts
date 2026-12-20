import type { GarmentCondition, ListingCardItem } from "@/components/ListingCard";
import type { PassportOwner } from "@/components/GarmentPassport";

/**
 * Flagged mock data for Modules 2–5 and F5 preview screens.
 * Per AGENTS.md Rule 6: mock data lives only in src/lib/mocks and is flagged.
 */
export const IS_MOCK_DATA = true;

export type CategorySlug = "tops" | "bottoms" | "outerwear" | "dresses_traditional";

export interface FullListing extends ListingCardItem {
  description: string;
  images: string[];
  startingBid: number | null;
  minBid: number | null;
  city: string;
  latApprox: number;
  lngApprox: number;
  sellerId: string;
  sellerAvatarInitials: string;
  sellerJoined: string;
  sellerExchanges: number;
  sellerRating: number;
  status: "published" | "draft" | "reserved" | "exchanged";
  createdAt: string;
  defectStubResult: {
    label: "no_defect" | "defect";
    defectClass: "clean" | "stain" | "tear" | "crease";
    confidence: number;
    stub: true;
  };
  passport: PassportOwner[];
  impact: {
    co2KgLow: number;
    co2KgHigh: number;
    waterLitersLow: number;
    waterLitersHigh: number;
    source: string;
  };
}

export interface PublicBid {
  id: string;
  listingId: string;
  bidderId: string;
  bidderName: string;
  amount: number;
  status: "active" | "withdrawn" | "expired" | "lost" | "won";
  expiresAtHours: number;
  createdAt: string;
}

export interface SwapOffer {
  id: string;
  listingId: string;
  offererId: string;
  offererName: string;
  offeredListingId: string;
  offeredListingTitle: string;
  offeredListingImage: string;
  status: "requested" | "item_selected" | "confirmed" | "declined" | "cancelled";
  createdAt: string;
}

export interface ExchangeItem {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  kind: "bid" | "swap";
  amount: number;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  buyerName: string;
  status:
    | "awaiting_handover"
    | "one_confirmed"
    | "completed"
    | "return_requested"
    | "disputed"
    | "cancelled";
  sellerConfirmed: boolean;
  buyerConfirmed: boolean;
  autoConfirmHoursLeft: number | null;
  returnWindowHoursLeft: number | null;
  escrowReleased: boolean;
  updatedAt: string;
}

export interface WalletLedgerEntry {
  id: string;
  type:
    | "grant"
    | "unlock"
    | "hold"
    | "release"
    | "transfer_out"
    | "transfer_in"
    | "refund";
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export const STARTING_BID_TABLE: Record<
  CategorySlug,
  Record<GarmentCondition, { low: number; high: number }>
> = {
  tops: {
    new: { low: 22, high: 40 },
    like_new: { low: 16, high: 32 },
    good: { low: 10, high: 22 },
    fair: { low: 6, high: 14 },
  },
  bottoms: {
    new: { low: 28, high: 48 },
    like_new: { low: 20, high: 38 },
    good: { low: 14, high: 28 },
    fair: { low: 8, high: 18 },
  },
  outerwear: {
    new: { low: 45, high: 85 },
    like_new: { low: 35, high: 68 },
    good: { low: 24, high: 48 },
    fair: { low: 14, high: 30 },
  },
  dresses_traditional: {
    new: { low: 36, high: 70 },
    like_new: { low: 26, high: 52 },
    good: { low: 18, high: 38 },
    fair: { low: 10, high: 22 },
  },
};

export const INITIAL_LISTINGS: FullListing[] = [
  {
    id: "linen-overshirt",
    title: "Olive Washed Linen Overshirt",
    description:
      "Mid-weight stonewashed European linen overshirt with corozo nut buttons and twin patch pockets. Gently worn twice, freshly steamed, no pulled threads.",
    size: "M",
    condition: "like_new",
    category: "tops",
    imageUrl: "/demo/linen-overshirt.jpg",
    images: ["/demo/linen-overshirt.jpg", "/demo/oatmeal-cardigan.jpg"],
    imageAlt: "Olive-green washed linen overshirt laid flat on cream linen cloth",
    highestBidOrStart: 28,
    startingBid: 22,
    minBid: 22,
    acceptsBids: true,
    acceptsSwap: true,
    mutualMatch: true,
    aiChecked: true,
    likeCount: 14,
    liked: false,
    saved: true,
    sellerId: "seller-amara",
    sellerName: "Amara Khan",
    sellerAvatarInitials: "AK",
    sellerJoined: "Sep 2024",
    sellerExchanges: 6,
    sellerRating: 4.9,
    city: "Lahore",
    latApprox: 31.5204,
    lngApprox: 74.3587,
    status: "published",
    createdAt: "2 hours ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.94, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Sana Tariq",
        city: "Lahore",
        acquiredAt: "Sep 2024",
        note: "Original lister",
        isOriginal: true,
      },
      {
        position: 2,
        ownerName: "Amara Khan",
        city: "Lahore",
        acquiredAt: "Mar 2025",
        note: "Bid exchange #EX-104",
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 4.5,
      co2KgHigh: 9.2,
      waterLitersLow: 1800,
      waterLitersHigh: 3100,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "wool-trench",
    title: "Camel Wool-Blend Belted Trench",
    description:
      "Structured double-breasted wool-blend coat with storm flap, horn-look buttons, and full satin lining. Clean collar and cuffs.",
    size: "S",
    condition: "good",
    category: "outerwear",
    imageUrl: "/demo/wool-trench.jpg",
    images: ["/demo/wool-trench.jpg", "/demo/corduroy-jacket.jpg"],
    imageAlt: "Camel wool-blend belted trench coat hanging on a cedar wooden hanger",
    highestBidOrStart: 64,
    startingBid: 48,
    minBid: 48,
    acceptsBids: true,
    acceptsSwap: false,
    mutualMatch: false,
    aiChecked: true,
    likeCount: 31,
    liked: true,
    saved: false,
    sellerId: "seller-zara",
    sellerName: "Zara Noor",
    sellerAvatarInitials: "ZN",
    sellerJoined: "Oct 2024",
    sellerExchanges: 9,
    sellerRating: 5.0,
    city: "Islamabad",
    latApprox: 33.6844,
    lngApprox: 73.0479,
    status: "published",
    createdAt: "5 hours ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.91, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Zara Noor",
        city: "Islamabad",
        acquiredAt: "Oct 2024",
        note: "Original lister",
        isOriginal: true,
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 11.0,
      co2KgHigh: 21.5,
      waterLitersLow: 2900,
      waterLitersHigh: 5200,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "selvedge-denim",
    title: "Raw Indigo Straight-Leg Selvedge Denim",
    description:
      "13.5oz Japanese selvedge cotton denim with minimal fading and intact chain-stitch hem. Open to a straight swap for knitwear or outerwear.",
    size: "30",
    condition: "good",
    category: "bottoms",
    imageUrl: "/demo/selvedge-denim.jpg",
    images: ["/demo/selvedge-denim.jpg", "/demo/ivory-kurta.jpg"],
    imageAlt: "Neatly folded dark indigo selvedge denim trousers on limestone bench",
    highestBidOrStart: null,
    startingBid: null,
    minBid: null,
    acceptsBids: false,
    acceptsSwap: true,
    mutualMatch: true,
    aiChecked: true,
    likeCount: 19,
    liked: false,
    saved: true,
    sellerId: "seller-hamza",
    sellerName: "Hamza Raza",
    sellerAvatarInitials: "HR",
    sellerJoined: "Aug 2024",
    sellerExchanges: 4,
    sellerRating: 4.8,
    city: "Karachi",
    latApprox: 24.8607,
    lngApprox: 67.0011,
    status: "published",
    createdAt: "1 day ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.89, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Bilal Ahmed",
        city: "Karachi",
        acquiredAt: "Aug 2024",
        note: "Original lister",
        isOriginal: true,
      },
      {
        position: 2,
        ownerName: "Hamza Raza",
        city: "Karachi",
        acquiredAt: "Jan 2025",
        note: "Direct swap #SW-019",
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 8.2,
      co2KgHigh: 15.6,
      waterLitersLow: 3400,
      waterLitersHigh: 6800,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "ivory-kurta",
    title: "Hand-Embroidered Ivory Cotton Kurta",
    description:
      "Breathable handloom ivory cotton kurta with subtle tonal chikankari around the placket and cuffs. Worn once for an Eid brunch.",
    size: "M",
    condition: "like_new",
    category: "dresses_traditional",
    imageUrl: "/demo/ivory-kurta.jpg",
    images: ["/demo/ivory-kurta.jpg", "/demo/linen-overshirt.jpg"],
    imageAlt: "Embroidered ivory cotton kurta hanging against a warm plaster wall",
    highestBidOrStart: 38,
    startingBid: 30,
    minBid: 30,
    acceptsBids: true,
    acceptsSwap: true,
    mutualMatch: false,
    aiChecked: true,
    likeCount: 27,
    liked: false,
    saved: false,
    sellerId: "seller-mehreen",
    sellerName: "Mehreen Siddiqui",
    sellerAvatarInitials: "MS",
    sellerJoined: "Nov 2024",
    sellerExchanges: 7,
    sellerRating: 4.95,
    city: "Lahore",
    latApprox: 31.4902,
    lngApprox: 74.3219,
    status: "published",
    createdAt: "1 day ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.96, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Mehreen Siddiqui",
        city: "Lahore",
        acquiredAt: "Nov 2024",
        note: "Original lister",
        isOriginal: true,
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 5.1,
      co2KgHigh: 10.4,
      waterLitersLow: 2100,
      waterLitersHigh: 4100,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "oatmeal-cardigan",
    title: "Oatmeal Cable-Knit Merino Cardigan",
    description:
      "Heavyweight cable-knit merino cardigan in warm oatmeal with dark tortoiseshell buttons. Zero pilling under the arms.",
    size: "L",
    condition: "like_new",
    category: "tops",
    imageUrl: "/demo/oatmeal-cardigan.jpg",
    images: ["/demo/oatmeal-cardigan.jpg", "/demo/wool-trench.jpg"],
    imageAlt: "Oatmeal chunky cable-knit wool cardigan folded on warm linen",
    highestBidOrStart: 34,
    startingBid: 26,
    minBid: 26,
    acceptsBids: true,
    acceptsSwap: true,
    mutualMatch: true,
    aiChecked: true,
    likeCount: 22,
    liked: true,
    saved: true,
    sellerId: "seller-zara",
    sellerName: "Zara Noor",
    sellerAvatarInitials: "ZN",
    sellerJoined: "Oct 2024",
    sellerExchanges: 9,
    sellerRating: 5.0,
    city: "Islamabad",
    latApprox: 33.7115,
    lngApprox: 73.0651,
    status: "published",
    createdAt: "2 days ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.92, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Zara Noor",
        city: "Islamabad",
        acquiredAt: "Dec 2024",
        note: "Original lister",
        isOriginal: true,
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 6.4,
      co2KgHigh: 12.1,
      waterLitersLow: 1900,
      waterLitersHigh: 3500,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "corduroy-jacket",
    title: "Terracotta 8-Wale Corduroy Chore Jacket",
    description:
      "Boxy French-workwear chore coat in wide-wale cotton corduroy. Light crease near left cuff reflected in condition grade.",
    size: "M",
    condition: "fair",
    category: "outerwear",
    imageUrl: "/demo/corduroy-jacket.jpg",
    images: ["/demo/corduroy-jacket.jpg", "/demo/selvedge-denim.jpg"],
    imageAlt: "Rust-terracotta corduroy chore jacket laid flat on stone tiles",
    highestBidOrStart: 24,
    startingBid: 20,
    minBid: 20,
    acceptsBids: true,
    acceptsSwap: false,
    mutualMatch: false,
    aiChecked: false,
    likeCount: 16,
    liked: false,
    saved: false,
    sellerId: "seller-amara",
    sellerName: "Amara Khan",
    sellerAvatarInitials: "AK",
    sellerJoined: "Sep 2024",
    sellerExchanges: 6,
    sellerRating: 4.9,
    city: "Lahore",
    latApprox: 31.5497,
    lngApprox: 74.3436,
    status: "published",
    createdAt: "3 days ago",
    defectStubResult: { label: "defect", defectClass: "crease", confidence: 0.78, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Omar Farooq",
        city: "Lahore",
        acquiredAt: "Jul 2024",
        note: "Original lister",
        isOriginal: true,
      },
      {
        position: 2,
        ownerName: "Amara Khan",
        city: "Lahore",
        acquiredAt: "Feb 2025",
        note: "Bid exchange #EX-091",
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 9.0,
      co2KgHigh: 17.4,
      waterLitersLow: 2600,
      waterLitersHigh: 4600,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "pleated-skirt",
    title: "Forest Knife-Pleated Midi Skirt",
    description:
      "Crisp sunray knife-pleated midi skirt with concealed side zip and breathable cotton voile lining. New without paper swing tag.",
    size: "S",
    condition: "new",
    category: "bottoms",
    imageUrl: "/demo/ivory-kurta.jpg",
    images: ["/demo/ivory-kurta.jpg", "/demo/linen-overshirt.jpg"],
    imageAlt: "Forest-toned and ivory tailored midi piece hanging on a wooden hanger",
    highestBidOrStart: 32,
    startingBid: 28,
    minBid: 28,
    acceptsBids: true,
    acceptsSwap: true,
    mutualMatch: false,
    aiChecked: true,
    likeCount: 18,
    liked: false,
    saved: false,
    sellerId: "seller-mehreen",
    sellerName: "Mehreen Siddiqui",
    sellerAvatarInitials: "MS",
    sellerJoined: "Nov 2024",
    sellerExchanges: 7,
    sellerRating: 4.95,
    city: "Karachi",
    latApprox: 24.8138,
    lngApprox: 67.0299,
    status: "published",
    createdAt: "4 days ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.95, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "Mehreen Siddiqui",
        city: "Karachi",
        acquiredAt: "Feb 2025",
        note: "Original lister",
        isOriginal: true,
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 4.8,
      co2KgHigh: 9.0,
      waterLitersLow: 1600,
      waterLitersHigh: 2900,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
  {
    id: "striped-shirt",
    title: "Sky-Blue Striped Cotton Poplin Shirt",
    description:
      "Relaxed-fit Oxford-collar poplin shirt in crisp Bengal stripes. Clean cuffs and collar fold.",
    size: "M",
    condition: "good",
    category: "tops",
    imageUrl: "/demo/linen-overshirt.jpg",
    images: ["/demo/linen-overshirt.jpg", "/demo/oatmeal-cardigan.jpg"],
    imageAlt: "Washed cotton button-down shirt neatly folded on warm cream cloth",
    highestBidOrStart: 18,
    startingBid: 14,
    minBid: 14,
    acceptsBids: true,
    acceptsSwap: true,
    mutualMatch: false,
    aiChecked: true,
    likeCount: 11,
    liked: false,
    saved: false,
    sellerId: "current-user",
    sellerName: "You (Demo Wardrobe)",
    sellerAvatarInitials: "YW",
    sellerJoined: "Dec 2025",
    sellerExchanges: 1,
    sellerRating: 5.0,
    city: "Lahore",
    latApprox: 31.505,
    lngApprox: 74.342,
    status: "published",
    createdAt: "5 days ago",
    defectStubResult: { label: "no_defect", defectClass: "clean", confidence: 0.93, stub: true },
    passport: [
      {
        position: 1,
        ownerName: "You",
        city: "Lahore",
        acquiredAt: "Dec 2025",
        note: "Your active listing",
        isOriginal: true,
        isCurrent: true,
      },
    ],
    impact: {
      co2KgLow: 3.8,
      co2KgHigh: 7.4,
      waterLitersLow: 1400,
      waterLitersHigh: 2600,
      source: "Placeholder LCA range — verify against WRAP / Ellen MacArthur Foundation figures.",
    },
  },
];

export const INITIAL_BIDS: PublicBid[] = [
  {
    id: "bid-1",
    listingId: "linen-overshirt",
    bidderId: "user-nadia",
    bidderName: "Nadia Malik",
    amount: 28,
    status: "active",
    expiresAtHours: 61,
    createdAt: "3 hours ago",
  },
  {
    id: "bid-2",
    listingId: "linen-overshirt",
    bidderId: "user-bilal",
    bidderName: "Bilal Ahmed",
    amount: 24,
    status: "active",
    expiresAtHours: 54,
    createdAt: "10 hours ago",
  },
  {
    id: "bid-3",
    listingId: "wool-trench",
    bidderId: "current-user",
    bidderName: "You",
    amount: 64,
    status: "active",
    expiresAtHours: 48,
    createdAt: "1 day ago",
  },
];

export const INITIAL_SWAP_OFFERS: SwapOffer[] = [
  {
    id: "swap-1",
    listingId: "selvedge-denim",
    offererId: "current-user",
    offererName: "You",
    offeredListingId: "striped-shirt",
    offeredListingTitle: "Sky-Blue Striped Cotton Poplin Shirt",
    offeredListingImage: "/demo/linen-overshirt.jpg",
    status: "requested",
    createdAt: "6 hours ago",
  },
];

export const INITIAL_EXCHANGES: ExchangeItem[] = [
  {
    id: "ex-108",
    listingId: "oatmeal-cardigan",
    listingTitle: "Oatmeal Cable-Knit Merino Cardigan",
    listingImage: "/demo/oatmeal-cardigan.jpg",
    kind: "bid",
    amount: 34,
    sellerId: "seller-zara",
    sellerName: "Zara Noor",
    buyerId: "current-user",
    buyerName: "You",
    status: "one_confirmed",
    sellerConfirmed: true,
    buyerConfirmed: false,
    autoConfirmHoursLeft: 52,
    returnWindowHoursLeft: null,
    escrowReleased: false,
    updatedAt: "Yesterday",
  },
  {
    id: "ex-104",
    listingId: "linen-overshirt",
    listingTitle: "Olive Washed Linen Overshirt",
    listingImage: "/demo/linen-overshirt.jpg",
    kind: "bid",
    amount: 26,
    sellerId: "seller-sana",
    sellerName: "Sana Tariq",
    buyerId: "seller-amara",
    buyerName: "Amara Khan",
    status: "completed",
    sellerConfirmed: true,
    buyerConfirmed: true,
    autoConfirmHoursLeft: 0,
    returnWindowHoursLeft: 0,
    escrowReleased: true,
    updatedAt: "Mar 2025",
  },
];

export const INITIAL_LEDGER: WalletLedgerEntry[] = [];
  {
    id: "led-4",
    type: "hold",
    amount: 0,
    balanceAfter: 110,
    description: "Held 34 tok for Oatmeal Cable-Knit Merino Cardigan (#EX-108)",
    createdAt: "Yesterday",
  },
  {
    id: "led-5",
    type: "hold",
    amount: 0,
    balanceAfter: 110,
    description: "Held 64 tok for active bid on Camel Wool-Blend Belted Trench",
    createdAt: "1 day ago",
  },
];
