import { NextRequest, NextResponse } from "next/server";
import { getPortfolioItemById, updatePortfolioItem, deletePortfolioItem } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validatePortfolioInput } from "@/lib/adminValidation";
import { deleteUploadedImage } from "@/lib/uploads";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const numId = parseInt(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Neplatné id" }, { status: 400 });
  }

  const body = await req.json();
  const validationError = validatePortfolioInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const existing = await getPortfolioItemById(numId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await updatePortfolioItem(numId, {
    name: (body.name as string).trim(),
    category: (body.category as string).trim(),
    woodSpecies: (body.woodSpecies as string).trim(),
    year: body.year,
    description: body.description ?? "",
    img: body.img ?? "",
    featured: body.featured ?? false,
  });

  if (existing.img && updated && existing.img !== updated.img) {
    await deleteUploadedImage(existing.img);
  }

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const numId = parseInt(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Neplatné id" }, { status: 400 });
  }

  const deleted = await deletePortfolioItem(numId);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await deleteUploadedImage(deleted.img);

  return NextResponse.json({ ok: true });
}
