import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Calendar, Car, ChevronLeft, Home, MessageCircle, Phone, User } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PassCodeChip } from "@/components/pass-code-chip";
import { LinkButton } from "@/components/link-button";
import { ShareQrButton } from "@/components/share-qr-button";
import { formatHarareDate, formatTime12h, WEEKDAY_NAMES } from "@/lib/time";
import { buildPassMessage, buildWhatsAppLink } from "@/lib/whatsapp";

function DetailRow({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-navy/40" aria-hidden="true" />
      <p className="text-sm text-navy/80">
        <span className="font-semibold text-navy">{label}:</span> {value}
      </p>
    </div>
  );
}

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
    .eq("resident_id", profile.id)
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
      <header className="bg-gradient-to-br from-navy to-[#0a2744] px-6 py-5 text-white">
        <div className="mx-auto flex w-full max-w-sm items-center gap-3">
          <Link
            href="/resident"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">Visitor pass</h1>
            <p className="text-sm text-white/70">For {pass.visitor_name}</p>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col items-center gap-4 px-6 py-6">
        <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-[20px] bg-white p-5 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-navy/60">Access code</p>
          <PassCodeChip code={pass.code} size="md" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt={`QR code for ${pass.code}`}
            width={130}
            height={130}
            className="rounded-[20px] border border-navy/10 p-2"
          />

          <div className="flex w-full flex-col gap-2 border-t border-navy/10 pt-4 text-left">
            <DetailRow icon={User} label="Visitor" value={pass.visitor_name} />
            <DetailRow icon={Phone} label="Phone" value={pass.visitor_phone} />
            {pass.vehicle_plate ? <DetailRow icon={Car} label="Plate" value={pass.vehicle_plate} /> : null}
            <DetailRow icon={Home} label="House" value={houseLabel} />
            {pass.pass_type === "one_visit" ? (
              <DetailRow icon={Calendar} label="Date" value={formatHarareDate(pass.valid_from)} />
            ) : (
              <>
                <DetailRow
                  icon={Calendar}
                  label="Days"
                  value={(pass.recurring_days ?? [])
                    .slice()
                    .sort((a: number, b: number) => a - b)
                    .map((d: number) => WEEKDAY_NAMES[d])
                    .join(", ")}
                />
                <DetailRow
                  icon={Calendar}
                  label="From / to"
                  value={`${formatHarareDate(pass.valid_from)} to ${formatHarareDate(pass.valid_until)}`}
                />
              </>
            )}
            <DetailRow
              icon={Calendar}
              label="Arrival window"
              value={`${formatTime12h(pass.arrival_time_start)} to ${formatTime12h(pass.arrival_time_end)}`}
            />
          </div>
        </div>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-[20px] bg-success text-lg font-semibold text-white active:bg-success/80"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          Send on WhatsApp
        </a>

        <p className="max-w-sm text-center text-xs text-navy/50">
          The WhatsApp message above only contains the code as text. To let the
          guard scan a QR code instead, share the QR image itself below.
        </p>

        <ShareQrButton qrDataUrl={qrDataUrl} visitorName={pass.visitor_name} code={pass.code} />

        <LinkButton href="/resident" variant="outline" size="lg" className="max-w-sm">
          Done
        </LinkButton>
      </div>
    </main>
  );
}
