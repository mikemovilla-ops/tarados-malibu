import { prisma } from "@/lib/prisma";

export type EstadoCampanas = {
  precio: number;
  precioLoteria: number;
  publicada: boolean;
  totalNeceseres: number;
  totalParticipaciones: number;
};

// Precios, existencias y visibilidad actuales de las dos campañas — fila
// única "actual" (igual que Anuncio), se crea sola la primera vez que
// hace falta leerla. `publicada` decide si las ve todo el equipo o solo
// el admin (ver app/campana-socios/page.tsx), compartida por las dos.
export async function getCampanas(): Promise<EstadoCampanas> {
  const campana = await prisma.campanaSocios.upsert({
    where: { id: "actual" },
    update: {},
    create: { id: "actual" },
  });
  return {
    precio: campana.precio,
    precioLoteria: campana.precioLoteria,
    publicada: campana.publicada,
    totalNeceseres: campana.totalNeceseres,
    totalParticipaciones: campana.totalParticipaciones,
  };
}
