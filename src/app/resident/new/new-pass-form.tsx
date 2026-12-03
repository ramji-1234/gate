"use client";

import { useRef, useState } from "react";
import { Car, ChevronDown, LogIn, LogOut, Phone, Star, User } from "lucide-react";
import { createPass, deleteSavedVisitor } from "./actions";
import { Button } from "@/components/button";
import { DateField } from "@/components/date-field";
import { StickyActionBar } from "@/components/sticky-action-bar";

type SavedVisitor = {
  id: string;
  full_name: string;
  phone: string | null;
  vehicle_plate: string | null;
};

type EntryPass = {
  id: string;
  visitor_name: string;
  pass_type: "one_visit" | "recurring";
  valid_from: string;
  valid_until: string;
};

const DAYS: { value: number; label: string }[] = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

const inputClass =
  "h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

export function NewPassForm({
  savedVisitors,
  entryPasses,
}: {
  savedVisitors: SavedVisitor[];
  entryPasses: EntryPass[];
}) {
  const [passKind, setPassKind] = useState<"entry" | "exit">("entry");
  const [linkedPassId, setLinkedPassId] = useState("");
  const [passType, setPassType] = useState<"one_visit" | "recurring">("one_visit");
  const [visitors, setVisitors] = useState(savedVisitors);
  const [selectedVisitorId, setSelectedVisitorId] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const plateRef = useRef<HTMLInputElement>(null);

  function applySavedVisitor(visitor: SavedVisitor) {
    if (nameRef.current) nameRef.current.value = visitor.full_name;
    if (phoneRef.current) phoneRef.current.value = visitor.phone ?? "";
    if (plateRef.current) plateRef.current.value = visitor.vehicle_plate ?? "";
  }

  function handleSelectVisitor(id: string) {
    setSelectedVisitorId(id);
    const visitor = visitors.find((v) => v.id === id);
    if (visitor) applySavedVisitor(visitor);
  }

  async function removeSavedVisitor(id: string) {
    setVisitors((prev) => prev.filter((v) => v.id !== id));
    setSelectedVisitorId((current) => (current === id ? "" : current));
    await deleteSavedVisitor(id);
  }

  return (
    <form action={createPass} className="flex flex-col gap-5 pb-28">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Code type</span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={passKind === "entry" ? "secondary" : "outline"}
            size="lg"
            icon={<LogIn className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setPassKind("entry")}
          >
            Entry
          </Button>
          <Button
            type="button"
            variant={passKind === "exit" ? "secondary" : "outline"}
            size="lg"
            icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setPassKind("exit")}
          >
            Exit
          </Button>
        </div>
        <input type="hidden" name="pass_kind" value={passKind} />
      </div>

      {passKind === "exit" ? (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Link to an entry code (optional)</span>
          <div className="relative">
            <select
              value={linkedPassId}
              onChange={(e) => setLinkedPassId(e.target.value)}
              name="linked_pass_id"
              className={`${inputClass} w-full appearance-none pr-11`}
            >
              <option value="">No linked entry code (guest arrived another way)</option>
              {entryPasses.map((pass) => (
                <option key={pass.id} value={pass.id}>
                  {pass.visitor_name} - {pass.pass_type === "recurring" ? "recurring" : "one visit"}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
              aria-hidden="true"
            />
          </div>
          <p className="text-xs text-navy/50">
            Link this to the guest&apos;s entry code so using it closes out their current visit. Leave it unlinked
            for a guest who didn&apos;t arrive with their own code - like one who came in your car.
          </p>
        </div>
      ) : null}

      {visitors.length > 0 ? (
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
            <Star className="h-4 w-4 text-accent" aria-hidden="true" />
            Saved visitors
          </span>
          <div className="relative">
            <select
              value={selectedVisitorId}
              onChange={(e) => handleSelectVisitor(e.target.value)}
              className={`${inputClass} w-full appearance-none pr-11`}
            >
              <option value="">Choose a saved visitor...</option>
              {visitors.map((visitor) => (
                <option key={visitor.id} value={visitor.id}>
                  {visitor.full_name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/50"
              aria-hidden="true"
            />
          </div>
          {selectedVisitorId ? (
            <button
              type="button"
              onClick={() => removeSavedVisitor(selectedVisitorId)}
              className="self-start text-sm font-semibold text-danger"
            >
              Forget this visitor
            </button>
          ) : null}
        </div>
      ) : null}

      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <User className="h-4 w-4 text-navy/50" aria-hidden="true" />
          Visitor name
        </span>
        <input ref={nameRef} name="visitor_name" required className={inputClass} placeholder="e.g. John Banda" />
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <Phone className="h-4 w-4 text-navy/50" aria-hidden="true" />
          Visitor WhatsApp number
        </span>
        <input
          ref={phoneRef}
          name="visitor_phone"
          required
          type="tel"
          inputMode="tel"
          className={inputClass}
          placeholder="077 123 4567 or +27 82 123 4567"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <Car className="h-4 w-4 text-navy/50" aria-hidden="true" />
          Vehicle plate (optional)
        </span>
        <input ref={plateRef} name="vehicle_plate" className={inputClass} placeholder="e.g. ABC 1234" />
      </label>

      <label className="flex items-center gap-2 rounded-[20px] bg-white px-4 py-3 text-sm font-medium text-navy">
        <input type="checkbox" name="remember_visitor" className="h-5 w-5" />
        Remember this visitor for next time
      </label>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-navy">Visit type</span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={passType === "one_visit" ? "secondary" : "outline"}
            size="lg"
            onClick={() => setPassType("one_visit")}
          >
            One visit
          </Button>
          <Button
            type="button"
            variant={passType === "recurring" ? "secondary" : "outline"}
            size="lg"
            onClick={() => setPassType("recurring")}
          >
            Recurring
          </Button>
        </div>
        <input type="hidden" name="pass_type" value={passType} />
      </div>

      {passType === "one_visit" ? (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-navy">Visit date</span>
          <DateField name="visit_date" required className="h-14 px-4 text-lg" />
        </label>
      ) : (
        <>
          <div className="flex gap-3">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm font-semibold text-navy">From date</span>
              <DateField name="valid_from" required className="h-14 px-4 text-lg" />
            </label>
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm font-semibold text-navy">To date</span>
              <DateField name="valid_until" required className="h-14 px-4 text-lg" />
            </label>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Days of the week</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <label
                  key={day.value}
                  className="flex h-12 items-center gap-2 rounded-[20px] border border-navy/15 bg-white px-3 text-base font-medium text-navy has-checked:border-accent has-checked:bg-accent/10"
                >
                  <input type="checkbox" name="recurring_days" value={day.value} className="h-5 w-5" />
                  {day.label}
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-semibold text-navy">{passKind === "exit" ? "Valid from" : "Arrival from"}</span>
          <input name="arrival_time_start" type="time" required defaultValue="08:00" className={inputClass} />
        </label>
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-semibold text-navy">{passKind === "exit" ? "Valid until" : "Arrival until"}</span>
          <input name="arrival_time_end" type="time" required defaultValue="18:00" className={inputClass} />
        </label>
      </div>

      <StickyActionBar className="max-w-5xl">
        <Button
          type="submit"
          size="lg"
          loadingText={passKind === "exit" ? "Creating exit code..." : "Creating pass..."}
        >
          {passKind === "exit" ? "Create exit code" : "Create pass"}
        </Button>
      </StickyActionBar>
    </form>
  );
}
