import { WEEKDAY_NAMES, formatHarareDate } from "@/lib/time";

type PassForMessage = {
  code: string;
  visitor_name: string;
  pass_type: "one_visit" | "recurring";
  valid_from: string;
  valid_until: string;
  arrival_time_start: string;
  arrival_time_end: string;
  recurring_days: number[] | null;
};

function formatTime(time: string): string {
  return time.slice(0, 5);
}

export function buildPassMessage(
  pass: PassForMessage,
  estateName: string,
  houseLabel: string,
  residentName: string,
): string {
  const window = `${formatTime(pass.arrival_time_start)} to ${formatTime(pass.arrival_time_end)}`;

  let when: string;
  if (pass.pass_type === "one_visit") {
    when = `on ${formatHarareDate(pass.valid_from)}, between ${window}`;
  } else {
    const days = (pass.recurring_days ?? [])
      .slice()
      .sort((a, b) => a - b)
      .map((d) => WEEKDAY_NAMES[d])
      .join(", ");
    when = `every ${days}, between ${window}, from ${formatHarareDate(pass.valid_from)} to ${formatHarareDate(pass.valid_until)}`;
  }

  return (
    `Hi ${pass.visitor_name}, here is your visitor access code for ${estateName}: ${pass.code}\n\n` +
    `Please show this code to the guard at the gate, ${when}.\n\n` +
    `Visiting: ${houseLabel} (${residentName})`
  );
}

export function buildWhatsAppLink(phoneE164: string, message: string): string {
  const phoneDigits = phoneE164.replace("+", "");
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}
