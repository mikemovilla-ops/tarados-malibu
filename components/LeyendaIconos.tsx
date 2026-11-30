// Los iconos de las cabeceras de una tabla (ver TablaEstadisticas y
// TablaApadrinados) ahorran sitio, pero sin pasar el ratón por encima (o
// en móvil, donde no hay "pasar el ratón") no se sabe qué significan —
// esto los traduce siempre visible, debajo de la tabla.
export default function LeyendaIconos({ items }: { items: { icono: string; etiqueta: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 px-4 py-2 text-xs text-chalk/50 border-t border-chalk/10">
      {items.map((it) => (
        <span key={it.etiqueta}>
          {it.icono} {it.etiqueta}
        </span>
      ))}
    </div>
  );
}
