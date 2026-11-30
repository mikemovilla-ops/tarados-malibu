import { prisma } from "@/lib/prisma";

// Precio actual de la cuota de socio de la campaña de captación — fila
// única "actual" (igual que Anuncio), se crea sola la primera vez que
// hace falta leerla.
export async function getPrecioCampanaSocios(): Promise<number> {
  const campana = await prisma.campanaSocios.upsert({
    where: { id: "actual" },
    update: {},
    create: { id: "actual", precio: 0 },
  });
  return campana.precio;
}
