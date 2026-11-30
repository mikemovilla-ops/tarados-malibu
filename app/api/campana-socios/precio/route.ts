import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Solo el admin cambia el precio de la campaña — las filas ya creadas
// guardan el precio que tenían en su momento, así que esto no les afecta.
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const { precio } = (await req.json()) as { precio: number };
  if (typeof precio !== "number" || precio < 0) {
    return NextResponse.json({ error: "Precio no válido." }, { status: 400 });
  }

  await prisma.campanaSocios.upsert({
    where: { id: "actual" },
    update: { precio },
    create: { id: "actual", precio },
  });

  return NextResponse.json({ ok: true });
}
