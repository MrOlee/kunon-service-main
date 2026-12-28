export type Platform = "youtube" | "facebook" | "tiktok";

export const PLATFORMS: { value: Platform; label: string; format: string }[] = [
  { value: "youtube", label: "YouTube", format: "YouTube Shorts" },
  { value: "facebook", label: "Facebook", format: "Facebook Reels" },
  { value: "tiktok", label: "TikTok", format: "TikTok" },
];

export function isPlatform(value: unknown): value is Platform {
  return value === "youtube" || value === "facebook" || value === "tiktok";
}

export function platformLabel(platform: Platform): string {
  return PLATFORMS.find((p) => p.value === platform)?.label ?? "YouTube";
}

export function platformFormat(platform: Platform): string {
  return PLATFORMS.find((p) => p.value === platform)?.format ?? "YouTube Shorts";
}

export function platformSearchUrl(platform: Platform, query: string): string {
  const q = encodeURIComponent(query);
  if (platform === "facebook") return `https://www.facebook.com/search/videos?q=${q}`;
  if (platform === "tiktok") return `https://www.tiktok.com/search?q=${q}`;
  return `https://www.youtube.com/results?search_query=${q}`;
}
