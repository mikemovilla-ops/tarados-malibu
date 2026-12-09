"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { nombreMostrado } from "@/lib/jugadores";
import LeyendaIconos from "@/components/LeyendaIconos";

type Candidato = { id: string; name: string | null; apodo: string | null };

export type Participacion = {
  id: string;
  nombre: string;
  fechaVenta: string; // YYYY-MM-DD en hora de Madrid, para el <input type="date">
  cantidad: number;
  precio: number;
  pagadoAlVendedor: boolean;
  vendedorHaPagado: boolean;
  entregada: boolean;
  vendedor: Candidato;
};

type Columna =
  | "nombre"
  | "vendedor"
  | "fechaVenta"
  | "cantidad"
  | "pagadoAlVendedor"
  | "vendedorHaPagado"
  | "entregada";

// Cabeceras cortas (iconos para las tres casillas, como en
// TablaEstadisticas/TablaApadrinados) para que quepan sin scroll
// horizontal en móvil.
const COLUMNAS: { clave: Columna; etiqueta: string; titulo?: string }[] = [
  { clave: "nombre", etiqueta: "Comprador" },
  { clave: "vendedor", etiqueta: "Vendedor" },
  { clave: "fechaVenta", etiqueta: "Venta" },
  { clave: "cantidad", etiqueta: "Ud./€" },
  { clave: "pagadoAlVendedor", etiqueta: "🤝", titulo: "Pagó al vendedor" },
  { clave: "vendedorHaPagado", etiqueta: "💶", titulo: "El vendedor le ha hecho llegar el dinero al admin" },
  { clave: "entregada", etiqueta: "🎟️", titulo: "Participación entregada" },
];

function fechaCorta(fechaISO: string): string {
  const [, mes, dia] = fechaISO.split("-");
  return `${dia}/${mes}`;
}

function valorOrden(f: Participacion, columna: Columna): string | number {
  switch (columna) {
    case "nombre":
      return f.nombre.toLowerCase();
    case "vendedor":
      return nombreMostrado(f.vendedor).toLowerCase();
    case "fechaVenta":
      return f.fechaVenta;
    case "cantidad":
      return f.cantidad * f.precio;
    case "pagadoAlVendedor":
      return f.pagadoAlVendedor ? 1 : 0;
    case "vendedorHaPagado":
      return f.vendedorHaPagado ? 1 : 0;
    case "entregada":
      return f.entregada ? 1 : 0;
  }
}

