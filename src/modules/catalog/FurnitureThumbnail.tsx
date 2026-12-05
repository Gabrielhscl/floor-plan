"use client";

import type { ModelSource } from "@/domain/types/planner";

interface FurnitureThumbnailProps {
  model: ModelSource;
  color: string;
}

export function FurnitureThumbnail({ model, color }: FurnitureThumbnailProps) {
  const modelId = model.type === "parametric" ? model.modelId : "box";

  return (
    <svg
      viewBox="0 0 64 48"
      className="h-11 w-14 shrink-0 rounded-md border border-border bg-muted/40 p-1"
      aria-hidden="true"
    >
      {modelId === "bed" && (
        <g>
          <rect x="10" y="6" width="44" height="36" rx="3" fill={color} />
          <rect x="13" y="10" width="38" height="29" rx="2" fill="#f8fafc" />
          <rect x="16" y="12" width="14" height="8" rx="2" fill="#e2e8f0" />
          <rect x="34" y="12" width="14" height="8" rx="2" fill="#e2e8f0" />
          <rect x="13" y="25" width="38" height="14" rx="1" fill="#cbd5e1" />
        </g>
      )}

      {modelId === "wardrobe" && (
        <g>
          <rect x="10" y="6" width="44" height="36" rx="2" fill={color} stroke="#52525b" strokeWidth="1.2" />
          <line x1="25" y1="6" x2="25" y2="42" stroke="#52525b" strokeWidth="1" />
          <line x1="39" y1="6" x2="39" y2="42" stroke="#52525b" strokeWidth="1" />
          <line x1="22" y1="20" x2="22" y2="28" stroke="#3f3f46" strokeWidth="1.5" />
          <line x1="28" y1="20" x2="28" y2="28" stroke="#3f3f46" strokeWidth="1.5" />
          <line x1="42" y1="20" x2="42" y2="28" stroke="#3f3f46" strokeWidth="1.5" />
        </g>
      )}

      {modelId === "desk" && (
        <g>
          <rect x="8" y="12" width="48" height="5" rx="1" fill={color} />
          <rect x="10" y="17" width="4" height="23" fill="#52525b" />
          <rect x="50" y="17" width="4" height="23" fill="#52525b" />
          <rect x="38" y="17" width="12" height="16" fill={color} stroke="#52525b" strokeWidth="0.8" />
        </g>
      )}

      {modelId === "chair" && (
        <g>
          <rect x="20" y="8" width="24" height="14" rx="2" fill={color} />
          <rect x="18" y="24" width="28" height="5" rx="1.5" fill={color} />
          <rect x="20" y="29" width="3" height="13" fill="#52525b" />
          <rect x="41" y="29" width="3" height="13" fill="#52525b" />
        </g>
      )}

      {modelId === "table" && (
        <g>
          <rect x="8" y="14" width="48" height="5" rx="1" fill={color} />
          <rect x="12" y="19" width="4" height="21" fill={color} />
          <rect x="48" y="19" width="4" height="21" fill={color} />
        </g>
      )}

      {modelId === "dresser" && (
        <g>
          <rect x="14" y="8" width="36" height="32" rx="2" fill={color} stroke="#52525b" strokeWidth="1" />
          <line x1="16" y1="16" x2="48" y2="16" stroke="#52525b" strokeWidth="0.8" />
          <line x1="16" y1="24" x2="48" y2="24" stroke="#52525b" strokeWidth="0.8" />
          <line x1="16" y1="32" x2="48" y2="32" stroke="#52525b" strokeWidth="0.8" />
        </g>
      )}

      {modelId === "nightstand" && (
        <g>
          <rect x="18" y="12" width="28" height="24" rx="2" fill={color} stroke="#52525b" strokeWidth="1" />
          <line x1="20" y1="24" x2="44" y2="24" stroke="#52525b" strokeWidth="0.8" />
          <rect x="20" y="36" width="3" height="5" fill="#52525b" />
          <rect x="41" y="36" width="3" height="5" fill="#52525b" />
        </g>
      )}

      {modelId === "sofa" && (
        <g>
          <rect x="8" y="14" width="48" height="22" rx="3" fill={color} />
          <rect x="8" y="20" width="7" height="16" rx="2" fill={color} stroke="#3f3f46" strokeWidth="0.8" />
          <rect x="49" y="20" width="7" height="16" rx="2" fill={color} stroke="#3f3f46" strokeWidth="0.8" />
          <line x1="24" y1="18" x2="24" y2="35" stroke="#3f3f46" strokeWidth="0.8" />
          <line x1="40" y1="18" x2="40" y2="35" stroke="#3f3f46" strokeWidth="0.8" />
          <rect x="11" y="36" width="3" height="5" fill="#3f3f46" />
          <rect x="50" y="36" width="3" height="5" fill="#3f3f46" />
        </g>
      )}

      {modelId === "armchair" && (
        <g>
          <rect x="16" y="12" width="32" height="24" rx="3" fill={color} />
          <rect x="14" y="20" width="7" height="16" rx="2" fill={color} stroke="#3f3f46" strokeWidth="0.8" />
          <rect x="43" y="20" width="7" height="16" rx="2" fill={color} stroke="#3f3f46" strokeWidth="0.8" />
          <rect x="18" y="36" width="3" height="5" fill="#3f3f46" />
          <rect x="43" y="36" width="3" height="5" fill="#3f3f46" />
        </g>
      )}

      {modelId === "bookcase" && (
        <g>
          <rect x="14" y="6" width="36" height="36" rx="1.5" fill={color} stroke="#52525b" strokeWidth="1.2" />
          <line x1="16" y1="14" x2="48" y2="14" stroke="#52525b" strokeWidth="1" />
          <line x1="16" y1="22" x2="48" y2="22" stroke="#52525b" strokeWidth="1" />
          <line x1="16" y1="30" x2="48" y2="30" stroke="#52525b" strokeWidth="1" />
          <line x1="16" y1="38" x2="48" y2="38" stroke="#52525b" strokeWidth="1" />
        </g>
      )}

      {modelId === "shelf" && (
        <g>
          <rect x="14" y="8" width="2.5" height="34" fill="#27272a" />
          <rect x="47.5" y="8" width="2.5" height="34" fill="#27272a" />
          <rect x="13" y="11" width="38" height="3" fill={color} />
          <rect x="13" y="20" width="38" height="3" fill={color} />
          <rect x="13" y="29" width="38" height="3" fill={color} />
          <rect x="13" y="38" width="38" height="3" fill={color} />
        </g>
      )}

      {modelId === "tv" && (
        <g>
          <rect x="12" y="8" width="40" height="20" rx="1.5" fill="#18181b" />
          <rect x="14" y="10" width="36" height="16" fill="#09090b" />
          <rect x="29" y="28" width="6" height="4" fill="#3f3f46" />
          <rect x="10" y="32" width="44" height="9" rx="1" fill={color} stroke="#52525b" strokeWidth="0.8" />
          <rect x="13" y="41" width="3" height="3" fill="#27272a" />
          <rect x="48" y="41" width="3" height="3" fill="#27272a" />
        </g>
      )}

      {modelId === "box" && (
        <rect x="14" y="10" width="36" height="28" rx="3" fill={color} />
      )}
    </svg>
  );
}
