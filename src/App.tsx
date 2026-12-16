import { useCallback, useEffect, useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { createEmptyRps, SAMPLE_RPS_SISTEM_DIGITAL } from './data/sampleRps';
import type { RpsDocument } from './types/rps';
import { RpsLibrary } from './components/RpsLibrary';
import { RpsEditor } from './components/RpsEditor';
import { RpsDocumentPreview } from './components/RpsDocumentPreview';
import { EvaluasiPreview } from './components/EvaluasiPreview';
import { PanduanRps } from './components/PanduanRps';

type ActiveView = 'library' | 'editor' | 'preview' | 'evaluasi' | 'guide';

const STORAGE_KEY = 'rpsku_documents_v1';

export function App() {
  const [documents, setDocuments] = useState<RpsDocument[]>([]);
  const [activeId, setActiveId] = useState<string>(SAMPLE_RPS_SISTEM_DIGITAL.id);
  const [view, setView] = useState<ActiveView>('library');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/rps');
        if (!res.ok) throw new Error('Failed to load RPS');
        const serverDocs = (await res.json()) as RpsDocument[];

        if (!cancelled) {
          const finalDocs = serverDocs.length > 0 ? serverDocs : [SAMPLE_RPS_SISTEM_DIGITAL];
          setDocuments(finalDocs);
          setActiveId(finalDocs[0].id);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(finalDocs));
        }
      } catch {
        if (!cancelled) {
          const cachedRaw = localStorage.getItem(STORAGE_KEY);
          if (cachedRaw) {
            try {
              const cachedDocs = JSON.parse(cachedRaw) as RpsDocument[];
              if (cachedDocs.length > 0) {
                setDocuments(cachedDocs);
                setActiveId(cachedDocs[0].id);
                return;
              }
            } catch {
              // Fallback to sample
            }
          }
          setDocuments([SAMPLE_RPS_SISTEM_DIGITAL]);
          setActiveId(SAMPLE_RPS_SISTEM_DIGITAL.id);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeDoc =
    documents.find((d) => d.id === activeId) ?? documents[0] ?? SAMPLE_RPS_SISTEM_DIGITAL;

  const persistToServer = useCallback(async (doc: RpsDocument) => {
    setSaveState('saving');
    try {
      const res = await fetch(`/api/rps/${encodeURIComponent(doc.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(doc),
      });
      if (res.ok) {
        setSaveState('saved');
      } else {
        setSaveState('unsaved');
      }
    } catch {
      setSaveState('unsaved');
    }
  }, []);

  const handleUpdateActiveDoc = useCallback(
    (next: RpsDocument) => {
      const stamped: RpsDocument = { ...next, updatedAt: new Date().toISOString() };
      setDocuments((prev) => {
        const updatedList = prev.map((d) => (d.id === stamped.id ? stamped : d));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
        return updatedList;
      });
      setSaveState('unsaved');

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void persistToServer(stamped);
      }, 650);
    },
    [persistToServer],
  );

  const handleCreateBlank = async () => {
    const newDoc = createEmptyRps('Mata Kuliah Baru', `MK-${documents.length + 101}`);
    const nextList = [newDoc, ...documents];
    setDocuments(nextList);
    setActiveId(newDoc.id);
    setView('editor');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch('/api/rps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDoc),
      });
    } catch {
      // Cached locally
    }
  };

  const handleDuplicate = async (source: RpsDocument) => {
    const copy: RpsDocument = {
      ...structuredClone(source),
      id: `rps-${Date.now()}`,
      updatedAt: new Date().toISOString(),
      identitas: {
        ...source.identitas,
        namaMataKuliah: `${source.identitas.namaMataKuliah} (Salinan)`,
      },
    };
    const nextList = [copy, ...documents];
    setDocuments(nextList);
    setActiveId(copy.id);
    setView('editor');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch('/api/rps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(copy),
      });
    } catch {
      // Cached locally
    }
  };

  const handleImportJson = async (imported: RpsDocument) => {
    const nextList = [imported, ...documents];
    setDocuments(nextList);
    setActiveId(imported.id);
    setView('editor');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch('/api/rps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(imported),
      });
    } catch {
      // Cached locally
    }
  };

  const handleDelete = async (id: string) => {
    const nextList = documents.filter((d) => d.id !== id);
    setDocuments(nextList);
    if (activeId === id && nextList.length > 0) {
      setActiveId(nextList[0].id);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch(`/api/rps/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // Local updated
    }
  };

  const handlePrint = () => {
    if (view !== 'preview') {
      setView('preview');
      window.setTimeout(() => window.print(), 120);
    } else {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setView('library')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            RPSKu
          </button>

          {/* Zone 2: Navigation links */}
          <nav
            aria-label="Navigasi Utama"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium text-slate-600"
          >
            {(
              [
                ['library', 'Daftar RPS'],
                ['editor', 'Editor RPS'],
                ['preview', 'Pratinjau Dokumen'],
                ['evaluasi', 'Evaluasi CPL'],
                ['guide', 'Panduan Pengisian'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  view === key
                    ? 'border-red-800 text-slate-900 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-md bg-red-800 px-4 py-2 text-xs font-medium text-white hover:bg-red-900 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {view === 'library' && (
        <RpsLibrary
          documents={documents}
          isLoading={isLoading}
          onSelectEdit={(id) => {
            setActiveId(id);
            setView('editor');
          }}
          onSelectPreview={(id) => {
            setActiveId(id);
            setView('preview');
          }}
          onSelectEvaluasi={(id) => {
            setActiveId(id);
            setView('evaluasi');
          }}
          onCreateBlank={() => void handleCreateBlank()}
          onDuplicate={(doc) => void handleDuplicate(doc)}
          onDelete={(id) => void handleDelete(id)}
          onImportJson={(doc) => void handleImportJson(doc)}
        />
      )}

      {view === 'editor' && (
        <RpsEditor
          doc={activeDoc}
          saveState={saveState}
          onChange={handleUpdateActiveDoc}
          onSaveNow={() => void persistToServer(activeDoc)}
          onBackToLibrary={() => setView('library')}
          onOpenPreview={() => setView('preview')}
          onOpenEvaluasi={() => setView('evaluasi')}
        />
      )}

      {view === 'preview' && (
        <RpsDocumentPreview
          doc={activeDoc}
          onBackToEdit={() => setView('editor')}
          onOpenEvaluasi={() => setView('evaluasi')}
          onPrint={handlePrint}
        />
      )}

      {view === 'evaluasi' && (
        <EvaluasiPreview
          doc={activeDoc}
          onBackToEdit={() => setView('editor')}
          onOpenDocumentPreview={() => setView('preview')}
        />
      )}

      {view === 'guide' && <PanduanRps />}
    </div>
  );
}

export default App;
