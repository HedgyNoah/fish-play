import type { BrandKey, QrGuestContext } from "../types/play.ts";

export const KNOWN_BRANCHES: Record<string, string> = {
  "189-nguyen-ngoc-vu": "189 Nguyễn Ngọc Vũ",
  "14-ngo-67-thai-thinh": "14 Ngõ 67 Thái Thịnh",
  "duong-quang-ham": "Dương Quảng Hàm",
  "219-nguyen-ngoc-vu": "219 Nguyễn Ngọc Vũ",
  "trung-kinh": "Trung Kính",
};

const BRAND_NAMES: Record<BrandKey, string> = {
  fish: "Fish Homestay",
  nymstay: "Nymstay",
};

/**
 * Sanitizes QR query parameters for display-only welcome context.
 * QR links are NEVER authentication and must never unlock private data.
 */
export function parseQrGuestContext(search: string): QrGuestContext {
  const params = new URLSearchParams(search);

  const rawBrand = (params.get("brand") || "").trim().toLowerCase();
  const brandKey: BrandKey = rawBrand === "nymstay" ? "nymstay" : "fish";

  const rawBranch = (params.get("branch") || "").trim().toLowerCase();
  const branchSlug = rawBranch in KNOWN_BRANCHES ? rawBranch : null;
  const branchLabel = branchSlug ? KNOWN_BRANCHES[branchSlug] : null;

  const rawRoom = (params.get("room") || "").trim();
  const sanitizedRoom = rawRoom
    .replace(/[^a-zA-Z0-9\s\-._]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 20)
    .trim();

  const roomLabel = sanitizedRoom.length > 0 ? sanitizedRoom : null;

  return {
    brandKey,
    brandName: BRAND_NAMES[brandKey],
    branchSlug,
    branchLabel,
    roomLabel,
    hasQrContext: Boolean(branchLabel || roomLabel || rawBrand === "nymstay"),
  };
}
