import { NextRequest, NextResponse } from "next/server";
import { getProducts, addProduct } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validateProductInput } from "@/lib/adminValidation";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getProducts());
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();

  // Server-side validácia — frontend validuje to isté, ale API tomu
  // nesmie len slepo dôverovať (pozri lib/adminValidation.ts).
  const validationError = validateProductInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  // Postgres sám vygeneruje "id" (serial) — už ho nepočítame ručne v JS.
  const created = await addProduct({
    sku: (body.sku as string).trim().toUpperCase(),
    name: (body.name as string).trim(),
    price: body.price,
    category: body.category,
    img: body.img ?? "",
    description: body.description ?? "",
    material: (body.material as string).trim(),
    dimensions: (body.dimensions as string).trim(),
  });
  return NextResponse.json(created, { status: 201 });
}
