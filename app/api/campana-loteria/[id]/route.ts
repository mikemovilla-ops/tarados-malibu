import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registrarEventoCampana } from "@/lib/eventos";

// El vendedor de la fila puede corregir el nombre/fecha/cantidad y marcar
// las tres casillas de su propia fila (pagado al vendedor, vendedor
// pagado al admin, participación entregada) — se confía en que sabe lo
// que ha pasado con su propia venta. Reasignar a otro vendedor sigue
// siendo solo del admin.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const fila = await prisma.participacionLoteria.findUnique({ where: { id: params.id } });
  if (!fila) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const esAdmin = !!session.user.isAdmin;
  const esVendedor = fila.vendedorId === session.user.id;
  if (!esAdmin && !esVendedor) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = (await req.json()) as {
    nombre?: string;
    fechaVenta?: string;
    cantidad?: number;
    pagadoAlVendedor?: boolean;
    vendedorHaPagado?: boolean;
    entregada?: boolean;
    vendedorId?: string;
  };

  const data: Record<string, unknown> = {};
  if (body.nombre !== undefined) data.nombre = body.nombre.trim();
  if (body.fechaVenta !== undefined) data.fechaVenta = new Date(body.fechaVenta);
  if (body.cantidad !== undefined) data.cantidad = Math.max(1, Math.trunc(body.cantidad));
  if (body.pagadoAlVendedor !== undefined) data.pagadoAlVendedor = body.pagadoAlVendedor;
  if (body.vendedorHaPagado !== undefined) data.vendedorHaPagado = body.vendedorHaPagado;
  if (body.entregada !== undefined) data.entregada = body.entregada;
  // Reasignar a otro vendedor sí que sigue siendo solo del admin.
  if (esAdmin && body.vendedorId !== undefined) data.vendedorId = body.vendedorId;

  const actualizado = await prisma.participacionLoteria.update({ where: { id: params.id }, data });

  if (data.pagadoAlVendedor !== undefined) {
    await registrarEventoCampana(
      data.pagadoAlVendedor ? `${fila.nombre} ha pagado a su vendedor` : `${fila.nombre} ya no consta como pagado al vendedor`
    );
  }
  if (data.vendedorHaPagado !== undefined) {
    await registrarEventoCampana(
      data.vendedorHaPagado
        ? `El vendedor de ${fila.nombre} le ha pagado al admin`
        : `El vendedor de ${fila.nombre} ya no consta como pagado al admin`
    );
  }
  if (data.entregada !== undefined) {
    await registrarEventoCampana(
      data.entregada ? `Se le ha entregado la participación a ${fila.nombre}` : `${fila.nombre} ya no consta con la participación entregada`
    );
  }

  return NextResponse.json({ ok: true, fila: actualizado });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const fila = await prisma.participacionLoteria.findUnique({ where: { id: params.id } });
  if (!fila) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const esAdmin = !!session.user.isAdmin;
  if (!esAdmin && fila.vendedorId !== session.user.id) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  await prisma.participacionLoteria.delete({ where: { id: params.id } });

  await registrarEventoCampana(`Se ha borrado la venta de participaciones a ${fila.nombre}`);

  return NextResponse.json({ ok: true });
}
