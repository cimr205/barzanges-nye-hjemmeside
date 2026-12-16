import { connection } from "next/server";
import { getDb } from "@/lib/db";

// Bruges af Railway til at tjekke at appen og databasen svarer.
export async function GET() {
  await connection();
  try {
    const db = await getDb();
    await db.query("select 1");
    return Response.json({ ok: true });
  } catch (e) {
    console.error("health: database svarer ikke", e);
    return Response.json({ ok: false }, { status: 503 });
  }
}
