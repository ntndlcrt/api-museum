// app/api/objects/[slug]/route.js
import { NextResponse } from "next/server";
import { getObjectBySlug } from "@/libs/objects";
import { headers } from "next/headers";
import { corsMiddleware } from "@/libs/cors";

async function handler(request, { params }) {
  try {
    // ⚠️ Next 15 : params ET headers() sont async, il faut les await tous les deux.
    const { slug } = await params;

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid slug" },
        { status: 400 },
      );
    }

    const headersList = await headers();
    const host = headersList.get("host") || "localhost:3000";
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const fullHost = `${protocol}://${host}`;

    const object = await getObjectBySlug(slug, fullHost);
    if (!object) {
      return NextResponse.json({ error: "Object not found" }, { status: 404 });
    }

    return NextResponse.json(object, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Failed to fetch object:", error);
    return NextResponse.json(
      { error: "Failed to fetch object" },
      { status: 500 },
    );
  }
}

export const GET = corsMiddleware(handler);
