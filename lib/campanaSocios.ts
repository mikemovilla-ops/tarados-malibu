import { prisma } from "@/lib/prisma";

export type EstadoCampanaSocios = { precio: number; publicada: boolean };

// Precio y visibilidad actuales de la campaña de captación — fila única
// "actual" (igual que Anuncio), se crea sola la primera vez que hace
// falta leerla. `publicada` decide si la ve todo el equipo o solo el
// admin (ver app/campana-socios/page.tsx).
export async function getCampanaSocios(): Promise<EstadoCampanaSocios> {
  const campana = await prisma.campanaSocios.upsert({
    where: { id: "actual" },
    update: {},
    create: { id: "actual", precio: 0, publicada: false },
  });
  return { precio: campana.precio, publicada: campana.publicada };
}
