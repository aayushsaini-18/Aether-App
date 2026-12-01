export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const zStr = url.searchParams.get("z") ?? "";
    const xStr = url.searchParams.get("x") ?? "";
    const yStr = url.searchParams.get("y") ?? "";

    if (!/^\d+$/.test(zStr) || !/^\d+$/.test(xStr) || !/^\d+$/.test(yStr)) {
      return new Response(JSON.stringify({ error: "Invalid tile coordinates." }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const z = Number.parseInt(zStr, 10);
    const x = Number.parseInt(xStr, 10);
    const y = Number.parseInt(yStr, 10);

    if (z < 0 || z > 19) {
      return new Response(JSON.stringify({ error: "Zoom level out of range." }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const maxTileIndex = 2 ** z;
    if (x < 0 || x >= maxTileIndex || y < 0 || y >= maxTileIndex) {
      return new Response(JSON.stringify({ error: "Tile coordinates out of bounds." }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const mapApiKey = (
      process.env.MAP_API_KEY ||
      process.env.CARTO_API_KEY ||
      process.env.CARTO_MAP_API_KEY ||
      ""
    ).trim();

    if (!mapApiKey) {
      return new Response(JSON.stringify({ error: "MAP_API_KEY is not configured." }), {
        status: 503,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const requestedStyle = url.searchParams.get("style") ?? "dark_all";
    const allowedStyles: Record<string, string> = {
      dark_all: "dark_all",
      voyager: "voyager",
    };
    const style = allowedStyles[requestedStyle] || "dark_all";
    const retinaSuffix = url.searchParams.get("r") === "@2x" ? "@2x" : "";

    const upstreamUrl = new URL(
      `https://basemaps.cartocdn.com/rastertiles/${style}/${z}/${x}/${y}${retinaSuffix}.png`
    );
    upstreamUrl.searchParams.set("key", mapApiKey);

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      headers: {
        "User-Agent": "aistudio-build",
        Accept: "image/png,image/*;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!upstreamRes.ok) {
      return new Response(JSON.stringify({ error: "Upstream map tile service returned an error." }), {
        status: upstreamRes.status === 401 || upstreamRes.status === 403 ? 503 : 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const contentType = upstreamRes.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return new Response(JSON.stringify({ error: "Unexpected response from map tile service." }), {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const tileBytes = await upstreamRes.arrayBuffer();
    return new Response(tileBytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, s-maxage=86400, max-age=3600",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "Unable to load map tile." }), {
      status: 502,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}
