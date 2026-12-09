// Los iconos de las cabeceras de una tabla (ver TablaEstadisticas,
// TablaApadrinados, TablaParticipaciones) ahorran sitio, pero sin pasar el
// ratón por encima (o en móvil, donde no hay "pasar el ratón") no se sabe
// qué significan — esto los traduce siempre visible, arriba de la tabla
// (antes de que haga falta tocar nada para enterarse de qué es cada cosa).
export default function LeyendaIconos({ items }: { items: { icono: string; etiqueta: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 px-4 py-2 text-xs text-chalk/50 border-b border-chalk/10">
      {items.map((it) => (
        <span key={it.etiqueta}>
          {it.icono} {it.etiqueta}
        </span>
      ))}
    </div>
  );
}
