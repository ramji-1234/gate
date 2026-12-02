// Attaches a one-shot toast message to a redirect URL. The destination
// page picks it up via <ToastFromQuery />, shows it, then cleans the URL.
export function withToast(path: string, type: "success" | "error", message: string): string {
  const params = new URLSearchParams();
  params.set("toast", message);
  params.set("toastType", type);
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${params.toString()}`;
}
