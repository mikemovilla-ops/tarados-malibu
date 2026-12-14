"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// Solo el admin la ve (ver app/campana-socios/page.tsx) — cambia cuántos
// neceseres o participaciones tenemos en total, para saber cuántos
// quedan sin repartir/vender.
export default function FormCantidadCampana({
  cantidadInicial,
  endpoint,
  etiqueta,
}: {
  cantidadInicial: number;
  endpoint: string;
  etiqueta: string;
}) {
  const router = useRouter();
  const [cantidad, setCantidad] = useState(cantidadInicial.toString());
  const [guardando, startTransition] = useTransition();
  const [guardado, setGuardado] = useState(false);

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardado(false);
    startTransition(async () => {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: Number(cantidad) }),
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
        step={1}
        value={cantidad}
        onChange={(e) => setCantidad(e.target.value)}
        className="w-20 bg-pitchdark border border-chalk/20 rounded px-2 py-1 text-chalk"
      />
      <button type="submit" disabled={guardando} className="bg-amarillo text-pitchdark px-3 py-1 rounded disabled:opacity-50">
        Guardar
      </button>
      {guardado && <span className="text-amarillobrillante text-xs">Guardado ✓</span>}
    </form>
  );
}
