import { SkeletonBlock } from "@/components/skeleton-block";

export default function BlockedLoading() {
  return (
    <div className="flex flex-col gap-4">
      <SkeletonBlock className="h-56" />
      <div className="flex flex-col gap-3">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
      </div>
    </div>
  );
}
