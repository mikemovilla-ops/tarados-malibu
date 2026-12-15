import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatFecha, formatFechaHora, formatHora, horaConvocatoria, toInputDatetimeLocal } from "@/lib/fechas";
import { nombreMostrado } from "@/lib/jugadores";
import { ayudaSinResponder } from "@/lib/disponibilidad";
import { getViewer, puedeVerDetalles } from "@/lib/viewer";
import ConvocatoriaTabs from "@/components/ConvocatoriaTabs";
import ResultadoEditor from "@/components/ResultadoEditor";
import DisponibilidadSelector from "@/components/DisponibilidadSelector";
import EditarDatosPartido from "@/components/EditarDatosPartido";
import CerrarJornadaToggle from "@/components/CerrarJornadaToggle";
import SubirFotoPartido from "@/components/SubirFotoPartido";
import PremioPartidoSelector from "@/components/PremioPartidoSelector";
import VotarPremio from "@/components/VotarPremio";
import DeclararAsistencia from "@/components/DeclararAsistencia";
import SeccionEditable from "@/components/SeccionEditable";
import ListaConvocados from "@/components/ListaConvocados";
import BotonEntrarGoogle from "@/components/BotonEntrarGoogle";
import EnlaceConCarga from "@/components/EnlaceConCarga";
import CompartirWhatsapp from "@/components/CompartirWhatsapp";
import SeccionDesplegable from "@/components/SeccionDesplegable";
import PestanasPartido from "@/components/PestanasPartido";

export const dynamic = "force-dynamic";

const ETIQUETA_GRUPO: Record<"VOY" | "DUDA" | "NO_VOY" | "SIN_RESPONDER", string> = {
  VOY: "Van",
  DUDA: "Dudan",
  NO_VOY: "No van",
  SIN_RESPONDER: "Sin responder",
};

