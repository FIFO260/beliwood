import { NextRequest, NextResponse } from "next/server";
import { getPortfolioItems, addPortfolioItem } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validatePortfolioInput } from "@/lib/adminValidation";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getPortfolioItems());
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();

  const validationError = validatePortfolioInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const created = await addPortfolioItem({
    name: (body.name as string).trim(),
    category: (body.category as string).trim(),
    woodSpecies: (body.woodSpecies as string).trim(),
    year: body.year,
    description: body.description ?? "",
    img: body.img ?? "",
    featured: body.featured ?? false,
  });
  return NextResponse.json(created, { status: 201 });
}
