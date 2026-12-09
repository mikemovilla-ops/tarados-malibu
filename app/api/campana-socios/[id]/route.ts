import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registrarEventoCampana } from "@/lib/eventos";

// El padrino de la fila puede corregir el nombre/fecha y marcar las tres
// casillas de su propia fila (pagado al padrino, padrino pagado al admin,
// regalo recibido) — se confía en que sabe lo que ha pasado con su propio
// apadrinado. Reasignar a otro padrino sigue siendo solo del admin.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const fila = await prisma.socioApadrinado.findUnique({ where: { id: params.id } });
  if (!fila) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const esAdmin = !!session.user.isAdmin;
  const esPadrino = fila.padrinoId === session.user.id;
  if (!esAdmin && !esPadrino) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = (await req.json()) as {
    nombre?: string;
    fechaAlta?: string;
    pagadoAlPadrino?: boolean;
    padrinoHaPagado?: boolean;
    regaloRecibido?: boolean;
    padrinoId?: string;
  };

  const data: Record<string, unknown> = {};
  if (body.nombre !== undefined) data.nombre = body.nombre.trim();
  if (body.fechaAlta !== undefined) data.fechaAlta = new Date(body.fechaAlta);
  if (body.pagadoAlPadrino !== undefined) data.pagadoAlPadrino = body.pagadoAlPadrino;
  if (body.padrinoHaPagado !== undefined) data.padrinoHaPagado = body.padrinoHaPagado;
  if (body.regaloRecibido !== undefined) data.regaloRecibido = body.regaloRecibido;
  // Reasignar a otro padrino sí que sigue siendo solo del admin.
  if (esAdmin && body.padrinoId !== undefined) data.padrinoId = body.padrinoId;

  const actualizado = await prisma.socioApadrinado.update({ where: { id: params.id }, data });

  if (data.pagadoAlPadrino !== undefined) {
    await registrarEventoCampana(
      data.pagadoAlPadrino ? `${fila.nombre} ha pagado a su padrino` : `${fila.nombre} ya no consta como pagado al padrino`
    );
  }
  if (data.padrinoHaPagado !== undefined) {
    await registrarEventoCampana(
      data.padrinoHaPagado
        ? `El padrino de ${fila.nombre} le ha pagado al admin`
        : `El padrino de ${fila.nombre} ya no consta como pagado al admin`
    );
  }
  if (data.regaloRecibido !== undefined) {
    await registrarEventoCampana(
      data.regaloRecibido ? `${fila.nombre} ha recibido el regalo` : `${fila.nombre} ya no consta con el regalo recibido`
    );
  }

  return NextResponse.json({ ok: true, fila: actualizado });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const fila = await prisma.socioApadrinado.findUnique({ where: { id: params.id } });
  if (!fila) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const esAdmin = !!session.user.isAdmin;
  if (!esAdmin && fila.padrinoId !== session.user.id) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  await prisma.socioApadrinado.delete({ where: { id: params.id } });

  await registrarEventoCampana(`Se ha borrado a ${fila.nombre} de la lista de apadrinados`);

  return NextResponse.json({ ok: true });
}