export default async function PartidoPage({ params }: { params: { id: string } }) {
  const { session, esAdmin, rol, estado, necesitaElegirRol } = await getViewer();
  // Un socio o "no jugador" ve el resultado del partido pero no quién va ni
  // responde disponibilidad — eso es solo entre jugadores.
  const noJuega = rol === "SOCIO" || rol === "NO_JUGADOR";

  const partido = await prisma.partido.findUnique({
    where: { id: params.id },
    include: {
      convocatorias: { include: { user: { select: { id: true, name: true, apodo: true, dorsal: true, image: true } } } },
      jugadorEssenzal: { select: { name: true, apodo: true } },
      jugadorVayaDia: { select: { name: true, apodo: true } },
      asistenciasSocio: { include: { user: { select: { name: true, apodo: true } } } },
      asistenciasPizza: { include: { user: { select: { name: true, apodo: true } } } },
      recordatoriosEnviados: { orderBy: { enviadoEn: "desc" } },
      eventos: { orderBy: { fecha: "desc" } },
    },
  });

  if (!partido) notFound();

  // Las jornadas ya jugadas y cerradas son de consulta pública, como el
  // resto del calendario; una jornada todavía abierta (con disponibilidad
  // en juego) es solo para quien ha entrado con Google.
  if (!session && !partido.cerrado) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center space-y-3">
        <h1 className="font-display text-2xl">
          {partido.esLocal ? "Tarados Malibú" : partido.rival}
          <span className="text-chalk/40 text-sm mx-1.5 align-middle">vs</span>
          {partido.esLocal ? partido.rival : "Tarados Malibú"}
        </h1>
        <p className="text-chalk/60">Entra con Google para ver el detalle de esta jornada.</p>
        <BotonEntrarGoogle className="bg-amarillo text-pitchdark font-medium px-4 py-2 rounded-md hover:bg-amarillobrillante transition inline-block" />
      </div>
    );
  }

  if (!puedeVerDetalles(rol)) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center space-y-3">
        <h1 className="font-display text-2xl">
          {partido.esLocal ? "Tarados Malibú" : partido.rival}
          <span className="text-chalk/40 text-sm mx-1.5 align-middle">vs</span>
          {partido.esLocal ? partido.rival : "Tarados Malibú"}
        </h1>
        <p className="text-chalk/60">Todavía no puedes ver esto — pídele al admin que te clasifique primero.</p>
      </div>
    );
  }

  // Estas cuatro no dependen entre sí (solo del partido ya cargado), así
  // que van en paralelo en vez de una detrás de otra — cada ida y vuelta a
  // la base de datos se nota, sobre todo en móvil.
  const [historialRival, jugadores, socios, votosPremio] = await Promise.all([
    // Cómo nos ha ido contra este mismo rival en partidos anteriores ya
    // jugados — con enlace a cada uno, para no tener que ir a buscarlos en
    // Calendario.
    prisma.partido.findMany({
      where: { rival: partido.rival, id: { not: partido.id }, golesFavor: { not: null }, golesContra: { not: null } },
      orderBy: { fecha: "desc" },
      select: { id: true, fecha: true, esLocal: true, golesFavor: true, golesContra: true },
    }),
    // Se pide siempre (activos y ayuda): el admin puede convocar a cualquiera
    // de los dos grupos, aunque el resumen de disponibilidad de más abajo solo
    // cuente a los activos.
    prisma.user.findMany({
      where: { rol: "JUGADOR" },
      orderBy: [{ dorsal: "asc" }, { name: "asc" }],
      select: { id: true, name: true, apodo: true, dorsal: true, estado: true },
    }),
    // Socios que pueden declarar/confirmar que vinieron a ver el partido (ver
    // DeclararAsistencia y AsistenciaSociosEditor) — y así poder votar los
    // premios sin ser convocados.
    prisma.user.findMany({
      where: { rol: "SOCIO" },
      orderBy: [{ name: "asc" }],
      select: { id: true, name: true, apodo: true },
    }),
    // Votos de los convocados por cada premio (ver VotarPremio) — se cuentan
    // más abajo en memoria, no hace falta groupBy para el puñado de votos de
    // un partido de fútbol 7.
    prisma.votoPremio.findMany({ where: { partidoId: partido.id } }),
  ]);

  const convocatoriaInicial: Record<
    string,
    {
      disponibilidad: string;
      convocado: boolean;
      goles: number;
      asistencias: number;
      tarjetaAmarilla: boolean;
      tarjetaRoja: boolean;
      golesEncajados: number;
    }
  > = {};
  for (const c of partido.convocatorias) {
    convocatoriaInicial[c.userId] = {
      disponibilidad: c.disponibilidad,
      convocado: c.convocado,
      goles: c.goles,
      asistencias: c.asistencias,
      tarjetaAmarilla: c.tarjetaAmarilla,
      tarjetaRoja: c.tarjetaRoja,
      golesEncajados: c.golesEncajados,
    };
  }

  const miDisponibilidad = session ? convocatoriaInicial[session.user.id]?.disponibilidad ?? "SIN_RESPONDER" : null;

  const ayudaSinContestar = ayudaSinResponder(
    jugadores.filter((j) => j.estado === "AYUDA"),
    partido.convocatorias.map((c) => ({ userId: c.userId, disponibilidad: c.disponibilidad }))
  );

  // Para el botón de WhatsApp del admin: activos y ayuda que todavía no
  // han dicho nada.
  const pendientesWhatsapp = [
    ...jugadores.filter(
      (j) => j.estado === "ACTIVO" && (convocatoriaInicial[j.id]?.disponibilidad ?? "SIN_RESPONDER") === "SIN_RESPONDER"
    ),
    ...ayudaSinContestar,
  ].map((j) => nombreMostrado(j));

  const gruposDisponibilidad: Record<"VOY" | "DUDA" | "NO_VOY" | "SIN_RESPONDER", typeof jugadores> = {
    VOY: [],
    DUDA: [],
    NO_VOY: [],
    SIN_RESPONDER: [],
  };
  for (const j of jugadores.filter((j) => j.estado === "ACTIVO")) {
    const estado = (convocatoriaInicial[j.id]?.disponibilidad ?? "SIN_RESPONDER") as keyof typeof gruposDisponibilidad;
    gruposDisponibilidad[estado].push(j);
  }

  // Un "Voy" de un jugador de ayuda es "Podría ir" (ver el botón que ve él,
  // esAyuda en DisponibilidadSelector) — no es una confirmación como la de
  // un activo, así que se muestra aparte, no mezclado en "Van": el admin
  // decide luego si cuenta con él o no.
  const ayudaPodriaIr = jugadores.filter(
    (j) => j.estado === "AYUDA" && convocatoriaInicial[j.id]?.disponibilidad === "VOY"
  );
  const ayudaNoVan = jugadores.filter(
    (j) => j.estado === "AYUDA" && convocatoriaInicial[j.id]?.disponibilidad === "NO_VOY"
  );

  const convocados = partido.convocatorias.filter((c) => c.convocado);
  // Una vez cerrada la jornada, ya no importa quién dijo que iba o no —
  // solo quién entró finalmente en la convocatoria. Se calcula solo sobre
  // activos, como el resto de resúmenes de disponibilidad.
  const activosNoConvocados = jugadores.filter(
    (j) => j.estado === "ACTIVO" && !convocatoriaInicial[j.id]?.convocado
  );
  const jugado = partido.golesFavor !== null && partido.golesContra !== null;
  // Mismo criterio que en Calendario: victoria/empate/derrota es siempre
  // golesFavor vs golesContra, sin importar si jugamos en casa o fuera.
  const colorResultado = !jugado
    ? ""
    : partido.golesFavor! > partido.golesContra!
      ? "text-green-400"
      : partido.golesFavor! < partido.golesContra!
        ? "text-coral"
        : "text-chalk/70";
  const convocadosOpciones = convocados.map((c) => ({ id: c.user.id, nombre: nombreMostrado(c.user) }));

  const asistenciaInicial: Record<string, { declarado: boolean; confirmado: boolean }> = {};
  for (const a of partido.asistenciasSocio) {
    asistenciaInicial[a.userId] = { declarado: a.declarado, confirmado: a.confirmado };
  }
  const miAsistencia = session ? asistenciaInicial[session.user.id] : undefined;
  const esAsistenteConfirmado = miAsistencia?.confirmado ?? false;

  // Un jugador que ha dicho "No voy" puede no poder jugar (sanción,
  // lesión...) y aun así venir a ver el partido — igual que un socio, se
  // autodeclara y el admin lo confirma; confirmado, puede votar los
  // premios sin haber sido convocado.
  const jugadoresNoVan = gruposDisponibilidad.NO_VOY;
  const puedeDeclararAsistencia = rol === "SOCIO" || (rol === "JUGADOR" && miDisponibilidad === "NO_VOY");
  // Para el admin: a quién puede confirmar como asistente (socios +
  // jugadores que han dicho que no van) — ver AsistenciaSociosEditor.
  const candidatosAsistencia = [...socios, ...jugadoresNoVan];
  // Una vez cerrada la jornada, se enseña quién vino de verdad a verlo
  // (socios y jugadores no convocados), para que quede constancia.
  const asistentesConfirmados = partido.asistenciasSocio.filter((a) => a.confirmado);

  // 🍕 Recuento aproximado para la pizzería — jugadores, socios, parejas,
  // hijos... cualquiera que haya marcado que va, más sus acompañantes.
  const miPizza = session ? partido.asistenciasPizza.find((p) => p.userId === session.user.id) ?? null : null;
  const vanAPizza = partido.asistenciasPizza.filter((p) => p.voy);
  const totalPizza = vanAPizza.reduce((suma, p) => suma + 1 + p.acompanantes, 0);

  function tallyVotos(tipo: "ESSENZAL" | "VAYA_DIA") {
    const conteo = new Map<string, number>();
    for (const v of votosPremio) {
      if (v.tipo === tipo) conteo.set(v.candidatoId, (conteo.get(v.candidatoId) ?? 0) + 1);
    }
    return [...conteo.entries()]
      .map(([candidatoId, cantidad]) => ({
        nombre: convocadosOpciones.find((c) => c.id === candidatoId)?.nombre ?? "?",
        cantidad,
      }))
      .sort((a, b) => b.cantidad - a.cantidad);
  }
  const votosEssenzal = tallyVotos("ESSENZAL");
  const votosVayaDia = tallyVotos("VAYA_DIA");
  const miVotoEssenzal = session
    ? votosPremio.find((v) => v.votanteId === session.user.id && v.tipo === "ESSENZAL")?.candidatoId ?? null
    : null;
  const miVotoVayaDia = session
    ? votosPremio.find((v) => v.votanteId === session.user.id && v.tipo === "VAYA_DIA")?.candidatoId ?? null
    : null;
  const esConvocado = session ? convocadosOpciones.some((c) => c.id === session.user.id) : false;
  // Puede votar un convocado, o un socio confirmado como asistente (ver
  // AsistenciaSociosEditor) — no hace falta jugar para opinar quién se
  // merece el premio, si has estado ahí viéndolo.
  const puedeVotar = esConvocado || esAsistenteConfirmado;
  // A "mejor jugador" no puedes votarte a ti mismo — al "peor" sí.
  const candidatosEssenzal = session
    ? convocadosOpciones.filter((c) => c.id !== session.user.id)
    : convocadosOpciones;

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div>
        <h1 className="font-display text-2xl">
          {partido.esLocal ? "Tarados Malibú" : partido.rival}
          <span className="text-chalk/40 text-sm mx-1.5 align-middle">vs</span>
          {partido.esLocal ? partido.rival : "Tarados Malibú"}
        </h1>
        <p className="text-chalk/60 text-sm">
          {formatFechaHora(partido.fecha)} · {partido.competicion}
          {partido.jornada !== null && ` · Jornada ${partido.jornada}`}
          {partido.lugar && ` · ${partido.lugar}`}
        </p>
        <p className="text-chalk/40 text-xs underline">
          Convocatoria: {formatHora(horaConvocatoria(partido.fecha))}
        </p>
        {totalPizza > 0 && (
          <p className="text-chalk/40 text-xs">
            🍕 {totalPizza} apuntados a la pizzería:{" "}
            {vanAPizza
              .map((p) => nombreMostrado(p.user) + (p.acompanantes > 0 ? ` (+${p.acompanantes})` : ""))
              .join(", ")}
          </p>
        )}
        {jugado && (
          <p className={`font-display text-3xl pt-2 ${colorResultado}`}>
            {partido.esLocal ? partido.golesFavor : partido.golesContra} - {partido.esLocal ? partido.golesContra : partido.golesFavor}
          </p>
        )}
        {partido.notas && <p className="text-chalk/60 text-sm pt-1">{partido.notas}</p>}
        {partido.fotoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={partido.fotoUrl} alt="Foto del partido" className="rounded-lg max-h-96 w-full object-cover mt-2" />
        )}
        {partido.jugadorEssenzal && (
          <p className="text-sm pt-1">
            🏆 Jugador Essenzal:{" "}
            <span className="text-amarillobrillante font-display">{nombreMostrado(partido.jugadorEssenzal)}</span>
            {partido.jugadorEssenzalMotivo && (
              <span className="text-chalk/50"> — {partido.jugadorEssenzalMotivo}</span>
            )}
          </p>
        )}
        {partido.jugadorVayaDia && (
          <p className="text-sm pt-1">
            🙈 ¡Vaya día!: <span className="text-chalk/60">{nombreMostrado(partido.jugadorVayaDia)}</span>
            {partido.jugadorVayaDiaMotivo && (
              <span className="text-chalk/50"> — {partido.jugadorVayaDiaMotivo}</span>
            )}
          </p>
        )}
        {jugado && !partido.cerrado && (
          <p className="text-chalk/40 text-xs pt-1">
            Resultado provisional: las estadísticas se actualizarán cuando el admin cierre la jornada.
          </p>
        )}
      </div>

      <PestanasPartido
        general={
          <>
      {historialRival.length > 0 && (
        <section className="card p-4 space-y-2">
          <h2 className="font-display text-base">Historial de enfrentamientos contra {partido.rival}</h2>
          <div className="space-y-1.5 text-sm">
            {historialRival.map((h) => {
              // Victoria/empate/derrota es siempre golesFavor vs golesContra,
              // sin importar si jugamos en casa o fuera (ver el mismo cálculo
              // en app/calendario/page.tsx).
              const resultado =
                h.golesFavor! > h.golesContra! ? "victoria" : h.golesFavor! < h.golesContra! ? "derrota" : "empate";
              const colorResultado =
                resultado === "victoria" ? "text-green-400" : resultado === "derrota" ? "text-coral" : "text-chalk/70";
              return (
                <EnlaceConCarga
                  key={h.id}
                  href={`/calendario/${h.id}`}
                  className="flex items-center justify-between gap-3 hover:underline"
                >
                  <span className="text-chalk/60">{formatFecha(h.fecha)}</span>
                  <span className={`font-display ${colorResultado}`}>
                    {h.esLocal ? h.golesFavor : h.golesContra} - {h.esLocal ? h.golesContra : h.golesFavor}
                  </span>
                </EnlaceConCarga>
              );
            })}
          </div>
        </section>
      )}

      {!noJuega && (
      <>
      {!partido.cerrado && (
      <section className="card p-4 space-y-3">
        <h2 className="font-display text-base">¿Vas?</h2>
        {!session ? (
          <p className="text-chalk/50 text-sm">Entra con Google para decir si vas a este partido.</p>
        ) : necesitaElegirRol ? (
          <p className="text-chalk/50 text-sm">
            Antes contesta en{" "}
            <Link href="/ajustes" className="underline">
              Ajustes
            </Link>{" "}
            si eres jugador.
          </p>
        ) : (
          <DisponibilidadSelector
            partidoId={partido.id}
            disponibilidadInicial={miDisponibilidad ?? "SIN_RESPONDER"}
            esAyuda={estado === "AYUDA"}
            pizzaInicial={miPizza}
          />
        )}

        <div className="pt-1 space-y-1.5 text-sm">
          {(["VOY", "DUDA", "NO_VOY", "SIN_RESPONDER"] as const).map((estado) => {
            const grupo = gruposDisponibilidad[estado];
            if (grupo.length === 0) return null;
            return (
              <p key={estado} className="text-chalk/60">
                <span className="text-chalk/40">
                  {ETIQUETA_GRUPO[estado]} ({grupo.length}):
                </span>{" "}
                {grupo.map((j) => nombreMostrado(j)).join(", ")}
              </p>
            );
          })}
          {ayudaPodriaIr.length > 0 && (
            <p className="text-chalk/60">
              <span className="text-chalk/40">Podría ir, ayuda ({ayudaPodriaIr.length}):</span>{" "}
              {ayudaPodriaIr.map((j) => nombreMostrado(j)).join(", ")}
            </p>
          )}
          {ayudaNoVan.length > 0 && (
            <p className="text-chalk/60">
              <span className="text-chalk/40">No van, ayuda ({ayudaNoVan.length}):</span>{" "}
              {ayudaNoVan.map((j) => nombreMostrado(j)).join(", ")}
            </p>
          )}
          {ayudaSinContestar.length > 0 && (
            <p className="text-chalk/40">
              Ayuda sin responder: {ayudaSinContestar.map((j) => nombreMostrado(j)).join(", ")}
            </p>
          )}
        </div>

        {esAdmin && (
          <CompartirWhatsapp
            partidoId={partido.id}
            rival={partido.rival}
            esLocal={partido.esLocal}
            fechaTexto={formatFechaHora(partido.fecha)}
            pendientes={pendientesWhatsapp}
          />
        )}
      </section>
      )}

      <section className="card p-4 space-y-3">
        <h2 className="font-display text-base">Convocatoria ({convocados.length})</h2>
        <ListaConvocados convocados={convocados} />
        {partido.cerrado && activosNoConvocados.length > 0 && (
          <p className="text-chalk/50 text-sm pt-2">
            <span className="text-chalk/40">No convocados ({activosNoConvocados.length}):</span>{" "}
            {activosNoConvocados.map((j) => nombreMostrado(j)).join(", ")}
          </p>
        )}
      </section>
      </>
      )}

      {puedeDeclararAsistencia && !partido.cerrado && (
        <section className="card p-4 space-y-2">
          <h2 className="font-display text-base">¿Vienes a verlo?</h2>
          <DeclararAsistencia
            partidoId={partido.id}
            declaradoInicial={miAsistencia?.declarado ?? false}
            pizzaInicial={miPizza}
          />
        </section>
      )}

      {partido.cerrado && asistentesConfirmados.length > 0 && (
        <section className="card p-4 space-y-2">
          <h2 className="font-display text-base">Vinieron a verlo</h2>
          <p className="text-chalk/70 text-sm">
            {asistentesConfirmados.map((a) => nombreMostrado(a.user)).join(", ")}
          </p>
        </section>
      )}

      {puedeVotar && !partido.cerrado && (
        <section className="card p-4 space-y-3">
          <h2 className="font-display text-base">Vota</h2>
          {new Date() < partido.fecha ? (
            <p className="text-chalk/50 text-sm">Podrás votar en cuanto empiece el partido.</p>
          ) : (
            <>
              <p className="text-chalk/50 text-xs">
                Entre los convocados y los socios confirmados como asistentes — se cuenta al cerrar la jornada. Puedes
                cambiar tu voto hasta entonces.
              </p>
              <VotarPremio
                partidoId={partido.id}
                tipo="ESSENZAL"
                etiqueta="🏆 Jugador Essenzal"
                candidatos={candidatosEssenzal}
                miVotoInicial={miVotoEssenzal}
              />
              <VotarPremio
                partidoId={partido.id}
                tipo="VAYA_DIA"
                etiqueta="🙈 ¡Vaya día!"
                candidatos={convocadosOpciones}
                miVotoInicial={miVotoVayaDia}
              />
            </>
          )}
        </section>
      )}
          </>
        }
        admin={
          esAdmin ? (
            <>
              <div>
                <EditarDatosPartido
                  partidoId={partido.id}
                  fechaInicial={toInputDatetimeLocal(partido.fecha)}
                  rivalInicial={partido.rival}
                  esLocalInicial={partido.esLocal}
                  competicionInicial={partido.competicion}
                  jornadaInicial={partido.jornada?.toString() ?? ""}
                  lugarInicial={partido.lugar ?? ""}
                />
              </div>

              {partido.recordatoriosEnviados.length > 0 && (
                <p className="text-chalk/40 text-xs">
                  📧 Recordatorio de convocatoria enviado:{" "}
                  {partido.recordatoriosEnviados
                    .map((r) => `${formatFechaHora(r.enviadoEn)} (${r.destinatarios})`)
                    .join(", ")}
                </p>
              )}

              <section className="card p-4 space-y-2">
                <h2 className="font-display text-base">Resultado</h2>
                {partido.cerrado ? (
                  <SeccionEditable
                    resumen={
                      <p className="text-chalk/60 text-sm">
                        Jornada cerrada ✓
                        {jugado && (
                          <>
                            {" — "}
                            <span className={`font-display ${colorResultado}`}>
                              {partido.golesFavor} - {partido.golesContra}
                            </span>
                            {partido.golesPropiaPuerta > 0 && ` (${partido.golesPropiaPuerta} en propia)`}
                          </>
                        )}
                      </p>
                    }
                  >
                    <ResultadoEditor
                      partidoId={partido.id}
                      golesFavorInicial={partido.golesFavor}
                      golesContraInicial={partido.golesContra}
                      golesPropiaPuertaInicial={partido.golesPropiaPuerta}
                      notasIniciales={partido.notas}
                    />
                    <SubirFotoPartido partidoId={partido.id} fotoUrlInicial={partido.fotoUrl} />
                    <p className="text-chalk/40 text-xs">
                      Al cerrar la jornada, estos premios se rellenan solos con la votación de los convocados y los
                      socios confirmados como asistentes (en la pestaña "Socios" de Convocatoria) — usa esto para
                      desempatar o si nadie ha votado.
                    </p>
                    <PremioPartidoSelector
                      partidoId={partido.id}
                      campoId="jugadorEssenzalId"
                      campoMotivo="jugadorEssenzalMotivo"
                      etiqueta="🏆 Jugador Essenzal"
                      convocados={convocadosOpciones}
                      valorInicial={partido.jugadorEssenzalId}
                      motivoInicial={partido.jugadorEssenzalMotivo}
                      votos={votosEssenzal}
                    />
                    <PremioPartidoSelector
                      partidoId={partido.id}
                      campoId="jugadorVayaDiaId"
                      campoMotivo="jugadorVayaDiaMotivo"
                      etiqueta="🙈 ¡Vaya día!"
                      convocados={convocadosOpciones}
                      valorInicial={partido.jugadorVayaDiaId}
                      motivoInicial={partido.jugadorVayaDiaMotivo}
                      votos={votosVayaDia}
                    />
                    <CerrarJornadaToggle partidoId={partido.id} cerradoInicial={partido.cerrado} />
                  </SeccionEditable>
                ) : (
                  <>
                    <ResultadoEditor
                      partidoId={partido.id}
                      golesFavorInicial={partido.golesFavor}
                      golesContraInicial={partido.golesContra}
                      golesPropiaPuertaInicial={partido.golesPropiaPuerta}
                      notasIniciales={partido.notas}
                    />
                    <SubirFotoPartido partidoId={partido.id} fotoUrlInicial={partido.fotoUrl} />
                    <p className="text-chalk/40 text-xs">
                      Al cerrar la jornada, estos premios se rellenan solos con la votación de los convocados y los
                      socios confirmados como asistentes (en la pestaña "Socios" de Convocatoria) — usa esto para
                      desempatar o si nadie ha votado.
                    </p>
                    <PremioPartidoSelector
                      partidoId={partido.id}
                      campoId="jugadorEssenzalId"
                      campoMotivo="jugadorEssenzalMotivo"
                      etiqueta="🏆 Jugador Essenzal"
                      convocados={convocadosOpciones}
                      valorInicial={partido.jugadorEssenzalId}
                      motivoInicial={partido.jugadorEssenzalMotivo}
                      votos={votosEssenzal}
                    />
                    <PremioPartidoSelector
                      partidoId={partido.id}
                      campoId="jugadorVayaDiaId"
                      campoMotivo="jugadorVayaDiaMotivo"
                      etiqueta="🙈 ¡Vaya día!"
                      convocados={convocadosOpciones}
                      valorInicial={partido.jugadorVayaDiaId}
                      motivoInicial={partido.jugadorVayaDiaMotivo}
                      votos={votosVayaDia}
                    />
                    <CerrarJornadaToggle partidoId={partido.id} cerradoInicial={partido.cerrado} />
                  </>
                )}
              </section>

              <section className="card p-4 space-y-3">
                <h2 className="font-display text-base">Convocatoria</h2>
                {partido.cerrado ? (
                  <SeccionEditable
                    resumen={
                      <>
                        <ListaConvocados convocados={convocados} />
                        {activosNoConvocados.length > 0 && (
                          <p className="text-chalk/50 text-sm pt-2">
                            <span className="text-chalk/40">No convocados ({activosNoConvocados.length}):</span>{" "}
                            {activosNoConvocados.map((j) => nombreMostrado(j)).join(", ")}
                          </p>
                        )}
                      </>
                    }
                  >
                    <ConvocatoriaTabs
                      partidoId={partido.id}
                      jugadores={jugadores}
                      convocatoriaInicial={convocatoriaInicial}
                      socios={candidatosAsistencia}
                      asistenciaInicial={asistenciaInicial}
                    />
                  </SeccionEditable>
                ) : (
                  <ConvocatoriaTabs
                    partidoId={partido.id}
                    jugadores={jugadores}
                    convocatoriaInicial={convocatoriaInicial}
                    socios={candidatosAsistencia}
                    asistenciaInicial={asistenciaInicial}
                  />
                )}
              </section>

              {!partido.cerrado && (
                <SeccionDesplegable titulo="Actividad" abiertoInicial={false}>
                  {partido.eventos.length === 0 ? (
                    <p className="text-chalk/50 text-sm">Todavía no ha pasado nada.</p>
                  ) : (
                    <div className="space-y-1 text-sm">
                      {partido.eventos.map((e) => (
                        <p key={e.id} className="text-chalk/60">
                          <span className="text-chalk/40">{formatFechaHora(e.fecha)}</span> — {e.texto}
                        </p>
                      ))}
                    </div>
                  )}
                </SeccionDesplegable>
              )}
            </>
          ) : undefined
        }
      />
    </div>
  );
}
