export function GET() {
  return Response.json(
    {
      serverAiEnabled: false,
      provider: "offline",
      model: "Smart Offline Engine",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
