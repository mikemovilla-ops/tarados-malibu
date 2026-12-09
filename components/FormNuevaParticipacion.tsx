"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import { nombreMostrado } from "@/lib/jugadores";

type Candidato = { id: string; name: string | null; apodo: string | null };

// El vendedor normal se apunta a sí mismo sin elegir nada; solo el admin
// ve el selector, con todos los candidatos (él incluido, si es jugador o
// socio) — si se vende a sí mismo, elige su propio nombre como cualquier
// otro, sin ningún atajo "en blanco = yo".
export default function FormNuevaParticipacion({
  esAdmin,
  candidatosVendedor,
  precioActual,
}: {
  esAdmin: boolean;
  candidatosVendedor: Candidato[];
  precioActual: number;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [vendedorId, setVendedorId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  function crear(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/campana-loteria", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          cantidad: Number(cantidad),
          vendedorId: esAdmin ? vendedorId : undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "No se pudo guardar.");
        return;
      }
      setNombre("");
      setCantidad("1");
      setVendedorId("");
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
        + Vender participación
      </button>
      {abierto && (
        <Modal titulo="Nueva venta de participaciones" onClose={() => setAbierto(false)}>
          <form onSubmit={crear} className="space-y-3 text-sm">
            <label className="space-y-1 block">
              <span className="text-chalk/60 text-xs">Nombre del comprador</span>
              <input
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Nombre y apellido"
                className="w-full bg-pitchdark border border-chalk/20 rounded px-2 py-1.5 text-chalk"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-chalk/60 text-xs">Cuántas participaciones</span>
              <input
                type="number"
                min={1}
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                className="w-full bg-pitchdark border border-chalk/20 rounded px-2 py-1.5 text-chalk"
              />
            </label>
            {esAdmin && (
              <label className="space-y-1 block">
                <span className="text-chalk/60 text-xs">Vendedor</span>
                <select
                  required
                  value={vendedorId}
                  onChange={(e) => setVendedorId(e.target.value)}
                  className="w-full bg-pitchdark border border-chalk/20 rounded px-2 py-1.5 text-chalk"
                >
                  <option value="" disabled>
                    Elige quién vende
                  </option>
                  {candidatosVendedor.map((c) => (
                    <option key={c.id} value={c.id}>
                      {nombreMostrado(c)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <p className="text-chalk/40 text-xs">Precio por participación: {precioActual.toFixed(2)} €</p>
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
