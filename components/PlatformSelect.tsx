"use client";

import { PLATFORMS, type Platform } from "@/lib/platforms";

export default function PlatformSelect({
  value,
  onChange,
}: {
  value: Platform;
  onChange: (platform: Platform) => void;
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold mb-1">Platform</p>
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map((platform) => (
          <button
            key={platform.value}
            type="button"
            onClick={() => onChange(platform.value)}
            className={`border-2 border-black px-2 py-1 text-[11px] font-bold shadow-[2px_2px_0_0_rgba(0,0,0,1)] ${
              value === platform.value ? "bg-black text-[#ffd84f]" : "bg-white"
            }`}
          >
            {platform.label}
          </button>
        ))}
      </div>
    </div>
  );
}
