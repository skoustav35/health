'use client';

import { useMemo, useState } from 'react';
import { CLINICAL_MODEL_CATALOG, PYTHON_STARTER_NOTEBOOK, type ClinicalModelCategory } from '@/lib/clinical-model-catalog';

const categories: Array<ClinicalModelCategory | 'All'> = ['All', 'Symptom & tabular', 'Longitudinal EHR', 'Specialized modality'];

export default function ClinicalResearchPage() {
  const [activeCategory, setActiveCategory] = useState<ClinicalModelCategory | 'All'>('All');
  const [copied, setCopied] = useState(false);
  const models = useMemo(
    () => activeCategory === 'All' ? CLINICAL_MODEL_CATALOG : CLINICAL_MODEL_CATALOG.filter((model) => model.category === activeCategory),
    [activeCategory],
  );

  const downloadNotebook = () => {
    const payload = JSON.stringify({
      cells: [{ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: PYTHON_STARTER_NOTEBOOK.split('\n').map((line) => `${line}\n`) }],
      metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' }, language_info: { name: 'python' } },
      nbformat: 4,
      nbformat_minor: 5,
    }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/x-ipynb+json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'mediscan-research-starter.ipynb';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyStarter = async () => {
    await navigator.clipboard.writeText(PYTHON_STARTER_NOTEBOOK);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
      <section className="overflow-hidden rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-500/[0.10] via-slate-950/70 to-violet-500/[0.10] p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Research workspace</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Clinical model catalog &amp; free Python starter</h1>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-white/65">
          A controlled starting point for evaluating the requested open-source research projects. The catalog is available from Diagnostic Lab, Virtual Clinic and Clinical Chat; it does not silently change patient-facing inference.
        </p>
        <div className="mt-5 rounded-2xl border border-amber-300/20 bg-amber-400/[0.07] p-4 text-sm leading-6 text-amber-100/90">
          <strong>Clinical safety gate:</strong> these repositories are research references, not deployed medical devices. Do not use their outputs for diagnosis or treatment until licence review, data-governance approval, local calibration, subgroup evaluation, clinician validation and production monitoring are complete.
        </div>
      </section>

      <section className="mt-7 grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-3xl border border-white/[0.09] bg-white/[0.025] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-bold text-white">Open-source model references</h2><p className="mt-1 text-sm text-white/45">Review source, licence and validation evidence before integration.</p></div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/50">{models.length} shown</span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Model category">
            {categories.map((category) => <button key={category} onClick={() => setActiveCategory(category)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${activeCategory === category ? 'bg-cyan-400 text-slate-950' : 'border border-white/10 text-white/60 hover:bg-white/5'}`}>{category}</button>)}
          </div>
          <div className="mt-5 space-y-3">
            {models.map((model) => <article key={model.name} className="rounded-2xl border border-white/[0.07] bg-slate-950/35 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold text-white">{model.name}</h3><p className="mt-1 text-xs text-cyan-200/70">{model.category} · {model.modality}</p></div><span className="rounded-full border border-amber-300/20 bg-amber-400/[0.08] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-200">{model.integrationStatus}</span></div>
              <p className="mt-3 text-sm text-white/65">{model.intendedUse}</p><p className="mt-2 text-xs leading-5 text-white/40">{model.productionNote}</p>
              <a href={model.repository} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-xs font-semibold text-cyan-300 hover:text-cyan-100">Review repository ↗</a>
            </article>)}
          </div>
        </div>

        <aside className="h-fit rounded-3xl border border-violet-400/15 bg-violet-500/[0.045] p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">No-cost environment</p><h2 className="mt-2 text-xl font-bold text-white">Python evaluation starter</h2>
          <p className="mt-3 text-sm leading-6 text-white/65">Download a portable Jupyter notebook, then upload it to the free Google Colab tier or run it in an approved local Jupyter environment. It contains no keys, no packages by default, no models and no patient data.</p>
          <div className="mt-5 flex flex-wrap gap-3"><button onClick={downloadNotebook} className="rounded-xl bg-violet-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-violet-300">Download .ipynb</button><a href="https://colab.research.google.com/" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-violet-300/30 px-4 py-2.5 text-sm font-bold text-violet-100 hover:bg-violet-400/10">Open Google Colab ↗</a></div>
          <pre className="mt-5 max-h-64 overflow-auto rounded-xl border border-black/20 bg-slate-950/70 p-4 text-xs leading-5 text-emerald-200">{PYTHON_STARTER_NOTEBOOK}</pre>
          <button onClick={copyStarter} className="mt-3 text-xs font-semibold text-violet-200 hover:text-white">{copied ? 'Copied starter code' : 'Copy starter code'}</button>
          <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-white/45">For privacy and scale, the production app never sends clinical data to this workspace. Any approved model deployment should run behind an authenticated, versioned inference service with audit logging, rate limits, monitoring and a clinician-review workflow.</p>
        </aside>
      </section>
    </main>
  );
}
