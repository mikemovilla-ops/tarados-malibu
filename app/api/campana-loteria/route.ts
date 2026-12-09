import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCampanas } from "@/lib/campanaSocios";
import { registrarEventoCampana } from "@/lib/eventos";
import { nombreMostrado } from "@/lib/jugadores";

// Cualquier jugador o socio puede apuntar a quién le ha comprado
// participaciones — normalmente a sí mismo; solo el admin puede apuntarlo
// a nombre de otro (p.ej. si se lo han dicho en persona), eligiendo el
// vendedor de verdad.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const usuario = await prisma.user.findUnique({ where: { id: session.user.id }, select: { rol: true } });
  if (!usuario || usuario.rol === "NO_JUGADOR") {
    return NextResponse.json({ error: "Todavía no puedes vender participaciones — pídele al admin que te clasifique." }, { status: 403 });
  }

  const { nombre, cantidad, vendedorId } = (await req.json()) as {
    nombre: string;
    cantidad?: number;
    vendedorId?: string;
  };
  if (!nombre?.trim()) {
    return NextResponse.json({ error: "Falta el nombre." }, { status: 400 });
  }
  const cantidadFinal = Math.max(1, Math.trunc(cantidad ?? 1));

  const esAdmin = !!session.user.isAdmin;
  const vendedorFinal = esAdmin && vendedorId ? vendedorId : session.user.id;

  const { precioLoteria } = await getCampanas();

  const fila = await prisma.participacionLoteria.create({
    data: { nombre: nombre.trim(), vendedorId: vendedorFinal, cantidad: cantidadFinal, precio: precioLoteria },
  });

  // El nombre que sale en el registro es el del vendedor de verdad, no
  // necesariamente quien ha rellenado el formulario (el admin puede
  // apuntarlo a nombre de otro).
  const vendedor = await prisma.user.findUnique({
    where: { id: vendedorFinal },
    select: { name: true, apodo: true },
  });
  await registrarEventoCampana(
    `${vendedor ? nombreMostrado(vendedor) : "Alguien"} ha vendido ${cantidadFinal} participación(es) a ${nombre.trim()}`
  );

  return NextResponse.json({ ok: true, fila });
}
