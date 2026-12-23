import React from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { Panel } from '../../components/ui/Page';
import { FILE_KINDS } from './contentStore';

/** شريط البحث وتصفية المكتبة: نص البحث + المادة + النوع. */
export default function FilesFilters({
  search, setSearch, subjectFilter, setSubjectFilter, kindFilter, setKindFilter, subjects,
}) {
  return (
    <Panel className="p-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_180px_150px]">
        <div className="relative col-span-2 md:col-span-1">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-content-subtle" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث في المكتبة…"
            aria-label="ابحث في المكتبة"
            className="w-full rounded-lg border border-border bg-surface-soft py-2 pl-3 pr-9 text-sm text-content"
          />
        </div>
        <div className="relative">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="تصفية حسب المادة"
            className="w-full appearance-none rounded-lg border border-border bg-surface-soft px-3 py-2 pl-8 text-sm text-content"
          >
            <option value="">كل المواد</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-content-subtle" />
        </div>
        <div className="relative">
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            aria-label="تصفية حسب النوع"
            className="w-full appearance-none rounded-lg border border-border bg-surface-soft px-3 py-2 pl-8 text-sm text-content"
          >
            <option value="">كل الأنواع</option>
            {Object.entries(FILE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-content-subtle" />
        </div>
      </div>
    </Panel>
  );
}
