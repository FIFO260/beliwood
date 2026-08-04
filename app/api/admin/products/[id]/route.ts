import { NextRequest, NextResponse } from "next/server";
import { getProductById, updateProduct, deleteProduct } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validateProductInput } from "@/lib/adminValidation";
import { deleteUploadedImage } from "@/lib/uploads";

export async function PUT(req: NextRequest, ctx: RouteContext<"/api/admin/products/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseInt(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Neplatné id" }, { status: 400 });
  }

  const body = await req.json();
  const validationError = validateProductInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  // Najprv zisti starý obrázok — ak sa zmenil, po úspešnom update ho zmažeme.
  const existing = await getProductById(numId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await updateProduct(numId, {
    sku: (body.sku as string).trim().toUpperCase(),
    name: (body.name as string).trim(),
    price: body.price,
    category: body.category,
    img: body.img ?? "",
    description: body.description ?? "",
    material: (body.material as string).trim(),
    dimensions: (body.dimensions as string).trim(),
  });

  if (existing.img && updated && existing.img !== updated.img) {
    await deleteUploadedImage(existing.img);
  }

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/products/[id]">) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseInt(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Neplatné id" }, { status: 400 });
  }

  const deleted = await deleteProduct(numId);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Zmaž aj priradený obrázok, nech nezostane "osirotený" na disku/v Blobe.
  await deleteUploadedImage(deleted.img);

  return NextResponse.json({ ok: true });
}
