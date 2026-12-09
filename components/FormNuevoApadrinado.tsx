"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import { nombreMostrado } from "@/lib/jugadores";

type Candidato = { id: string; name: string | null; apodo: string | null };

// El padrino normal se apunta a sí mismo sin elegir nada; solo el admin ve
// el selector, con todos los candidatos (él incluido, si es jugador o
// socio) — si se apadrina a sí mismo, elige su propio nombre como
// cualquier otro, sin ningún atajo "en blanco = yo".
export default function FormNuevoApadrinado({
  esAdmin,
  candidatosPadrino,
  precioActual,
}: {
  esAdmin: boolean;
  candidatosPadrino: Candidato[];
  precioActual: number;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [padrinoId, setPadrinoId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  function crear(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/campana-socios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, padrinoId: esAdmin ? padrinoId : undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "No se pudo guardar.");
        return;
      }
      setNombre("");
      setPadrinoId("");
      setAbierto(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        onClick={() => setAbierto(true)}
        className="bg-amarillo text-pitchdark font-medium px-3 py-1.5 rounded-md hover:bg-amarillobrillante transition text-sm"
      >
        + Apadrinar nuevo socio
      </button>
      {abierto && (
        <Modal titulo="Nuevo socio apadrinado" onClose={() => setAbierto(false)}>
          <form onSubmit={crear} className="space-y-3 text-sm">
            <label className="space-y-1 block">
              <span className="text-chalk/60 text-xs">Nombre del nuevo socio</span>
              <input
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Nombre y apellido"
                className="w-full bg-pitchdark border border-chalk/20 rounded px-2 py-1.5 text-chalk"
              />
            </label>
            {esAdmin && (
              <label className="space-y-1 block">
                <span className="text-chalk/60 text-xs">Padrino</span>
                <select
                  required
                  value={padrinoId}
                  onChange={(e) => setPadrinoId(e.target.value)}
                  className="w-full bg-pitchdark border border-chalk/20 rounded px-2 py-1.5 text-chalk"
                >
                  <option value="" disabled>
                    Elige quién apadrina
                  </option>
                  {candidatosPadrino.map((c) => (
                    <option key={c.id} value={c.id}>
                      {nombreMostrado(c)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <p className="text-chalk/40 text-xs">Cuota de la campaña: {precioActual.toFixed(2)} €</p>
            {error && <p className="text-coral">{error}</p>}
            <div className="flex gap-2">
              <button type="submit" disabled={guardando} className="bg-amarillo text-pitchdark px-3 py-1.5 rounded disabled:opacity-50">
                Guardar
              </button>
              <button type="button" onClick={() => setAbierto(false)} className="text-chalk/60 px-3 py-1.5">
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
