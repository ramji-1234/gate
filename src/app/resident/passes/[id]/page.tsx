import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatHarareDate, WEEKDAY_NAMES } from "@/lib/time";
import { buildPassMessage, buildWhatsAppLink } from "@/lib/whatsapp";

export default async function PassCreatedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile, estateName } = await requireProfile();

  if (profile.role !== "resident") {
    redirect(`/${profile.role}`);
  }

  const supabase = await createClient();
  const { data: pass } = await supabase
    .from("visitor_passes")
    .select(
      "id, code, visitor_name, visitor_phone, vehicle_plate, pass_type, valid_from, valid_until, arrival_time_start, arrival_time_end, recurring_days, house:houses(label)",
    )
    .eq("id", id)
    .single();

  if (!pass) {
    notFound();
  }

  const house = Array.isArray(pass.house) ? pass.house[0] : pass.house;
  const houseLabel = house?.label ?? "";

  const qrDataUrl = await QRCode.toDataURL(pass.code, { margin: 1, width: 240 });

  const message = buildPassMessage(
    {
      code: pass.code,
      visitor_name: pass.visitor_name,
      pass_type: pass.pass_type as "one_visit" | "recurring",
      valid_from: pass.valid_from,
      valid_until: pass.valid_until,
      arrival_time_start: pass.arrival_time_start,
      arrival_time_end: pass.arrival_time_end,
      recurring_days: pass.recurring_days,
    },
    estateName,
    houseLabel,
    profile.full_name,
  );
  const whatsappLink = buildWhatsAppLink(pass.visitor_phone, message);

  return (
    <main className="flex flex-1 flex-col bg-bg">
      <header className="bg-navy px-6 py-5 text-white">
        <h1 className="text-xl font-bold">Pass created</h1>
        <p className="text-sm text-white/70">For {pass.visitor_name}</p>
      </header>

      <div className="flex flex-1 flex-col items-center gap-6 px-6 py-8">
        <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-navy/60">Access code</p>
          <p className="font-mono text-5xl font-bold tracking-[0.2em] text-navy">{pass.code}</p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrDataUrl} alt={`QR code for ${pass.code}`} width={180} height={180} />

          <div className="w-full border-t border-navy/10 pt-4 text-left text-sm text-navy/80">
            <p>
              <span className="font-semibold text-navy">Visitor:</span> {pass.visitor_name}
            </p>
            <p>
              <span className="font-semibold text-navy">Phone:</span> {pass.visitor_phone}
            </p>
            {pass.vehicle_plate ? (
              <p>
                <span className="font-semibold text-navy">Plate:</span> {pass.vehicle_plate}
              </p>
            ) : null}
            <p>
              <span className="font-semibold text-navy">House:</span> {houseLabel}
            </p>
            {pass.pass_type === "one_visit" ? (
              <p>
                <span className="font-semibold text-navy">Date:</span> {formatHarareDate(pass.valid_from)}
              </p>
            ) : (
              <>
                <p>
                  <span className="font-semibold text-navy">Days:</span>{" "}
                  {(pass.recurring_days ?? [])
                    .slice()
                    .sort((a: number, b: number) => a - b)
                    .map((d: number) => WEEKDAY_NAMES[d])
                    .join(", ")}
                </p>
                <p>
                  <span className="font-semibold text-navy">From:</span> {formatHarareDate(pass.valid_from)}{" "}
                  <span className="font-semibold text-navy">to</span> {formatHarareDate(pass.valid_until)}
                </p>
              </>
            )}
            <p>
              <span className="font-semibold text-navy">Arrival window:</span>{" "}
              {pass.arrival_time_start.slice(0, 5)} to {pass.arrival_time_end.slice(0, 5)}
            </p>
          </div>
        </div>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-14 w-full max-w-sm items-center justify-center rounded-xl bg-success text-lg font-semibold text-white active:bg-success/80"
        >
          Send on WhatsApp
        </a>

        <Link
          href="/resident"
          className="flex h-14 w-full max-w-sm items-center justify-center rounded-xl border border-navy/20 text-lg font-semibold text-navy"
        >
          Done
        </Link>
      </div>
    </main>
  );
}
