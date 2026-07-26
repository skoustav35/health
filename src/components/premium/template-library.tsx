'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuth } from 'firebase/auth';

interface ClinicalTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  defaultVitals: Record<string, number | null>;
  defaultSymptoms: string;
  suggestedTests: string[];
  followUpDays: number;
  isPremium: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Chronic Disease': 'bg-amber-500/20 text-amber-300',
  'Acute Care': 'bg-red-500/20 text-red-300',
  'Surgical': 'bg-violet-500/20 text-violet-300',
  'Preventive': 'bg-emerald-500/20 text-emerald-300',
  'Custom': 'bg-cyan-500/20 text-cyan-300',
};

export default function TemplateLibrary({ onSelect }: { onSelect?: (template: ClinicalTemplate) => void }) {
  const [templates, setTemplates] = useState<ClinicalTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTemplates() {
      try {
        const auth = getAuth();
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
        const res = await fetch('/api/clinic-templates', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setTemplates(data.templates || []);
        }
      } catch { /* silent */ }
      setLoading(false);
    }
    fetchTemplates();
  }, []);

  const categories = ['all', ...Array.from(new Set(templates.map(t => t.category)))];
  const filtered = filter === 'all' ? templates : templates.filter(t => t.category === filter);

  if (loading) {
    return (
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-40 bg-white/5 rounded" />
          <div className="flex gap-2">
            {[1, 2, 3].map(i => <div key={i} className="h-8 w-20 bg-white/5 rounded-full" />)}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-white/5 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Clinical Templates</h3>
        <span className="text-[10px] text-white/30">{templates.length} templates</span>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-all ${
              filter === cat
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'bg-white/5 text-white/40 border border-transparent hover:bg-white/10'
            }`}
          >
            {cat === 'all' ? 'All' : cat}
          </button>
        ))}
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <AnimatePresence>
          {filtered.map((template) => (
            <motion.div
              key={template.id}
              className={`relative p-4 rounded-xl border transition-all cursor-pointer ${
                expanded === template.id
                  ? 'bg-white/[0.06] border-cyan-500/30'
                  : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
              }`}
              onClick={() => setExpanded(expanded === template.id ? null : template.id)}
              layout
            >
              {template.isPremium && (
                <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[8px] bg-gradient-to-r from-amber-500/30 to-orange-500/30 text-amber-300 font-medium">
                  PRO
                </div>
              )}

              <div className="flex items-start gap-3">
                <span className="text-2xl">{template.icon}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-white truncate">{template.name}</h4>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] ${CATEGORY_COLORS[template.category] || 'bg-white/10 text-white/50'}`}>
                    {template.category}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-white/40 mt-2 line-clamp-2">{template.description}</p>

              <AnimatePresence>
                {expanded === template.id && (
                  <motion.div
                    className="mt-3 space-y-2 border-t border-white/5 pt-3"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    {/* Default Symptoms */}
                    {template.defaultSymptoms && (
                      <div>
                        <p className="text-[10px] text-white/40 mb-1">Typical Symptoms</p>
                        <p className="text-[11px] text-white/60">{template.defaultSymptoms}</p>
                      </div>
                    )}

                    {/* Suggested Tests */}
                    {template.suggestedTests.length > 0 && (
                      <div>
                        <p className="text-[10px] text-white/40 mb-1">Suggested Tests</p>
                        <div className="flex flex-wrap gap-1">
                          {template.suggestedTests.map((test, i) => (
                            <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-white/50">
                              {test}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Follow-up */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-white/40">
                        Follow-up: {template.followUpDays === 1 ? 'Tomorrow' : template.followUpDays === 365 ? 'Annual' : `In ${template.followUpDays} days`}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect?.(template);
                        }}
                        className="px-3 py-1 rounded-lg text-[11px] bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 transition-colors"
                      >
                        Use Template
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
