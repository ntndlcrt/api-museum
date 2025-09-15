import { NextResponse } from "next/server";
import { getObjectBySlug } from "@/libs/objects";
import { headers } from "next/headers";
import { corsMiddleware } from "@/libs/cors";

async function handler(request, { params }) {
  const { slug } = params;
  try {
    const headersList = headers();
    const host = headersList.get("host") || "localhost:3000";
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const fullHost = `${protocol}://${host}`;

    const object = await getObjectBySlug(slug, fullHost);
    if (!object) {
      return NextResponse.json({ error: "Object not found" }, { status: 404 });
    }
    return NextResponse.json(object);
  } catch (error) {
    console.error("Failed to fetch object:", error);
    return NextResponse.json(
      { error: "Failed to fetch object" },
      { status: 500 }
    );
  }
}

export const GET = corsMiddleware(handler);
