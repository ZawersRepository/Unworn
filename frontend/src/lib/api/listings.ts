"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { parseApiError } from "@/lib/api/client";

export interface ListingPhoto {
  id: string;
  url: string;
  role: "front" | "back" | "extra";
  position: number;
}

export interface ListingSummary {
  id: string;
  title: string;
  category: "tops" | "bottoms" | "outerwear" | "dresses";
  size: string;
  condition: "New" | "Like New" | "Good" | "Fair";
  status: "draft" | "active" | "in_exchange" | "exchanged" | "removed";
  accepts_swaps: boolean;
  accepts_bids: boolean;
  starting_bid: number | null;
  approximate_area: string | null;
  main_photo_url: string | null;
  photos: ListingPhoto[];
  seller_id: string;
  seller_display_name: string;
  published_at: string | null;
  created_at: string;
}

export interface ListingDetail extends ListingSummary {
  description: string;
  colour: string | null;
  genuine_confirmed: boolean;
  photos: ListingPhoto[];
  condition_disclaimer: string;
}

export interface ListingListResponse {
  items: ListingSummary[];
  total: number;
  page: number;
  page_size: number;
}

export interface ListingBrowseParams {
  q?: string;
  category?: string;
  size?: string;
  condition?: string;
  offer_type?: "swap" | "bid";
  page?: number;
  page_size?: number;
}

export interface ListingCreatePayload {
  title: string;
  description?: string;
  category: "tops" | "bottoms" | "outerwear" | "dresses";
  size: string;
  condition: "New" | "Like New" | "Good" | "Fair";
  colour?: string | null;
  accepts_swaps: boolean;
  accepts_bids: boolean;
  starting_bid?: number | null;
  genuine_confirmed: boolean;
  approximate_area?: string | null;
  status: "draft" | "active";
  photos: Array<{ url: string; role: "front" | "back" | "extra" }>;
}

export function useListings(params: ListingBrowseParams) {
  return useQuery<ListingListResponse>({
    queryKey: ["listings", params],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (params.q) qs.set("q", params.q);
      if (params.category && params.category !== "all") qs.set("category", params.category);
      if (params.size && params.size !== "all") qs.set("size", params.size);
      if (params.condition && params.condition !== "all") qs.set("condition", params.condition);
      if (params.offer_type) qs.set("offer_type", params.offer_type);
      if (params.page) qs.set("page", String(params.page));
      if (params.page_size) qs.set("page_size", String(params.page_size));

      const res = await fetch(`/api/listings?${qs.toString()}`, {
        credentials: "include",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw parseApiError(res.status, body);
      }
      return body as ListingListResponse;
    },
  });
}

export function useListing(listingId: string | null) {
  return useQuery<ListingDetail>({
    queryKey: ["listing", listingId],
    enabled: Boolean(listingId),
    queryFn: async () => {
      const res = await fetch(`/api/listings/${listingId}`, {
        credentials: "include",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw parseApiError(res.status, body);
      }
      return body as ListingDetail;
    },
  });
}

export function useCreateListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ListingCreatePayload) => {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw parseApiError(res.status, body);
      }
      return body as ListingDetail;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["my-listings"] });
    },
  });
}

export async function uploadListingPhoto(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/listings/upload-photo", {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw parseApiError(res.status, body);
  }
  return (body as { url: string }).url;
}

export function useMyListings() {
  return useQuery<ListingSummary[]>({
    queryKey: ["my-listings"],
    queryFn: async () => {
      const res = await fetch("/api/listings/mine", {
        credentials: "include",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw parseApiError(res.status, body);
      }
      return body as ListingSummary[];
    },
  });
}

export interface ListingUpdatePayload {
  title?: string;
  description?: string;
  category?: "tops" | "bottoms" | "outerwear" | "dresses";
  size?: string;
  condition?: "New" | "Like New" | "Good" | "Fair";
  colour?: string | null;
  accepts_swaps?: boolean;
  accepts_bids?: boolean;
  starting_bid?: number | null;
  approximate_area?: string | null;
  status?: "draft" | "active";
  photos?: Array<{ url: string; role: "front" | "back" | "extra" }>;
}

export function useUpdateListing(listingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ListingUpdatePayload) => {
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw parseApiError(res.status, body);
      }
      return body as ListingDetail;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
    },
  });
}

export function useDeleteListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (listingId: string) => {
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw parseApiError(res.status, body);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["my-listings"] });
    },
  });
}
