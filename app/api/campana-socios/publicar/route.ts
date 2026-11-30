import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Solo el admin publica (o vuelve a ocultar) las campañas para todo el
// equipo — un simple cambio en la base de datos, sin desplegar nada.
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const { publicada } = (await req.json()) as { publicada: boolean };

  await prisma.campanaSocios.upsert({
    where: { id: "actual" },
    update: { publicada },
    create: { id: "actual", precio: 0, publicada },
  });

  return NextResponse.json({ ok: true });
}
