function ProductSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="h-48 w-full rounded-xl bg-slate-200" />
      <div className="mt-4 space-y-2.5">
        <div className="h-4 w-20 rounded bg-slate-200" />
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-24 rounded bg-slate-200" />
          <div className="h-4 w-14 rounded bg-slate-200" />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <div className="h-10 rounded-xl bg-slate-200" />
          <div className="h-10 rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export default ProductSkeleton;
