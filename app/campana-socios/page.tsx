import { prisma } from "@/lib/prisma";
import { fechaHoraMadrid } from "@/lib/fechas";
import { getViewer, puedeVerDetalles } from "@/lib/viewer";
import { getCampanaSocios } from "@/lib/campanaSocios";
import BotonEntrarGoogle from "@/components/BotonEntrarGoogle";
import FormNuevoApadrinado from "@/components/FormNuevoApadrinado";
import FormPrecioCampana from "@/components/FormPrecioCampana";
import FormPublicarCampana from "@/components/FormPublicarCampana";
import TablaApadrinados from "@/components/TablaApadrinados";
import PestanasCampana from "@/components/PestanasCampana";

export const dynamic = "force-dynamic";

// Dos campañas de la temporada, cada una en su pestaña (ver
// PestanasCampana): captación de socios (regalo: un neceser) y venta de
// participaciones de la lotería de Navidad (todavía sin implementar, de
// momento solo el esqueleto). Cualquier jugador o socio ya clasificado
// puede apuntar a quién ha apadrinado; el admin confirma el dinero que le
// llega y la entrega del regalo. Ver prisma/schema.prisma (SocioApadrinado,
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

  const [filas, candidatosPadrino, { precio: precioActual, publicada }] = await Promise.all([
    prisma.socioApadrinado.findMany({
      orderBy: { fechaAlta: "desc" },
      include: { padrino: { select: { id: true, name: true, apodo: true } } },
    }),
    prisma.user.findMany({
      where: { rol: { in: ["JUGADOR", "SOCIO"] } },
      orderBy: [{ name: "asc" }],
      select: { id: true, name: true, apodo: true },
    }),
    getCampanaSocios(),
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
            {esAdmin && <FormPrecioCampana precioInicial={precioActual} />}

            <section className="card p-4 grid grid-cols-2 gap-3 text-sm">
              <p className="text-chalk/60">
                Altas: <span className="text-chalk font-display">{totalAltas}</span>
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
          <section className="card p-4 space-y-2">
            <h2 className="font-display text-base">🎄 Lotería de Navidad</h2>
            <p className="text-chalk/50 text-sm">Todavía por montar — de momento esto es solo el hueco reservado.</p>
          </section>
        }
      />
    </div>
  );
}
