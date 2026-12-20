import { ArrowRight, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { FRAME_CATEGORIES, FRAME_PRESETS } from '../config/frames';
import type { FrameCategory, FramePreset } from '../types/booth';
import { FrameCardPreview } from './HomePage';

interface TemplatesPageProps {
  selectedTemplateId: string;
  customFrames: FramePreset[];
  onSelectTemplate: (templateId: string) => void;
  onOpenImportFrame: () => void;
  onDeleteCustomFrame: (frameId: string) => void;
}

export function TemplatesPage({
  selectedTemplateId,
  customFrames,
  onSelectTemplate,
  onOpenImportFrame,
  onDeleteCustomFrame,
}: TemplatesPageProps) {
  const [category, setCategory] = useState<FrameCategory | 'all'>('all');

  const allFrames = [...customFrames, ...FRAME_PRESETS];
  const visibleFrames =
    category === 'all' ? allFrames : allFrames.filter((f) => f.category === category);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#171717]">
            Koleksi Frame Photo Booth
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Pilih dari {allFrames.length} frame siap pakai atau impor frame buatanmu sendiri.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenImportFrame}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800"
        >
          <Upload className="h-3.5 w-3.5" />
          Import Frame
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        {FRAME_CATEGORIES.map((cat) => {
          const active = cat.id === category;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-[#ec1977] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-700 hover:border-pink-300'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {visibleFrames.map((preset) => {
          const isCurrent = preset.id === selectedTemplateId;
          return (
            <div
              key={preset.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 transition ${
                isCurrent
                  ? 'border-[#ec1977] ring-2 ring-pink-100'
                  : 'border-neutral-200 hover:border-pink-300'
              }`}
            >
              <div>
                <FrameCardPreview frame={preset} className="mb-3 w-full" />

                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#171717]">{preset.name}</h3>
                  {preset.isCustom ? (
                    <span className="rounded-md bg-pink-50 px-2 py-0.5 text-[10px] font-semibold text-[#ec1977]">
                      Impor
                    </span>
                  ) : (
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-neutral-600">
                      {preset.category}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                  {preset.description}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTemplate(preset.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#ec1977] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#d6146a]"
                >
                  Pakai Frame
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                {preset.isCustom && (
                  <button
                    type="button"
                    title="Hapus frame impor"
                    onClick={() => onDeleteCustomFrame(preset.id)}
                    className="rounded-full border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
