import { NextRequest, NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { fetchLogRows } from "../query";
import { REASON_LABELS, type GateReason } from "@/lib/gate-check";
import { formatHarareDateTime, harareToday } from "@/lib/time";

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
  const resultParam = searchParams.get("result");
  const result = resultParam === "allowed" || resultParam === "denied" ? resultParam : undefined;
  const exitParam = searchParams.get("exit");
  const exitStatus = exitParam === "inside" || exitParam === "exited" ? exitParam : undefined;

  const rows = await fetchLogRows(profile.estate_id, from, to, q, result, exitStatus);

  const csv = toCsv(
    ["Date and time (Harare)", "Result", "Reason", "Visitor", "Visitor phone", "House", "Plate", "Code", "Guard", "Exit"],
    rows.map((row) => [
      formatHarareDateTime(row.time_in),
      row.result,
      reasonLabel(row.reason),
      row.pass?.visitor_name ?? row.visitor_name ?? "",
      row.pass?.visitor_phone ?? row.visitor_phone ?? "",
      row.pass?.house?.label ?? row.house?.label ?? "",
      row.pass?.vehicle_plate ?? row.vehicle_plate ?? "",
      row.pass?.code ?? "",
      row.guard?.full_name ?? "",
      row.result !== "allowed" || !row.pass
        ? ""
        : row.exit_confirmed_at
          ? `Departed ${formatHarareDateTime(row.exit_confirmed_at)}`
          : "Still inside",
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vaultex-log-${from}-to-${to}.csv"`,
    },
  });
}
