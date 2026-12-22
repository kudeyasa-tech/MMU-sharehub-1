/**
 * Community shelf items (clothing / stationery / electronic-accessories / other).
 * Rows come only from the real `items` table (supabase/migrations/0003_community_items.sql),
 * which signed-in students populate through upload.html. No fallback data is
 * ever substituted: callers handle empty results and fetch errors themselves.
 */

import { isSupabaseConfigured } from "./supabase-config.js";
import { getSupabase } from "./supabase.js";

const ITEM_COLUMNS =
  "id, shelf, category, title, description, details, condition, availability, size, campus, pickup, wanted, status, image_url, user_id, uploader_name, created_at";

/** Fetch all real student-posted items for one shelf, newest first. Throws on failure. */
export async function fetchShelfItems(shelf) {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured yet. Paste your project URL and anon key into js/supabase-config.js.");
  }
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from("items")
    .select(ITEM_COLUMNS)
    .eq("shelf", shelf)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

/** "Today" / "Yesterday" / "3 days ago" / a short date for older posts. */
export function postedLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
}

/** Whole days since posting, for newest-first sorting. */
export function postedDaysAgo(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 9999;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
}

/** Normalise availability values stored by older/other clients. */
export function availabilityKey(value) {
  const v = String(value || "free").toLowerCase();
  if (v === "swap" || v === "exchange") return "exchange";
  if (v === "both") return "both";
  return "free";
}
