// app/api/objects/route.js
import { NextResponse } from "next/server";
import { getAllObjects } from "@/libs/objects";
import { headers } from "next/headers";
import { corsMiddleware } from "@/libs/cors";

// Petit helper pour lire un entier borné depuis les query params.
function intParam(searchParams, key, { def, min, max }) {
  const raw = Number.parseInt(searchParams.get(key) ?? "", 10);
  const value = Number.isNaN(raw) ? def : raw;
  return Math.min(Math.max(value, min), max);
}

async function handler(request) {
  try {
    // ⚠️ Next 15 : headers() est async, il FAUT l'await (sinon .get() plante).
    const headersList = await headers();
    const host = headersList.get("host") || "localhost:3000";
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const fullHost = `${protocol}://${host}`;

    const { searchParams } = new URL(request.url);
    const options = {
      // page >= 1, limit borné à 100 pour éviter qu'un élève dump toute la base
      page: intParam(searchParams, "page", { def: 1, min: 1, max: 100000 }),
      limit: intParam(searchParams, "limit", { def: 50, min: 1, max: 100 }),
      search: (searchParams.get("search") || "").trim(),
      artist: (searchParams.get("artist") || "").trim(),
      type: (searchParams.get("type") || "").trim(),
    };

    const result = await getAllObjects(fullHost, options);

    return NextResponse.json(result, {
      headers: {
        // Les œuvres bougent rarement : on autorise un cache CDN + revalidation douce.
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch objects", details: error.message },
      { status: 500 },
    );
  }
}

export const GET = corsMiddleware(handler);
