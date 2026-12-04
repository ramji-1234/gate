import { SkeletonBlock } from "@/components/skeleton-block";

export default function ScheduleLoading() {
  return (
    <div className="flex flex-col gap-4">
      <SkeletonBlock className="h-40" />
      <SkeletonBlock className="h-10" />
      {Array.from({ length: 3 }, (_, i) => (
        <SkeletonBlock key={i} className="h-28" />
      ))}
    </div>
  );
}
