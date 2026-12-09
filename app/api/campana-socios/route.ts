import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCampanas } from "@/lib/campanaSocios";
import { registrarEventoCampana } from "@/lib/eventos";
import { nombreMostrado } from "@/lib/jugadores";

// Cualquier jugador o socio puede apuntar a quién ha apadrinado —
// normalmente a sí mismo; solo el admin puede apuntarlo a nombre de otro
// (p.ej. si se lo han dicho en persona), eligiendo el padrino de verdad.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const usuario = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { rol: true, name: true, apodo: true },
  });
  if (!usuario || usuario.rol === "NO_JUGADOR") {
    return NextResponse.json({ error: "Todavía no puedes apadrinar — pídele al admin que te clasifique." }, { status: 403 });
  }

  const { nombre, padrinoId } = (await req.json()) as { nombre: string; padrinoId?: string };
  if (!nombre?.trim()) {
    return NextResponse.json({ error: "Falta el nombre." }, { status: 400 });
  }

  const esAdmin = !!session.user.isAdmin;
  const padrinoFinal = esAdmin && padrinoId ? padrinoId : session.user.id;

  const { precio } = await getCampanas();

  const fila = await prisma.socioApadrinado.create({
    data: { nombre: nombre.trim(), padrinoId: padrinoFinal, precio },
  });

  // El nombre que sale en el registro es el del padrino de verdad, no
  // necesariamente quien ha rellenado el formulario (el admin puede
  // apuntarlo a nombre de otro).
  const padrino = padrinoFinal === session.user.id ? usuario : await prisma.user.findUnique({ where: { id: padrinoFinal } });
  await registrarEventoCampana(`${padrino ? nombreMostrado(padrino) : "Alguien"} ha apadrinado a ${nombre.trim()}`);

  return NextResponse.json({ ok: true, fila });
}
