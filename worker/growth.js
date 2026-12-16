export async function growth(request, env, url) {
  const fail = (status) =>
    Response.json(
      { error: "Application unavailable. Please retry shortly." },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  if (
    request.method !== "GET" &&
    (request.method !== "POST" ||
      request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type") !== "application/json")
  )
    return fail(403);
  try {
    return await env.LOCAL_BUSINESS.fetch(
      new Request("https://local.internal/growth", {
        method: request.method,
        headers: {
          "X-Visitor-IP": request.headers.get("CF-Connecting-IP") || "unknown",
        },
        body: request.body,
        signal: AbortSignal.timeout(12000),
      }),
    );
  } catch {
    return fail(503);
  }
}
