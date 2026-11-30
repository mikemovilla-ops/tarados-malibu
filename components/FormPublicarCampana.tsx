"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// Solo el admin la ve (ver app/campana-socios/page.tsx) — publica o vuelve
// a ocultar las campañas para todo el equipo, sin que haga falta
// desplegar nada: es solo un valor en la base de datos.
export default function FormPublicarCampana({ publicadaInicial }: { publicadaInicial: boolean }) {
  const router = useRouter();
  const [publicada, setPublicada] = useState(publicadaInicial);
  const [guardando, startTransition] = useTransition();

  function alternar() {
    const nuevo = !publicada;
    setPublicada(nuevo);
    startTransition(async () => {
      const res = await fetch("/api/campana-socios/publicar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicada: nuevo }),
      });
      if (!res.ok) {
        setPublicada(!nuevo);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className={`card p-3 flex items-center justify-between gap-3 ${publicada ? "border-amarillo/40" : "border-coral/40"}`}>
      <p className="text-sm text-chalk/70">
        {publicada ? "Visible para todo el equipo" : "Solo visible para ti (admin)"}
      </p>
      <button
        onClick={alternar}
        disabled={guardando}
        className={`text-xs px-3 py-1.5 rounded-md font-medium transition disabled:opacity-50 ${
          publicada ? "bg-coral/20 text-coral hover:bg-coral/30" : "bg-amarillo text-pitchdark hover:bg-amarillobrillante"
        }`}
      >
        {publicada ? "Ocultar de nuevo" : "Publicar a todo el equipo"}
      </button>
    </div>
  );
}
