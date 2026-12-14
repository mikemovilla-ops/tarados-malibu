import { prisma } from "@/lib/prisma";
import { fechaHoraMadrid, formatFechaHora } from "@/lib/fechas";
import { getViewer, puedeVerDetalles } from "@/lib/viewer";
import { getCampanas } from "@/lib/campanaSocios";
import BotonEntrarGoogle from "@/components/BotonEntrarGoogle";
import FormNuevoApadrinado from "@/components/FormNuevoApadrinado";
import FormNuevaParticipacion from "@/components/FormNuevaParticipacion";
import FormPrecioCampana from "@/components/FormPrecioCampana";
import FormCantidadCampana from "@/components/FormCantidadCampana";
import FormPublicarCampana from "@/components/FormPublicarCampana";
import TablaApadrinados from "@/components/TablaApadrinados";
import TablaParticipaciones from "@/components/TablaParticipaciones";
import PestanasCampana from "@/components/PestanasCampana";
import SeccionDesplegable from "@/components/SeccionDesplegable";

export const dynamic = "force-dynamic";

// Dos campañas de la temporada, cada una en su pestaña (ver
// PestanasCampana): captación de socios (regalo: un neceser) y venta de
// participaciones de la lotería de Navidad — mismo patrón en las dos
// (autoservicio + confirmación del admin en dos pasos). Ver
// prisma/schema.prisma (SocioApadrinado, ParticipacionLoteria,
// CampanaSocios).
export default async function CampanaSociosPage() {
  const { session, userId, esAdmin, rol } = await getViewer();

  if (!session) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center space-y-3">
        <h1 className="font-display text-2xl">Campañas 26/27</h1>
        <p className="text-chalk/60">Entra con Google para ver y apadrinar nuevos socios.</p>
        <BotonEntrarGoogle className="bg-amarillo text-pitchdark font-medium px-4 py-2 rounded-md hover:bg-amarillobrillante transition inline-block" />
      </div>
    );
  }

  if (!puedeVerDetalles(rol)) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center space-y-3">
        <h1 className="font-display text-2xl">Campañas 26/27</h1>
        <p className="text-chalk/60">Todavía no puedes ver esto — pídele al admin que te clasifique primero.</p>
      </div>
    );
  }

  const [
    filas,
    filasLoteria,
    candidatosPadrino,
    { precio: precioActual, precioLoteria, publicada, totalNeceseres, totalParticipaciones },
    eventos,
  ] = await Promise.all([
      prisma.socioApadrinado.findMany({
        orderBy: { fechaAlta: "desc" },
        include: { padrino: { select: { id: true, name: true, apodo: true } } },
      }),
      prisma.participacionLoteria.findMany({
        orderBy: { fechaVenta: "desc" },
        include: { vendedor: { select: { id: true, name: true, apodo: true } } },
      }),
      prisma.user.findMany({
        where: { rol: { in: ["JUGADOR", "SOCIO"] } },
        orderBy: [{ name: "asc" }],
        select: { id: true, name: true, apodo: true },
      }),
      getCampanas(),
      // Solo hace falta pedirlo si lo va a ver el admin.
      esAdmin
        ? prisma.eventoCampana.findMany({ orderBy: { fecha: "desc" }, take: 100 })
        : Promise.resolve([]),
    ]);

  // Mientras el admin no la publique, solo la ve él — un simple valor en
  // la base de datos (ver FormPublicarCampana), no un bloque de código que
  // haya que quitar y desplegar de nuevo.
  if (!esAdmin && !publicada) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center space-y-3">
        <h1 className="font-display text-2xl">Campañas 26/27</h1>
        <p className="text-chalk/60">Todavía no está disponible. ¡Vuelve pronto!</p>
      </div>
    );
  }

  const totalAltas = filas.length;
  const pagadoAlPadrino = filas.filter((f) => f.pagadoAlPadrino).length;
  const padrinoHaPagado = filas.filter((f) => f.padrinoHaPagado).length;
  const regaloRecibido = filas.filter((f) => f.regaloRecibido).length;
  const totalCobrado = filas.filter((f) => f.padrinoHaPagado).reduce((suma, f) => suma + f.precio, 0);
  const totalPendiente = filas.filter((f) => !f.padrinoHaPagado).reduce((suma, f) => suma + f.precio, 0);

  const filasParaPintar = filas.map((f) => ({
    id: f.id,
    nombre: f.nombre,
    fechaAlta: fechaHoraMadrid(f.fechaAlta).fecha,
    precio: f.precio,
    pagadoAlPadrino: f.pagadoAlPadrino,
    padrinoHaPagado: f.padrinoHaPagado,
    regaloRecibido: f.regaloRecibido,
    padrino: f.padrino,
  }));

  const participacionesVendidas = filasLoteria.reduce((suma, f) => suma + f.cantidad, 0);
  const participacionesPagadasAlVendedor = filasLoteria.filter((f) => f.pagadoAlVendedor).reduce((suma, f) => suma + f.cantidad, 0);
  const participacionesVendedorHaPagado = filasLoteria.filter((f) => f.vendedorHaPagado).reduce((suma, f) => suma + f.cantidad, 0);
  const participacionesEntregadas = filasLoteria.filter((f) => f.entregada).reduce((suma, f) => suma + f.cantidad, 0);
  const totalCobradoLoteria = filasLoteria.filter((f) => f.vendedorHaPagado).reduce((suma, f) => suma + f.cantidad * f.precio, 0);
  const totalPendienteLoteria = filasLoteria.filter((f) => !f.vendedorHaPagado).reduce((suma, f) => suma + f.cantidad * f.precio, 0);
  // Cuántas quedan sin vender/repartir todavía, descontando lo ya
  // comprometido (vendido/apadrinado), no solo lo entregado de verdad.
  const participacionesRestantes = totalParticipaciones - participacionesVendidas;
  const neceseresRestantes = totalNeceseres - totalAltas;

  const filasLoteriaParaPintar = filasLoteria.map((f) => ({
    id: f.id,
    nombre: f.nombre,
    fechaVenta: fechaHoraMadrid(f.fechaVenta).fecha,
    cantidad: f.cantidad,
    precio: f.precio,
    pagadoAlVendedor: f.pagadoAlVendedor,
    vendedorHaPagado: f.vendedorHaPagado,
    entregada: f.entregada,
    vendedor: f.vendedor,
  }));

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl">Campañas 26/27</h1>
        <p className="text-chalk/60 text-sm">Captación de socios y lotería de Navidad.</p>
      </div>

      {esAdmin && <FormPublicarCampana publicadaInicial={publicada} />}

      <PestanasCampana
        socios={
          <>
            {esAdmin && (
              <div className="space-y-2">
                <FormPrecioCampana key="precio-socios" precioInicial={precioActual} />
                <FormCantidadCampana
                  key="cantidad-socios"
                  cantidadInicial={totalNeceseres}
                  endpoint="/api/campana-socios/stock"
                  etiqueta="Neceseres en total"
                />
              </div>
            )}

            <section className="card p-4 grid grid-cols-2 gap-3 text-sm">
              <p className="text-chalk/60">
                Altas: <span className="text-chalk font-display">{totalAltas}</span>
              </p>
              <p className="text-chalk/60">
                Neceseres restantes:{" "}
                <span className={`font-display ${neceseresRestantes < 0 ? "text-coral" : "text-chalk"}`}>
                  {neceseresRestantes}
                </span>
              </p>
              <p className="text-chalk/60">
                Pagaron al padrino: <span className="text-chalk font-display">{pagadoAlPadrino}/{totalAltas}</span>
              </p>
              <p className="text-chalk/60">
                Padrino pagó al admin: <span className="text-chalk font-display">{padrinoHaPagado}/{totalAltas}</span>
              </p>
              <p className="text-chalk/60">
                Regalo entregado: <span className="text-chalk font-display">{regaloRecibido}/{totalAltas}</span>
              </p>
              <p className="text-chalk/60">
                Cobrado: <span className="text-amarillobrillante font-display">{totalCobrado.toFixed(2)} €</span>
              </p>
              <p className="text-chalk/60">
                Pendiente de cobro: <span className="text-coral font-display">{totalPendiente.toFixed(2)} €</span>
              </p>
            </section>

            {filasParaPintar.length === 0 ? (
              <p className="text-chalk/50 text-sm">Todavía no hay ningún socio apadrinado.</p>
            ) : (
              <TablaApadrinados
                filas={filasParaPintar}
                esAdmin={esAdmin}
                miId={userId}
                candidatosPadrino={candidatosPadrino}
              />
            )}

            <FormNuevoApadrinado esAdmin={esAdmin} candidatosPadrino={candidatosPadrino} precioActual={precioActual} />
          </>
        }
        loteria={
          <>
            {esAdmin && (
              <div className="space-y-2">
                <FormPrecioCampana
                  key="precio-loteria"
                  precioInicial={precioLoteria}
                  endpoint="/api/campana-loteria/precio"
                  etiqueta="Precio por participación (€)"
                />
                <FormCantidadCampana
                  key="cantidad-loteria"
                  cantidadInicial={totalParticipaciones}
                  endpoint="/api/campana-loteria/stock"
                  etiqueta="Participaciones en total"
                />
              </div>
            )}

            <section className="card p-4 grid grid-cols-2 gap-3 text-sm">
              <p className="text-chalk/60">
                Vendidas: <span className="text-chalk font-display">{participacionesVendidas}</span>
              </p>
              <p className="text-chalk/60">
                Quedan:{" "}
                <span className={`font-display ${participacionesRestantes < 0 ? "text-coral" : "text-chalk"}`}>
                  {participacionesRestantes}
                </span>
              </p>
              <p className="text-chalk/60">
                Pagaron al vendedor:{" "}
                <span className="text-chalk font-display">
                  {participacionesPagadasAlVendedor}/{participacionesVendidas}
                </span>
              </p>
              <p className="text-chalk/60">
                Vendedor pagó al admin:{" "}
                <span className="text-chalk font-display">
                  {participacionesVendedorHaPagado}/{participacionesVendidas}
                </span>
              </p>
              <p className="text-chalk/60">
                Entregadas:{" "}
                <span className="text-chalk font-display">
                  {participacionesEntregadas}/{participacionesVendidas}
                </span>
              </p>
              <p className="text-chalk/60">
                Cobrado: <span className="text-amarillobrillante font-display">{totalCobradoLoteria.toFixed(2)} €</span>
              </p>
              <p className="text-chalk/60">
                Pendiente de cobro: <span className="text-coral font-display">{totalPendienteLoteria.toFixed(2)} €</span>
              </p>
            </section>

            {filasLoteriaParaPintar.length === 0 ? (
              <p className="text-chalk/50 text-sm">Todavía no se ha vendido ninguna participación.</p>
            ) : (
              <TablaParticipaciones
                filas={filasLoteriaParaPintar}
                esAdmin={esAdmin}
                miId={userId}
                candidatosVendedor={candidatosPadrino}
              />
            )}

            <FormNuevaParticipacion esAdmin={esAdmin} candidatosVendedor={candidatosPadrino} precioActual={precioLoteria} />
          </>
        }
      />

      {esAdmin && (
        <SeccionDesplegable titulo="Actividad" abiertoInicial={false}>
          {eventos.length === 0 ? (
            <p className="text-chalk/50 text-sm">Todavía no ha pasado nada.</p>
          ) : (
            <div className="space-y-1 text-sm">
              {eventos.map((e) => (
                <p key={e.id} className="text-chalk/60">
                  <span className="text-chalk/40">{formatFechaHora(e.fecha)}</span> — {e.texto}
                </p>
              ))}
            </div>
          )}
        </SeccionDesplegable>
      )}
    </div>
  );
}
