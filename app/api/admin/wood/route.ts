import { NextRequest, NextResponse } from "next/server";
import { getWoodProducts, addWoodProduct } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validateWoodInput } from "@/lib/adminValidation";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getWoodProducts());
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();

  const validationError = validateWoodInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const created = await addWoodProduct({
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
  return NextResponse.json(created, { status: 201 });
}
