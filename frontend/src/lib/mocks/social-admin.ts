/**
 * Flagged mock data for F5 preview screens (/messages, /map, /notifications, /profile/[id], /admin).
 * Per AGENTS.md Rule 6: mock data lives only in src/lib/mocks and is flagged.
 */
export const IS_MOCK_DATA = true;

export interface MockConversation {
  id: string;
  peerName: string;
  peerInitials: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  exchangeStatus: string;
  unread: number;
  messages: {
    id: string;
    sender: "me" | "them";
    text: string;
    timestamp: string;
  }[];
}

export interface MockNotification {
  id: string;
  title: string;
  body: string;
  category: "bid" | "swap" | "exchange" | "wallet";
  href: string;
  timestamp: string;
  unread: boolean;
}

export interface MockPublicProfile {
  id: string;
  displayName: string;
  initials: string;
  city: string;
  joined: string;
  bio: string;
  completedExchanges: number;
  ratingAvg: number;
  reviews: {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string;
    garmentTitle: string;
    date: string;
  }[];
}

export interface MockDispute {
  id: string;
  exchangeId: string;
  listingTitle: string;
  buyerName: string;
  sellerName: string;
  reason: string;
  amount: number;
  status: "open" | "resolved_refund" | "resolved_release";
  photos: string[];
  chatExcerpt: { sender: string; text: string; time: string }[];
  confirmations: { seller: string; buyer: string };
}

export const MOCK_CONVERSATIONS: MockConversation[] = [
  {
    id: "conv-1",
    peerName: "Zara Noor",
    peerInitials: "ZN",
    listingId: "oatmeal-cardigan",
    listingTitle: "Oatmeal Cable-Knit Merino Cardigan",
    listingImage: "/demo/oatmeal-cardigan.jpg",
    exchangeStatus: "One confirmed",
    unread: 1,
    messages: [
      {
        id: "m1",
        sender: "them",
        text: "Hi! Packed the cardigan in a breathable cotton dust bag and handed it to the courier this morning.",
        timestamp: "Yesterday, 10:15",
      },
      {
        id: "m2",
        sender: "me",
        text: "Thank you Zara — I'll confirm receipt as soon as it arrives tomorrow.",
        timestamp: "Yesterday, 11:02",
      },
      {
        id: "m3",
        sender: "them",
        text: "Tracking shows out for delivery in Gulberg before 4 PM.",
        timestamp: "Today, 09:30",
      },
    ],
  },
  {
    id: "conv-2",
    peerName: "Hamza Raza",
    peerInitials: "HR",
    listingId: "selvedge-denim",
    listingTitle: "Raw Indigo Straight-Leg Selvedge Denim",
    listingImage: "/demo/selvedge-denim.jpg",
    exchangeStatus: "Swap requested",
    unread: 0,
    messages: [
      {
        id: "m4",
        sender: "me",
        text: "Sent a swap offer with my striped poplin shirt — happy to meet at Liberty Market on Saturday if you like it.",
        timestamp: "6 hours ago",
      },
    ],
  },
];

export const MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: "n1",
    title: "Handover confirmed by Zara Noor",
    body: "Confirm receipt once your Oatmeal Cable-Knit Merino Cardigan arrives (auto-confirms in 52h).",
    category: "exchange",
    href: "/exchanges/ex-108",
    timestamp: "2 hours ago",
    unread: true,
  },
  {
    id: "n2",
    title: "Mutual match on Olive Washed Linen Overshirt",
    body: "Amara Khan wants a Medium top, and your wardrobe has a matching piece.",
    category: "swap",
    href: "/listing/linen-overshirt",
    timestamp: "5 hours ago",
    unread: true,
  },
  {
    id: "n3",
    title: "Your bid is leading on Camel Wool-Blend Trench",
    body: "64 tokens held in escrow. Bid window closes in 48 hours unless accepted early.",
    category: "bid",
    href: "/listing/wool-trench",
    timestamp: "1 day ago",
    unread: false,
  },
  {
    id: "n4",
    title: "Mall hand-in credited: 35 tokens",
    body: "Your first garment passed the listing integrity check and moved 50 tokens to Available.",
    category: "wallet",
    href: "/wallet",
    timestamp: "4 days ago",
    unread: false,
  },
];

export const MOCK_PUBLIC_PROFILES: Record<string, MockPublicProfile> = {
  "seller-amara": {
    id: "seller-amara",
    displayName: "Amara Khan",
    initials: "AK",
    city: "Lahore",
    joined: "September 2024",
    bio: "Curating natural fibres — washed linen, cotton poplin, and structured workwear.",
    completedExchanges: 6,
    ratingAvg: 4.9,
    reviews: [
      {
        id: "r1",
        reviewerName: "Sana Tariq",
        rating: 5,
        comment: "Accurate measurements and freshly pressed on arrival. Very smooth handover.",
        garmentTitle: "Olive Washed Linen Overshirt",
        date: "Mar 2025",
      },
      {
        id: "r2",
        reviewerName: "Nadia Malik",
        rating: 5,
        comment: "Prompt replies and clear photos of the cuff crease before bidding.",
        garmentTitle: "Terracotta 8-Wale Corduroy Chore Jacket",
        date: "Feb 2025",
      },
    ],
  },
  "seller-zara": {
    id: "seller-zara",
    displayName: "Zara Noor",
    initials: "ZN",
    city: "Islamabad",
    joined: "October 2024",
    bio: "Winter outerwear, merino knits, and classic silhouettes.",
    completedExchanges: 9,
    ratingAvg: 5.0,
    reviews: [
      {
        id: "r3",
        reviewerName: "Mehreen Siddiqui",
        rating: 5,
        comment: "Packed carefully in a cotton garment bag. Condition matched 'Like new' honestly.",
        garmentTitle: "Oatmeal Cable-Knit Merino Cardigan",
        date: "Jan 2025",
      },
    ],
  },
};

export const MOCK_DISPUTES: MockDispute[] = [
  {
    id: "disp-41",
    exchangeId: "ex-094",
    listingTitle: "Terracotta 8-Wale Corduroy Chore Jacket",
    buyerName: "Bilal Ahmed",
    sellerName: "Omar Farooq",
    reason: "Buyer reported an undisclosed cuff seam fray within the 48h return window.",
    amount: 24,
    status: "open",
    photos: ["/demo/corduroy-jacket.jpg", "/demo/selvedge-denim.jpg"],
    chatExcerpt: [
      {
        sender: "Bilal Ahmed",
        text: "Picked up the jacket — fabric colour is great, though the left inner cuff has a small open seam.",
        time: "12 Dec, 16:40",
      },
      {
        sender: "Omar Farooq",
        text: "I missed the inner cuff when photographing — happy to accept a return if you prefer.",
        time: "12 Dec, 17:12",
      },
    ],
    confirmations: {
      seller: "Handover confirmed 11 Dec, 11:00",
      buyer: "Receipt confirmed 12 Dec, 16:35 • Return requested 12 Dec, 16:45",
    },
  },
];

export const DEFAULT_ECONOMY_SETTINGS = {
  welcome_grant: 0,
  bid_window_hours: 72,
  return_window_hours: 48,
  auto_confirm_days: 3,
  max_starting_bid: 200,
};
