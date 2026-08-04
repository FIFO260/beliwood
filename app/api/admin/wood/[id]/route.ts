import { NextRequest, NextResponse } from "next/server";
import { getWoodProductById, updateWoodProduct, deleteWoodProduct } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validateWoodInput } from "@/lib/adminValidation";
import { deleteUploadedImage } from "@/lib/uploads";

export async function PUT(req: NextRequest, ctx: RouteContext<"/api/admin/wood/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseInt(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Neplatné id" }, { status: 400 });
  }

  const body = await req.json();
  const validationError = validateWoodInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const existing = await getWoodProductById(numId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await updateWoodProduct(numId, {
    species: body.species,
    label: (body.label as string).trim(),
    thickness: body.thickness,
    width: body.width,
    length: body.length,
    moisture: body.moisture,
    state: body.state,
    surface: body.surface,
    category: body.category,
    price: body.price,
    inStock: body.inStock,
    naturalEdge: body.naturalEdge,
    img: body.img ?? "",
    description: body.description ?? "",
  });

  if (existing.img && updated && existing.img !== updated.img) {
    await deleteUploadedImage(existing.img);
  }

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/wood/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseInt(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Neplatné id" }, { status: 400 });
  }

  const deleted = await deleteWoodProduct(numId);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await deleteUploadedImage(deleted.img);

  return NextResponse.json({ ok: true });
}
