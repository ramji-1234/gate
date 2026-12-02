import { SkeletonBlock } from "@/components/skeleton-block";

export default function LogLoading() {
  return (
    <div className="flex flex-col gap-4">
      <SkeletonBlock className="h-44" />
      <div className="flex flex-col gap-3">
        <SkeletonBlock className="h-20" />
        <SkeletonBlock className="h-20" />
        <SkeletonBlock className="h-20" />
        <SkeletonBlock className="h-20" />
      </div>
    </div>
  );
}
