"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { nombreMostrado } from "@/lib/jugadores";
import LeyendaIconos from "@/components/LeyendaIconos";

type Candidato = { id: string; name: string | null; apodo: string | null };

export type Apadrinado = {
  id: string;
  nombre: string;
  fechaAlta: string; // YYYY-MM-DD en hora de Madrid, para el <input type="date">
  precio: number;
  pagadoAlPadrino: boolean;
  padrinoHaPagado: boolean;
  regaloRecibido: boolean;
  padrino: Candidato;
};

type Columna = "nombre" | "padrino" | "fechaAlta" | "precio" | "pagadoAlPadrino" | "padrinoHaPagado" | "regaloRecibido";

// Cabeceras cortas (iconos para las tres casillas, como en
// TablaEstadisticas) para que quepan sin scroll horizontal en móvil —
// antes "Pagó al padrino"/"Padrino pagó"/"Regalo" por sí solas ya
// obligaban a hacer la tabla más ancha que la pantalla.
const COLUMNAS: { clave: Columna; etiqueta: string; titulo?: string }[] = [
  { clave: "nombre", etiqueta: "Nuevo socio" },
  { clave: "padrino", etiqueta: "Padrino" },
  { clave: "fechaAlta", etiqueta: "Alta" },
  { clave: "precio", etiqueta: "€" },
  { clave: "pagadoAlPadrino", etiqueta: "🤝", titulo: "Pagó al padrino" },
  { clave: "padrinoHaPagado", etiqueta: "💶", titulo: "El padrino le ha hecho llegar el dinero al admin" },
  { clave: "regaloRecibido", etiqueta: "🎁", titulo: "Regalo entregado" },
];

function fechaCorta(fechaISO: string): string {
  const [, mes, dia] = fechaISO.split("-");
  return `${dia}/${mes}`;
}

function valorOrden(f: Apadrinado, columna: Columna): string | number {
  switch (columna) {
    case "nombre":
      return f.nombre.toLowerCase();
    case "padrino":
      return nombreMostrado(f.padrino).toLowerCase();
    case "fechaAlta":
      return f.fechaAlta;
    case "precio":
      return f.precio;
    case "pagadoAlPadrino":
      return f.pagadoAlPadrino ? 1 : 0;
    case "padrinoHaPagado":
      return f.padrinoHaPagado ? 1 : 0;
    case "regaloRecibido":
      return f.regaloRecibido ? 1 : 0;
  }
}

