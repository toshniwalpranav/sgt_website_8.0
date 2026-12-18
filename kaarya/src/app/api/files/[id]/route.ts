import { eq } from "drizzle-orm";
import { db, files } from "@/db";
import { currentUser } from "@/lib/session";

// Downloads a story or task file. Everyone signed in can download; nobody else can.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me) return new Response("Sign in to download this file.", { status: 401 });
  const { id } = await params;
  const [f] = await db.select().from(files).where(eq(files.id, Number(id)));
  if (!f) return new Response("File not found.", { status: 404 });
  const inline = new URL(req.url).searchParams.get("view") === "1" && /^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(f.mime);
  const safe = f.name.replace(/[^\w.\- ]+/g, "_");
  return new Response(Buffer.from(f.data, "base64"), {
    headers: {
      "Content-Type": f.mime || "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      "Content-Length": String(f.size),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
