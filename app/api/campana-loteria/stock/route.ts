import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Solo el admin cambia cuántas participaciones tenemos en total.
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const { cantidad } = (await req.json()) as { cantidad: number };
  if (typeof cantidad !== "number" || cantidad < 0) {
    return NextResponse.json({ error: "Cantidad no válida." }, { status: 400 });
  }
  const totalParticipaciones = Math.trunc(cantidad);

  await prisma.campanaSocios.upsert({
    where: { id: "actual" },
    update: { totalParticipaciones },
    create: { id: "actual", totalParticipaciones },
  });

  return NextResponse.json({ ok: true });
}
