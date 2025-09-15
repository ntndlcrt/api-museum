// app/api/objects/route.js
import { NextResponse } from "next/server";
import { getAllObjects } from "@/libs/objects";
import { headers } from "next/headers";
import { corsMiddleware } from "@/libs/cors";

async function handler(request) {
  try {
    const headersList = headers();
    const host = headersList.get("host") || "localhost:3000";
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const fullHost = `${protocol}://${host}`;

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const options = {
      page: parseInt(searchParams.get("page")) || 1,
      limit: parseInt(searchParams.get("limit")) || 50,
      search: searchParams.get("search") || "",
      artist: searchParams.get("artist") || "",
      type: searchParams.get("type") || "",
    };

    const result = await getAllObjects(fullHost, options);
    return NextResponse.json(result);
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch objects", details: error.message },
      { status: 500 }
    );
  }
}

export const GET = corsMiddleware(handler);
