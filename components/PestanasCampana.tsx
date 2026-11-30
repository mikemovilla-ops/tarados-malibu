"use client";

import { useState, type ReactNode } from "react";

// Dos campañas a la vez en la misma página (captación de socios y
// lotería de Navidad) — una pestaña para cada una, mismo patrón visual
// que PestanasPartido (General/Zona admin).
export default function PestanasCampana({ socios, loteria }: { socios: ReactNode; loteria: ReactNode }) {
  const [tab, setTab] = useState<"socios" | "loteria">("socios");

  return (
    <div className="space-y-4">
      <div className="flex gap-2 text-sm">
        <button
          onClick={() => setTab("socios")}
          className={`px-3 py-1.5 rounded-md transition ${
            tab === "socios" ? "bg-amarillo text-pitchdark" : "bg-pitchdark border border-chalk/20 text-chalk/60"
          }`}
        >
          Socios
        </button>
        <button
          onClick={() => setTab("loteria")}
          className={`px-3 py-1.5 rounded-md transition ${
            tab === "loteria" ? "bg-amarillo text-pitchdark" : "bg-pitchdark border border-chalk/20 text-chalk/60"
          }`}
        >
          Lotería
        </button>
      </div>
      <div className="space-y-6">{tab === "socios" ? socios : loteria}</div>
    </div>
  );
}
