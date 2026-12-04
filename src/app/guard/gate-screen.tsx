"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Camera, Check, CheckCircle2, ChevronLeft, Delete, LogOut, Phone, ScrollText, X, XCircle } from "lucide-react";
import { ThreeDotLoader } from "@/components/three-dot-loader";
import {
  checkCode,
  checkExitCode,
  confirmEntry,
  confirmExit,
  getHouseContacts,
  logManualEntry,
  type CheckCodeResult,
  type CheckExitCodeResult,
  type HouseContact,
  type HouseOption,
} from "./actions";
import { REASON_LABELS } from "@/lib/gate-check";
import { describeValidWindow, formatHarareDate, formatHarareDateTime, formatTime12h } from "@/lib/time";
import { QrScanner } from "./qr-scanner";
import { Button } from "@/components/button";
import { LinkButton } from "@/components/link-button";
import { StickyActionBar } from "@/components/sticky-action-bar";
import { ScrollHint } from "@/components/scroll-hint";
import { useToast } from "@/components/toast-provider";

type Mode =
  | "keypad"
  | "scanning"
  | "checking"
  | "result"
  | "no_code"
  | "exit_keypad"
  | "exit_checking"
  | "exit_result";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];
const CALL_WAIT_SECONDS = 30;

function CodeKeypad({
  code,
  error,
  checking,
  onPressDigit,
  onBackspace,
}: {
  code: string;
  error: string | null;
  checking: boolean;
  onPressDigit: (digit: string) => void;
  onBackspace: () => void;
}) {
  return (
    <>
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex h-16 w-11 items-center justify-center rounded-[20px] border-2 border-navy/20 bg-white font-mono text-3xl font-bold text-navy"
          >
            {code[i] ?? ""}
          </div>
        ))}
      </div>

      {error ? (
        <p className="animate-[banner-in_0.2s_ease-out] text-center text-sm font-medium text-danger">{error}</p>
      ) : null}
      {checking ? (
        <p className="flex items-center gap-1.5 text-sm font-medium text-navy/60">
          <ThreeDotLoader size="sm" />
          Checking...
        </p>
      ) : null}

      <div className="grid w-full max-w-xs grid-cols-3 gap-3">
        {KEYS.map((key, i) =>
          key === "" ? (
            <div key={i} />
          ) : key === "back" ? (
            <button
              key={i}
              type="button"
              onClick={onBackspace}
              aria-label="Backspace"
              className="flex h-16 items-center justify-center rounded-[20px] bg-white text-navy shadow-sm active:bg-navy/5"
            >
              <Delete className="h-6 w-6" aria-hidden="true" />
            </button>
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => onPressDigit(key)}
              className="h-16 rounded-[20px] bg-white text-2xl font-bold text-navy shadow-sm active:bg-navy/5"
            >
              {key}
            </button>
          ),
        )}
      </div>
    </>
  );
}

