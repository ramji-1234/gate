import { NextRequest, NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { fetchLogRows } from "../query";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { harareToday } from "@/lib/time";

function reasonLabel(reason: string | null): string {
  if (!reason) return "";
  return REASON_LABELS[reason as GateReason] ?? reason;
}

export async function GET(request: NextRequest) {
  const { profile } = await requireProfile();
  if (profile.role !== "manager") {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") || harareToday();
  const to = searchParams.get("to") || harareToday();
  const q = searchParams.get("q") || "";

  const rows = await fetchLogRows(profile.estate_id, from, to, q);

  const csv = toCsv(
    ["Date and time (Harare)", "Result", "Reason", "Visitor", "House", "Plate", "Code", "Guard"],
    rows.map((row) => [
      new Date(row.time_in).toLocaleString("en-GB", { timeZone: "Africa/Harare" }),
      row.result,
      reasonLabel(row.reason),
      row.pass?.visitor_name ?? "",
      row.pass?.house?.label ?? "",
      row.pass?.vehicle_plate ?? "",
      row.pass?.code ?? "",
      row.guard?.full_name ?? "",
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="guardu-log-${from}-to-${to}.csv"`,
    },
  });
}