// Mismo patrón que TablaEstadisticas: clic en una cabecera ordena por esa
// columna, un segundo clic invierte el sentido — para que la lista siga
// siendo manejable cuando haya muchos apadrinados, en vez de un muro de
// tarjetas en el orden en que se fueron creando.
export default function TablaApadrinados({
  filas,
  esAdmin,
  miId,
  candidatosPadrino,
}: {
  filas: Apadrinado[];
  esAdmin: boolean;
  miId: string | null;
  candidatosPadrino: Candidato[];
}) {
  const [orden, setOrden] = useState<{ columna: Columna; direccion: "asc" | "desc" }>({
    columna: "fechaAlta",
    direccion: "desc",
  });
  const [filtroPadrino, setFiltroPadrino] = useState("");

  function cambiarOrden(columna: Columna) {
    setOrden((prev) =>
      prev.columna === columna
        ? { columna, direccion: prev.direccion === "desc" ? "asc" : "desc" }
        : { columna, direccion: "asc" }
    );
  }

  // Solo los padrinos que ya tienen alguna fila, no toda la plantilla —
  // para no llenar el desplegable de gente que todavía no ha apadrinado a
  // nadie. Con muchos apadrinados, filtrar por uno es más rápido que
  // buscarlo a ojo entre todos.
  const padrinosConFilas = [...new Map(filas.map((f) => [f.padrino.id, f.padrino])).values()].sort((a, b) =>
    nombreMostrado(a).localeCompare(nombreMostrado(b))
  );
  const filasFiltradas = filtroPadrino ? filas.filter((f) => f.padrino.id === filtroPadrino) : filas;

  const filasOrdenadas = [...filasFiltradas].sort((a, b) => {
    const factor = orden.direccion === "asc" ? 1 : -1;
    const va = valorOrden(a, orden.columna);
    const vb = valorOrden(b, orden.columna);
    if (typeof va === "string" && typeof vb === "string") return factor * va.localeCompare(vb);
    return factor * ((va as number) - (vb as number));
  });

  return (
    <div className="space-y-2">
      {padrinosConFilas.length > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <label className="text-chalk/50 text-xs">Padrino</label>
          <select
            value={filtroPadrino}
            onChange={(e) => setFiltroPadrino(e.target.value)}
            className="bg-pitchdark border border-chalk/20 rounded px-2 py-1 text-chalk text-sm"
          >
            <option value="">Todos ({filas.length})</option>
            {padrinosConFilas.map((p) => (
              <option key={p.id} value={p.id}>
                {nombreMostrado(p)} ({filas.filter((f) => f.padrino.id === p.id).length})
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="card overflow-hidden">
      {filasFiltradas.length === 0 ? (
        <p className="text-chalk/50 text-sm p-4">Este padrino todavía no ha apadrinado a nadie.</p>
      ) : (
      <>
      <LeyendaIconos
        items={[
          { icono: "🤝", etiqueta: "Pagó al padrino" },
          { icono: "💶", etiqueta: "Padrino pagó al admin" },
          { icono: "🎁", etiqueta: "Regalo entregado" },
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
            <FilaApadrinadoTr
              key={f.id}
              fila={f}
              esAdmin={esAdmin}
              esPadrino={f.padrino.id === miId}
              candidatosPadrino={candidatosPadrino}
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

function FilaApadrinadoTr({
  fila,
  esAdmin,
  esPadrino,
  candidatosPadrino,
}: {
  fila: Apadrinado;
  esAdmin: boolean;
  esPadrino: boolean;
  candidatosPadrino: Candidato[];
}) {
  const router = useRouter();
  const puedeEditar = esAdmin || esPadrino;
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(fila.nombre);
  const [fechaAlta, setFechaAlta] = useState(fila.fechaAlta);
  const [padrinoId, setPadrinoId] = useState(fila.padrino.id);
  const [guardando, startTransition] = useTransition();
  const [borrando, startBorrar] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Las tres casillas se marcan al momento (optimista) en vez de esperar a
  // la respuesta del servidor y a que la página se refresque — en móvil,
  // con más latencia, esa espera se notaba como que el toque "no iba bien".
  const [casillas, setCasillas] = useState({
    pagadoAlPadrino: fila.pagadoAlPadrino,
    padrinoHaPagado: fila.padrinoHaPagado,
    regaloRecibido: fila.regaloRecibido,
  });

  function marcar(campo: keyof typeof casillas, valor: boolean) {
    const anterior = casillas[campo];
    setCasillas((c) => ({ ...c, [campo]: valor }));
    startTransition(async () => {
      const res = await fetch(`/api/campana-socios/${fila.id}`, {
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
      const res = await fetch(`/api/campana-socios/${fila.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, fechaAlta, ...(esAdmin ? { padrinoId } : {}) }),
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
    if (!confirm(`¿Borrar a ${fila.nombre} de la lista de apadrinados?`)) return;
    startBorrar(async () => {
      const res = await fetch(`/api/campana-socios/${fila.id}`, { method: "DELETE" });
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
                value={padrinoId}
                onChange={(e) => setPadrinoId(e.target.value)}
                className="bg-pitchdark border border-chalk/20 rounded px-1.5 py-1 text-chalk text-sm"
              >
                {candidatosPadrino.map((c) => (
                  <option key={c.id} value={c.id}>
                    {nombreMostrado(c)}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-chalk/70 text-sm self-center">{nombreMostrado(fila.padrino)}</span>
            )}
            <input
              type="date"
              value={fechaAlta}
              onChange={(e) => setFechaAlta(e.target.value)}
              className="bg-pitchdark border border-chalk/20 rounded px-1.5 py-1 text-chalk text-sm"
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

  return (
    <tr className="hover:bg-chalk/5 transition">
      <td className="py-2 pl-3 pr-1 text-chalk max-w-[90px] truncate">{fila.nombre}</td>
      <td className="py-2 px-1 text-chalk/70 text-center max-w-[80px] truncate">{nombreMostrado(fila.padrino)}</td>
      <td className="py-2 px-1 text-chalk/70 text-center whitespace-nowrap">{fechaCorta(fila.fechaAlta)}</td>
      <td className="py-2 px-1 text-center text-chalk/70 whitespace-nowrap">
        {Number.isInteger(fila.precio) ? fila.precio : fila.precio.toFixed(2)}€
      </td>
      <td className="py-2 px-1 text-center">
        <Casilla marcado={casillas.pagadoAlPadrino} editable={puedeEditar} onChange={(v) => marcar("pagadoAlPadrino", v)} />
      </td>
      <td className="py-2 px-1 text-center">
        <Casilla marcado={casillas.padrinoHaPagado} editable={puedeEditar} onChange={(v) => marcar("padrinoHaPagado", v)} />
      </td>
      <td className="py-2 px-1 text-center">
        <Casilla marcado={casillas.regaloRecibido} editable={puedeEditar} onChange={(v) => marcar("regaloRecibido", v)} />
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