// Mismo patrón que TablaApadrinados: clic en una cabecera ordena por esa
// columna, un segundo clic invierte el sentido; desplegable para filtrar
// por vendedor cuando hay varios.
export default function TablaParticipaciones({
  filas,
  esAdmin,
  miId,
  candidatosVendedor,
}: {
  filas: Participacion[];
  esAdmin: boolean;
  miId: string | null;
  candidatosVendedor: Candidato[];
}) {
  const [orden, setOrden] = useState<{ columna: Columna; direccion: "asc" | "desc" }>({
    columna: "fechaVenta",
    direccion: "desc",
  });
  const [filtroVendedor, setFiltroVendedor] = useState("");

  function cambiarOrden(columna: Columna) {
    setOrden((prev) =>
      prev.columna === columna
        ? { columna, direccion: prev.direccion === "desc" ? "asc" : "desc" }
        : { columna, direccion: "asc" }
    );
  }

  const vendedoresConFilas = [...new Map(filas.map((f) => [f.vendedor.id, f.vendedor])).values()].sort((a, b) =>
    nombreMostrado(a).localeCompare(nombreMostrado(b))
  );
  const filasFiltradas = filtroVendedor ? filas.filter((f) => f.vendedor.id === filtroVendedor) : filas;

  const filasOrdenadas = [...filasFiltradas].sort((a, b) => {
    const factor = orden.direccion === "asc" ? 1 : -1;
    const va = valorOrden(a, orden.columna);
    const vb = valorOrden(b, orden.columna);
    if (typeof va === "string" && typeof vb === "string") return factor * va.localeCompare(vb);
    return factor * ((va as number) - (vb as number));
  });

  return (
    <div className="space-y-2">
      {vendedoresConFilas.length > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <label className="text-chalk/50 text-xs">Vendedor</label>
          <select
            value={filtroVendedor}
            onChange={(e) => setFiltroVendedor(e.target.value)}
            className="bg-pitchdark border border-chalk/20 rounded px-2 py-1 text-chalk text-sm"
          >
            <option value="">Todos ({filas.length})</option>
            {vendedoresConFilas.map((v) => (
              <option key={v.id} value={v.id}>
                {nombreMostrado(v)} ({filas.filter((f) => f.vendedor.id === v.id).length})
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="card overflow-hidden">
        {filasFiltradas.length === 0 ? (
          <p className="text-chalk/50 text-sm p-4">Este vendedor todavía no ha vendido ninguna participación.</p>
        ) : (
          <>
            <LeyendaIconos
              items={[
                { icono: "🤝", etiqueta: "Pagó al vendedor" },
                { icono: "💶", etiqueta: "Vendedor pagó al admin" },
                { icono: "🎟️", etiqueta: "Participación entregada" },
              ]}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-chalk/50 text-left border-b border-chalk/10">
                    {COLUMNAS.map((col, i) => (
                      <th
                        key={col.clave}
                        title={col.titulo}
                        onClick={() => cambiarOrden(col.clave)}
                        className={`py-2 font-normal select-none cursor-pointer hover:text-chalk transition whitespace-nowrap ${
                          i === 0 ? "pl-3" : "px-1 text-center"
                        } ${orden.columna === col.clave ? "text-amarillobrillante" : ""}`}
                      >
                        {col.etiqueta}
                        {orden.columna === col.clave && (orden.direccion === "asc" ? " ▲" : " ▼")}
                      </th>
                    ))}
                    <th className="pr-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-chalk/10">
                  {filasOrdenadas.map((f) => (
                    <FilaParticipacionTr
                      key={f.id}
                      fila={f}
                      esAdmin={esAdmin}
                      esVendedor={f.vendedor.id === miId}
                      candidatosVendedor={candidatosVendedor}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function FilaParticipacionTr({
  fila,
  esAdmin,
  esVendedor,
  candidatosVendedor,
}: {
  fila: Participacion;
  esAdmin: boolean;
  esVendedor: boolean;
  candidatosVendedor: Candidato[];
}) {
  const router = useRouter();
  const puedeEditar = esAdmin || esVendedor;
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(fila.nombre);
  const [fechaVenta, setFechaVenta] = useState(fila.fechaVenta);
  const [cantidad, setCantidad] = useState(fila.cantidad.toString());
  const [vendedorId, setVendedorId] = useState(fila.vendedor.id);
  const [guardando, startTransition] = useTransition();
  const [borrando, startBorrar] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Las tres casillas se marcan al momento (optimista) en vez de esperar a
  // la respuesta del servidor y a que la página se refresque — en móvil,
  // con más latencia, esa espera se notaba como que el toque "no iba bien".
  const [casillas, setCasillas] = useState({
    pagadoAlVendedor: fila.pagadoAlVendedor,
    vendedorHaPagado: fila.vendedorHaPagado,
    entregada: fila.entregada,
  });

  function marcar(campo: keyof typeof casillas, valor: boolean) {
    const anterior = casillas[campo];
    setCasillas((c) => ({ ...c, [campo]: valor }));
    startTransition(async () => {
      const res = await fetch(`/api/campana-loteria/${fila.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [campo]: valor }),
      });
      if (!res.ok) {
        setCasillas((c) => ({ ...c, [campo]: anterior }));
        return;
      }
      router.refresh();
    });
  }

  function guardar() {
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/campana-loteria/${fila.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          fechaVenta,
          cantidad: Number(cantidad),
          ...(esAdmin ? { vendedorId } : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "No se pudo guardar.");
        return;
      }
      setEditando(false);
      router.refresh();
    });
  }

  function borrar() {
    if (!confirm(`¿Borrar la venta a ${fila.nombre}?`)) return;
    startBorrar(async () => {
      const res = await fetch(`/api/campana-loteria/${fila.id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    });
  }

  function Casilla({ marcado, editable, onChange }: { marcado: boolean; editable: boolean; onChange: (v: boolean) => void }) {
    return (
      <input
        type="checkbox"
        checked={marcado}
        disabled={!editable || guardando}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4"
      />
    );
  }

  if (editando) {
    return (
      <tr className="bg-chalk/5">
        <td colSpan={7} className="py-2 px-3 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre"
              className="w-32 bg-pitchdark border border-chalk/20 rounded px-1.5 py-1 text-chalk text-sm"
            />
            {esAdmin ? (
              <select
                value={vendedorId}
                onChange={(e) => setVendedorId(e.target.value)}
                className="bg-pitchdark border border-chalk/20 rounded px-1.5 py-1 text-chalk text-sm"
              >
                {candidatosVendedor.map((c) => (
                  <option key={c.id} value={c.id}>
                    {nombreMostrado(c)}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-chalk/70 text-sm self-center">{nombreMostrado(fila.vendedor)}</span>
            )}
            <input
              type="date"
              value={fechaVenta}
              onChange={(e) => setFechaVenta(e.target.value)}
              className="bg-pitchdark border border-chalk/20 rounded px-1.5 py-1 text-chalk text-sm"
            />
            <input
              type="number"
              min={1}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              className="w-16 bg-pitchdark border border-chalk/20 rounded px-1.5 py-1 text-chalk text-sm"
            />
          </div>
          {error && <p className="text-coral text-xs">{error}</p>}
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <button onClick={guardar} disabled={guardando} className="text-amarillobrillante text-xs hover:underline disabled:opacity-50">
                Guardar
              </button>
              <button onClick={() => setEditando(false)} className="text-chalk/50 text-xs hover:underline">
                Cancelar
              </button>
            </div>
            <button onClick={borrar} disabled={borrando} className="text-coral/80 text-xs hover:underline disabled:opacity-50">
              Borrar
            </button>
          </div>
        </td>
        <td className="py-2 pr-3" />
      </tr>
    );
  }

  const total = fila.cantidad * fila.precio;

  return (
    <tr className="hover:bg-chalk/5 transition">
      <td className="py-2 pl-3 pr-1 text-chalk max-w-[90px] truncate">{fila.nombre}</td>
      <td className="py-2 px-1 text-chalk/70 text-center max-w-[80px] truncate">{nombreMostrado(fila.vendedor)}</td>
      <td className="py-2 px-1 text-chalk/70 text-center whitespace-nowrap">{fechaCorta(fila.fechaVenta)}</td>
      <td className="py-2 px-1 text-center text-chalk/70 whitespace-nowrap">
        {fila.cantidad} · {Number.isInteger(total) ? total : total.toFixed(2)}€
      </td>
      <td className="py-2 px-1 text-center">
        <Casilla marcado={casillas.pagadoAlVendedor} editable={puedeEditar} onChange={(v) => marcar("pagadoAlVendedor", v)} />
      </td>
      <td className="py-2 px-1 text-center">
        <Casilla marcado={casillas.vendedorHaPagado} editable={puedeEditar} onChange={(v) => marcar("vendedorHaPagado", v)} />
      </td>
      <td className="py-2 px-1 text-center">
        <Casilla marcado={casillas.entregada} editable={puedeEditar} onChange={(v) => marcar("entregada", v)} />
      </td>
      <td className="py-2 pr-3 pl-1 text-right">
        {puedeEditar && (
          <button onClick={() => setEditando(true)} className="text-amarillobrillante text-xs hover:underline">
            ✎
          </button>
        )}
      </td>
    </tr>
  );
}