export function GateScreen({ houses }: { houses: HouseOption[] }) {
  const [mode, setMode] = useState<Mode>("keypad");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<CheckCodeResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const [exitCode, setExitCode] = useState("");
  const [exitResult, setExitResult] = useState<CheckExitCodeResult | null>(null);
  const [confirmingExit, setConfirmingExit] = useState(false);
  const [exitConfirmError, setExitConfirmError] = useState<string | null>(null);

  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [houseQuery, setHouseQuery] = useState("");
  const [contacts, setContacts] = useState<HouseContact[] | null>(null);
  const selectedHouse = houses.find((h) => h.id === selectedHouseId) ?? null;
  // Houses already come alphabetically ordered. With no search typed yet,
  // only show the first few so the guard isn't scanning a long list -
  // they can always narrow it down by typing instead.
  const filteredHouses = houseQuery.trim()
    ? houses.filter((h) => h.label.toLowerCase().includes(houseQuery.trim().toLowerCase()))
    : houses.slice(0, 3);
  const [approvingContact, setApprovingContact] = useState<HouseContact | null>(null);
  const [choosingApprover, setChoosingApprover] = useState(false);
  const [manualDecisionIntent, setManualDecisionIntent] = useState<"allow" | "deny" | null>(null);
  const [manualVisitorName, setManualVisitorName] = useState("");
  const [manualVisitorPhone, setManualVisitorPhone] = useState("");
  const [manualVehiclePlate, setManualVehiclePlate] = useState("");
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const { showToast } = useToast();

  // The guard can only log a phone-approved (or denied) entry after
  // actually spending CALL_WAIT_SECONDS on the call, so they can't
  // short-circuit calling the resident.
  const [canLogDecision, setCanLogDecision] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(CALL_WAIT_SECONDS);
  const callTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function clearCallTimer() {
    if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);
    if (callIntervalRef.current) clearInterval(callIntervalRef.current);
    callTimeoutRef.current = null;
    callIntervalRef.current = null;
    setCanLogDecision(false);
    setSecondsLeft(CALL_WAIT_SECONDS);
  }

  function startCallTimer() {
    clearCallTimer();
    callIntervalRef.current = setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    callTimeoutRef.current = setTimeout(() => {
      setCanLogDecision(true);
    }, CALL_WAIT_SECONDS * 1000);
  }

  useEffect(() => clearCallTimer, []);

  // Bumped on every submitCode call so a response from a superseded
  // request (the guard backed out and checked a different code while
  // the first check was still in flight) can tell it's stale and get
  // ignored instead of overwriting the result of the newer one.
  const codeRequestRef = useRef(0);

  async function submitCode(value: string) {
    const requestId = ++codeRequestRef.current;
    setMode("checking");
    try {
      const res = await checkCode(value);
      if (codeRequestRef.current !== requestId) return;
      setResult(res);
      setMode("result");
    } catch {
      if (codeRequestRef.current !== requestId) return;
      setCode("");
      setConfirmError("Something went wrong checking that code. Please try again.");
      setMode("keypad");
    }
  }

  function pressDigit(digit: string) {
    if (mode === "checking") return;
    const next = (code + digit).slice(0, 6);
    setCode(next);
    if (next.length === 6) {
      submitCode(next);
    }
  }

  function backspace() {
    if (mode === "checking") return;
    setCode((c) => c.slice(0, -1));
  }

  function resetToKeypad() {
    codeRequestRef.current++;
    exitRequestRef.current++;
    setCode("");
    setResult(null);
    setConfirmError(null);
    setMode("keypad");
  }

  // Stable identity: QrScanner restarts the camera whenever this prop
  // changes, so it can't be a plain function re-created on every render
  // (e.g. a toast's timers ticking elsewhere would otherwise restart the
  // camera mid-scan).
  const handleScan = useCallback((text: string) => {
    const digitsOnly = text.replace(/\D/g, "");
    if (digitsOnly.length === 6) {
      setCode(digitsOnly);
      submitCode(digitsOnly);
    } else {
      setMode("keypad");
      setConfirmError("That QR code did not contain a 6-digit code.");
    }
  }, []);

  async function handleDecision(decision: "allow" | "deny") {
    if (result?.status !== "valid") return;
    const visitorName = result.pass.visitor_name;
    setConfirming(true);
    let res;
    try {
      res = await confirmEntry(result.pass.id, decision);
    } catch {
      setConfirming(false);
      setConfirmError("Something went wrong logging that entry. Please try again.");
      return;
    }
    setConfirming(false);
    if (!res.ok) {
      setConfirmError(res.message);
      return;
    }
    showToast(
      decision === "allow" ? "success" : "error",
      decision === "allow" ? `Entry logged for ${visitorName}` : `Entry denied for ${visitorName}`,
    );
    resetToKeypad();
  }

  // Bumped on every submitExitCode call, mirroring codeRequestRef for the
  // entry flow - discards a stale exit-check response if the guard has
  // already backed out and checked a different exit code.
  const exitRequestRef = useRef(0);

  async function submitExitCode(value: string) {
    const requestId = ++exitRequestRef.current;
    setMode("exit_checking");
    try {
      const res = await checkExitCode(value);
      if (exitRequestRef.current !== requestId) return;
      setExitResult(res);
      setMode("exit_result");
    } catch {
      if (exitRequestRef.current !== requestId) return;
      setExitCode("");
      setExitConfirmError("Something went wrong checking that code. Please try again.");
      setMode("exit_keypad");
    }
  }

  function pressExitDigit(digit: string) {
    if (mode === "exit_checking") return;
    const next = (exitCode + digit).slice(0, 6);
    setExitCode(next);
    if (next.length === 6) {
      submitExitCode(next);
    }
  }

  function backspaceExit() {
    if (mode === "exit_checking") return;
    setExitCode((c) => c.slice(0, -1));
  }

  function resetToExitKeypad() {
    codeRequestRef.current++;
    setExitCode("");
    setExitResult(null);
    setExitConfirmError(null);
    setMode("exit_keypad");
  }

  async function handleConfirmExit() {
    if (exitResult?.status !== "valid") return;
    const visit = exitResult.visit;
    const visitorName = visit.visitorName;
    setConfirmingExit(true);
    let res;
    try {
      res = await confirmExit(
        visit.kind === "arrival"
          ? { kind: "arrival", entryLogId: visit.entryLogId }
          : { kind: "standing_pass", exitPassId: visit.exitPassId },
      );
    } catch {
      setConfirmingExit(false);
      setExitConfirmError("Something went wrong logging that exit. Please try again.");
      return;
    }
    setConfirmingExit(false);
    if (!res.ok) {
      setExitConfirmError(res.message);
      return;
    }
    showToast("success", `Exit logged for ${visitorName}`);
    resetToKeypad();
  }

  // Bumped on every selectHouse call so a contacts response for a house
  // the guard has already moved away from (changed or cleared the
  // selection before it returned) can't land on top of the newer one.
  const houseRequestRef = useRef(0);

  async function selectHouse(houseId: string) {
    const requestId = ++houseRequestRef.current;
    setSelectedHouseId(houseId);
    setContacts(null);
    setApprovingContact(null);
    setChoosingApprover(false);
    clearCallTimer();
    if (houseId) {
      const houseContacts = await getHouseContacts(houseId);
      if (houseRequestRef.current !== requestId) return;
      setContacts(houseContacts);
      if (houseContacts.length > 0) {
        startCallTimer();
      }
    }
  }

  function startManualEntry(contact: HouseContact, decision: "allow" | "deny") {
    setApprovingContact(contact);
    setChoosingApprover(false);
    setManualDecisionIntent(decision);
    setManualVisitorName("");
    setManualVisitorPhone("");
    setManualVehiclePlate("");
    setManualError(null);
  }

  function chooseApprover(decision: "allow" | "deny") {
    if (!contacts || contacts.length === 0) return;
    if (contacts.length === 1) {
      startManualEntry(contacts[0], decision);
    } else {
      setManualDecisionIntent(decision);
      setChoosingApprover(true);
    }
  }

  // Bumps houseRequestRef without starting a new house lookup - used
  // anywhere contacts/selectedHouseId are cleared outside selectHouse()
  // itself, so a getHouseContacts() response still in flight for the house
  // just left can't land afterward and repopulate stale contacts for a
  // house that's no longer selected.
  function clearHouseSelection() {
    houseRequestRef.current++;
    setSelectedHouseId("");
    setHouseQuery("");
    setContacts(null);
    setApprovingContact(null);
    setChoosingApprover(false);
    clearCallTimer();
  }

  async function submitManualEntry(decision: "allow" | "deny") {
    if (!approvingContact) return;
    const name = manualVisitorName.trim();
    if (!name) {
      setManualError("Enter the visitor's name.");
      return;
    }
    if (!manualVisitorPhone.trim()) {
      setManualError("Enter the visitor's phone number.");
      return;
    }
    if (!manualVehiclePlate.trim()) {
      setManualError("Enter the vehicle's plate number.");
      return;
    }
    setManualSubmitting(true);
    setManualError(null);
    let res;
    try {
      res = await logManualEntry({
        houseId: selectedHouseId,
        approvedByProfileId: approvingContact.id,
        visitorName: name,
        visitorPhone: manualVisitorPhone,
        vehiclePlate: manualVehiclePlate,
        decision,
      });
    } catch {
      setManualSubmitting(false);
      setManualError("Something went wrong logging that entry. Please try again.");
      return;
    }
    setManualSubmitting(false);
    if (!res.ok) {
      setManualError(res.message);
      return;
    }
    showToast(
      decision === "allow" ? "success" : "error",
      decision === "allow" ? `Entry logged for ${name}` : `Entry denied for ${name}`,
    );
    clearHouseSelection();
    setManualDecisionIntent(null);
    setMode("keypad");
  }

  if (mode === "scanning") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center">
        <QrScanner onScan={handleScan} onClose={() => setMode("keypad")} />
      </div>
    );
  }

  if (mode === "no_code") {
    if (approvingContact) {
      return (
        <div className="mx-auto flex w-full max-w-xs flex-1 flex-col gap-4 pb-48">
          <h2 className="text-lg font-bold text-navy">Log entry for {approvingContact.full_name}</h2>
          <p className="text-sm text-navy/60">
            Only log this after {approvingContact.full_name} has confirmed by phone that the visitor should be let
            in.
          </p>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Visitor&apos;s name</span>
            <input
              type="text"
              value={manualVisitorName}
              onChange={(e) => setManualVisitorName(e.target.value)}
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Visitor&apos;s phone</span>
            <input
              type="tel"
              inputMode="tel"
              value={manualVisitorPhone}
              onChange={(e) => setManualVisitorPhone(e.target.value)}
              placeholder="077 123 4567"
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Vehicle plate</span>
            <input
              type="text"
              value={manualVehiclePlate}
              onChange={(e) => setManualVehiclePlate(e.target.value)}
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy"
            />
          </label>

          {manualError ? (
            <p className="animate-[banner-in_0.2s_ease-out] text-sm font-medium text-danger">{manualError}</p>
          ) : null}

          <StickyActionBar>
            {manualDecisionIntent === "deny" ? (
              <Button
                variant="danger"
                size="lg"
                icon={<X className="h-4 w-4" aria-hidden="true" />}
                loading={manualSubmitting}
                loadingText="Logging entry..."
                onClick={() => submitManualEntry("deny")}
              >
                Deny entry
              </Button>
            ) : (
              <Button
                variant="success"
                size="lg"
                icon={<Check className="h-4 w-4" aria-hidden="true" />}
                loading={manualSubmitting}
                loadingText="Logging entry..."
                onClick={() => submitManualEntry("allow")}
              >
                Let in and log entry
              </Button>
            )}
            <Button variant="ghost" size="md" onClick={() => setApprovingContact(null)}>
              Back
            </Button>
          </StickyActionBar>
        </div>
      );
    }

    return (
      <div className="mx-auto flex w-full max-w-xs flex-1 flex-col gap-4 pb-96">
        <Button
          variant="ghost"
          size="sm"
          fullWidth={false}
          icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
          onClick={() => {
            clearHouseSelection();
            resetToKeypad();
          }}
        >
          Back
        </Button>
        <h2 className="text-lg font-bold text-navy">No code? Call the resident</h2>
        <p className="text-sm text-navy/60">
          Call them below and ask for the visitor&apos;s 6-digit code. Then come back here and type it in. If they
          don&apos;t have a code but approve the visitor by phone, you can log the entry manually below.
        </p>
        {houses.length === 0 ? (
          <p className="text-sm text-navy/60">No houses have been set up for this estate yet.</p>
        ) : selectedHouse ? (
          <div className="flex items-center justify-between rounded-[20px] border border-navy/15 bg-white px-4 py-3">
            <span className="text-lg font-semibold text-navy">{selectedHouse.label}</span>
            <button
              type="button"
              className="text-sm font-semibold text-accent"
              onClick={() => {
                selectHouse("");
                setHouseQuery("");
              }}
            >
              Change
            </button>
          </div>
        ) : (
          <>
            <input
              type="text"
              value={houseQuery}
              onChange={(e) => setHouseQuery(e.target.value)}
              placeholder="Search for the house or address..."
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy"
            />
            {!houseQuery.trim() && houses.length > filteredHouses.length ? (
              <p className="text-xs text-navy/50">
                Showing {filteredHouses.length} of {houses.length} houses. Type to search for more.
              </p>
            ) : null}
            {filteredHouses.length === 0 ? (
              <p className="text-sm text-navy/60">No houses match &quot;{houseQuery}&quot;.</p>
            ) : (
              <ul className="flex max-h-56 flex-col gap-1 overflow-y-auto">
                {filteredHouses.map((house) => (
                  <li key={house.id}>
                    <button
                      type="button"
                      className="w-full rounded-[16px] bg-white px-4 py-3 text-left text-base text-navy shadow-sm active:bg-navy/5"
                      onClick={() => selectHouse(house.id)}
                    >
                      {house.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {contacts ? (
          contacts.length === 0 ? (
            <p className="text-sm text-navy/60">No residents found for this house.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {contacts.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 rounded-[20px] bg-white p-4 shadow-sm">
                  <p className="text-base font-semibold text-navy">{c.full_name}</p>
                  {c.phone ? (
                    <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 text-lg font-bold text-accent">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Call {c.phone}
                    </a>
                  ) : (
                    <p className="text-sm text-navy/50">No phone number on file.</p>
                  )}
                </li>
              ))}
            </ul>
          )
        ) : null}

        {choosingApprover && contacts && contacts.length > 1 ? (
          <StickyActionBar>
            <p className="text-sm font-semibold text-navy">
              Who {manualDecisionIntent === "deny" ? "should this be logged against" : "approved by phone"}?
            </p>
            <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto">
              {contacts.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="w-full rounded-[16px] border border-navy/15 px-4 py-3 text-left text-base text-navy active:bg-navy/5"
                    onClick={() => startManualEntry(c, manualDecisionIntent ?? "allow")}
                  >
                    {c.full_name}
                  </button>
                </li>
              ))}
            </ul>
            <Button variant="ghost" size="md" onClick={() => setChoosingApprover(false)}>
              Cancel
            </Button>
          </StickyActionBar>
        ) : (
          <StickyActionBar>
            {contacts && contacts.length > 0 ? (
              canLogDecision ? (
                <Button
                  variant="success"
                  size="lg"
                  icon={<Check className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => chooseApprover("allow")}
                >
                  Approved, log entry
                </Button>
              ) : (
                <p className="rounded-[20px] bg-white px-4 py-3 text-center text-sm text-navy/60 shadow-sm">
                  Call them first. You can log the outcome in {secondsLeft}s.
                </p>
              )
            ) : null}
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                clearHouseSelection();
                setMode("keypad");
              }}
            >
              Got the code, enter it now
            </Button>
            {contacts && contacts.length > 0 && canLogDecision ? (
              <Button
                variant="danger"
                size="lg"
                icon={<X className="h-4 w-4" aria-hidden="true" />}
                onClick={() => chooseApprover("deny")}
              >
                Deny entry
              </Button>
            ) : null}
          </StickyActionBar>
        )}
      </div>
    );
  }

  if (mode === "result" && result) {
    if (result.status === "valid") {
      const pass = result.pass;
      return (
        <div className="mx-auto flex w-full max-w-xs flex-1 flex-col gap-5">
          <div className="animate-[banner-in_0.25s_ease-out] rounded-[20px] bg-success p-6 text-white">
            <p className="flex items-center gap-2 text-2xl font-bold">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              Access approved
            </p>
            <div className="mt-4 flex flex-col gap-1 text-base">
              <p>
                <span className="font-semibold">Visitor:</span> {pass.visitor_name}
              </p>
              <p>
                <span className="font-semibold">House:</span> {pass.house_label}
              </p>
              {pass.vehicle_plate ? (
                <p>
                  <span className="font-semibold">Plate:</span> {pass.vehicle_plate}
                </p>
              ) : null}
              <p>
                <span className="font-semibold">Valid:</span>{" "}
                {pass.pass_type === "one_visit"
                  ? formatHarareDate(pass.valid_from)
                  : `${formatHarareDate(pass.valid_from)} to ${formatHarareDate(pass.valid_until)}`}
                , {formatTime12h(pass.arrival_time_start)} to {formatTime12h(pass.arrival_time_end)}
              </p>
            </div>
          </div>

          {confirmError ? (
            <p className="animate-[banner-in_0.2s_ease-out] rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {confirmError}
            </p>
          ) : null}

          <Button
            variant="success"
            size="lg"
            className="h-16 text-xl"
            loading={confirming}
            loadingText="Logging entry..."
            onClick={() => handleDecision("allow")}
          >
            Let in and log entry
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="border-danger text-danger"
            loading={confirming}
            loadingText="Logging entry..."
            onClick={() => handleDecision("deny")}
          >
            Deny entry
          </Button>
        </div>
      );
    }

    const reasonText =
      result.status === "rate_limited"
        ? "Too many wrong tries. Please wait a minute before trying again."
        : REASON_LABELS[result.reason];
    const windowText = result.status === "denied" && result.window ? describeValidWindow(result.window) : null;

    return (
      <div className="mx-auto flex w-full max-w-xs flex-1 flex-col gap-5">
        <div className="animate-[banner-in_0.25s_ease-out] rounded-[20px] bg-danger p-6 text-center text-white">
          <p className="flex items-center justify-center gap-2 text-2xl font-bold">
            <XCircle className="h-7 w-7" aria-hidden="true" />
            Access denied
          </p>
          <p className="mt-2 text-lg">{reasonText}</p>
          {windowText ? <p className="mt-2 text-base text-white/90">Valid {windowText}.</p> : null}
        </div>
        <Button size="lg" onClick={resetToKeypad}>
          Try again
        </Button>
      </div>
    );
  }

  if (mode === "exit_result" && exitResult) {
    if (exitResult.status === "valid") {
      const visit = exitResult.visit;
      return (
        <div className="mx-auto flex w-full max-w-xs flex-1 flex-col gap-5">
          <div className="animate-[banner-in_0.25s_ease-out] rounded-[20px] bg-success p-6 text-white">
            <p className="flex items-center gap-2 text-2xl font-bold">
              <LogOut className="h-7 w-7" aria-hidden="true" />
              Confirm exit
            </p>
            <div className="mt-4 flex flex-col gap-1 text-base">
              <p>
                <span className="font-semibold">Visitor:</span> {visit.visitorName}
              </p>
              <p>
                <span className="font-semibold">House:</span> {visit.houseLabel}
              </p>
              {visit.vehiclePlate ? (
                <p>
                  <span className="font-semibold">Plate:</span> {visit.vehiclePlate}
                </p>
              ) : null}
              {visit.kind === "arrival" ? (
                <p>
                  <span className="font-semibold">Arrived:</span> {formatHarareDateTime(visit.arrivedAt)}
                </p>
              ) : (
                <p className="text-white/90">Standing exit pass - no specific arrival to show.</p>
              )}
            </div>
          </div>

          {exitConfirmError ? (
            <p className="animate-[banner-in_0.2s_ease-out] rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {exitConfirmError}
            </p>
          ) : null}

          <Button
            variant="success"
            size="lg"
            className="h-16 text-xl"
            loading={confirmingExit}
            loadingText="Logging exit..."
            onClick={handleConfirmExit}
          >
            Confirm exit
          </Button>
          <Button
            variant="outline"
            size="lg"
            loading={confirmingExit}
            loadingText="Logging exit..."
            onClick={resetToExitKeypad}
          >
            Cancel
          </Button>
        </div>
      );
    }

    const exitReasonText =
      exitResult.status === "rate_limited"
        ? "Too many wrong tries. Please wait a minute before trying again."
        : REASON_LABELS[exitResult.reason];

    return (
      <div className="mx-auto flex w-full max-w-xs flex-1 flex-col gap-5">
        <div className="animate-[banner-in_0.25s_ease-out] rounded-[20px] bg-danger p-6 text-center text-white">
          <p className="flex items-center justify-center gap-2 text-2xl font-bold">
            <XCircle className="h-7 w-7" aria-hidden="true" />
            Code not recognized
          </p>
          <p className="mt-2 text-lg">{exitReasonText}</p>
        </div>
        <Button size="lg" onClick={resetToExitKeypad}>
          Try again
        </Button>
      </div>
    );
  }

  if (mode === "exit_keypad" || mode === "exit_checking") {
    return (
      <div className="mx-auto flex w-full max-w-xs flex-1 flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-1 text-center">
          <h2 className="text-lg font-bold text-navy">Visitor exit</h2>
          <p className="text-sm text-navy/60">Enter the visitor&apos;s 6-digit exit code to confirm they&apos;re leaving.</p>
        </div>
        <CodeKeypad
          code={exitCode}
          error={exitConfirmError}
          checking={mode === "exit_checking"}
          onPressDigit={pressExitDigit}
          onBackspace={backspaceExit}
        />
        <Button variant="ghost" size="md" onClick={resetToKeypad}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-6">
      <CodeKeypad code={code} error={confirmError} checking={mode === "checking"} onPressDigit={pressDigit} onBackspace={backspace} />

      <ScrollHint />

      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button
          variant="secondary"
          size="lg"
          icon={<Camera className="h-5 w-5" aria-hidden="true" />}
          onClick={() => setMode("scanning")}
        >
          Scan QR
        </Button>
        <Button
          variant="outline"
          size="lg"
          icon={<LogOut className="h-5 w-5" aria-hidden="true" />}
          onClick={resetToExitKeypad}
        >
          Visitor exit
        </Button>
        <Button
          variant="outline"
          size="lg"
          icon={<Phone className="h-5 w-5" aria-hidden="true" />}
          onClick={() => setMode("no_code")}
        >
          No code? Call resident
        </Button>
        <LinkButton
          href="/guard/shift-log"
          variant="ghost"
          size="md"
          icon={<ScrollText className="h-4 w-4" aria-hidden="true" />}
        >
          My shift log
        </LinkButton>
        <LinkButton
          href="/guard/schedule"
          variant="ghost"
          size="md"
          icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
        >
          My schedule
        </LinkButton>
      </div>
    </div>
  );
}
