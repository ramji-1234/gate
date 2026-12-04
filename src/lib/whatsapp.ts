import { describeValidWindow, type PassWindow } from "@/lib/time";

type PassForMessage = PassWindow & {
  code: string;
  visitor_name: string;
};

export function buildPassMessage(
  pass: PassForMessage,
  estateName: string,
  houseLabel: string,
  residentName: string,
): string {
  return (
    `Hi ${pass.visitor_name}, here is your visitor access code for ${estateName}: ${pass.code}\n\n` +
    `Please show this code to the guard at the gate, ${describeValidWindow(pass)}.\n\n` +
    `Visiting: ${houseLabel} (${residentName})`
  );
}

export function buildExitCodeMessage(visitorName: string, code: string, estateName: string): string {
  return (
    `Hi ${visitorName}, here is your exit code for ${estateName}: ${code}\n\n` +
    `Please show this code to the guard at the gate when you're ready to leave.`
  );
}

export function buildWhatsAppLink(phoneE164: string, message: string): string {
  const phoneDigits = phoneE164.replace("+", "");
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}

// A WhatsApp "click to chat" link with no specific recipient - opens the
// chat picker so the person can forward the message to anyone, instead of
// prefilling a single contact's chat.
export function buildWhatsAppShareLink(message: string): string {
  return buildWhatsAppLink("", message);
}
