"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// Solo el admin la ve (ver app/campana-socios/page.tsx) — cambia el precio
// de la campaña (socios o lotería) para las altas nuevas, sin tocar las
// que ya se registraron con el precio anterior.
export default function FormPrecioCampana({
  precioInicial,
  endpoint = "/api/campana-socios/precio",
  etiqueta = "Precio de la cuota (€)",
}: {
  precioInicial: number;
  endpoint?: string;
  etiqueta?: string;
}) {
  const router = useRouter();
  const [precio, setPrecio] = useState(precioInicial.toString());
  const [guardando, startTransition] = useTransition();
  const [guardado, setGuardado] = useState(false);

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardado(false);
    startTransition(async () => {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ precio: Number(precio) }),
      });
      if (res.ok) {
        setGuardado(true);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={guardar} className="flex items-center gap-2 text-sm">
      <label className="text-chalk/60">{etiqueta}</label>
      <input
        type="number"
        min={0}
        step={0.5}
        value={precio}
        onChange={(e) => setPrecio(e.target.value)}
        className="w-24 bg-pitchdark border border-chalk/20 rounded px-2 py-1 text-chalk"
      />
      <button type="submit" disabled={guardando} className="bg-amarillo text-pitchdark px-3 py-1 rounded disabled:opacity-50">
        Guardar
      </button>
      {guardado && <span className="text-amarillobrillante text-xs">Guardado ✓</span>}
    </form>
  );
}
