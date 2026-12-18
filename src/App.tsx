import { useCallback, useEffect, useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { createEmptyRps, SAMPLE_RPS_SISTEM_DIGITAL } from './data/sampleRps';
import type { RpsDocument } from './types/rps';
import { ConfirmDialogProvider, useConfirm } from './components/ConfirmDialogProvider';
import { RpsLibrary } from './components/RpsLibrary';
import { RpsEditor } from './components/RpsEditor';
import { RpsDocumentPreview } from './components/RpsDocumentPreview';
import { EvaluasiPreview } from './components/EvaluasiPreview';
import { PanduanRps } from './components/PanduanRps';
import { apiUrl } from './utils/basePath';

type ActiveView = 'library' | 'editor' | 'preview' | 'evaluasi' | 'guide';

const STORAGE_KEY = 'rpsku_documents_v1';

function AppContent() {
  const confirm = useConfirm();
  const [documents, setDocuments] = useState<RpsDocument[]>([]);
  const [activeId, setActiveId] = useState<string>(SAMPLE_RPS_SISTEM_DIGITAL.id);
  const [view, setView] = useState<ActiveView>('library');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const saveTimerRef = useRef<number | null>(null);

  const loadDocumentsFromServer = useCallback(async (cancelled = false) => {
    setIsLoading(true);
    try {
      const res = await fetch(apiUrl('/api/rps'));
      if (!res.ok) throw new Error('Failed to load RPS');
      const serverDocs = (await res.json()) as RpsDocument[];

      if (!cancelled) {
        const finalDocs = serverDocs.length > 0 ? serverDocs : [SAMPLE_RPS_SISTEM_DIGITAL];
        setDocuments(finalDocs);
        setActiveId((prev) =>
          finalDocs.some((d) => d.id === prev) ? prev : finalDocs[0].id,
        );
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
              setActiveId((prev) =>
                cachedDocs.some((d) => d.id === prev) ? prev : cachedDocs[0].id,
              );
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
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadDocumentsFromServer(cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadDocumentsFromServer]);

  const activeDoc =
    documents.find((d) => d.id === activeId) ?? documents[0] ?? SAMPLE_RPS_SISTEM_DIGITAL;

  const persistToServer = useCallback(async (doc: RpsDocument) => {
    setSaveState('saving');
    try {
      const res = await fetch(apiUrl(`/api/rps/${encodeURIComponent(doc.id)}`), {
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

  const handleManualSaveNow = async () => {
    const ok = await confirm({
      operation: 'update',
      title: 'Simpan Pembaruan RPS?',
      message: `Simpan perubahan dokumen "${activeDoc.identitas.namaMataKuliah || 'RPS'}" ke database SQLite sekarang?`,
      detail: `${activeDoc.identitas.kodeMataKuliah || '-'} · ${activeDoc.identitas.programStudi || 'Program Studi'}`,
      confirmLabel: 'Ya, Simpan Perubahan',
    });
    if (!ok) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    await persistToServer(activeDoc);
  };

  const handleNavigate = async (nextView: ActiveView, targetDocId?: string) => {
    const target = targetDocId
      ? documents.find((d) => d.id === targetDocId) ?? activeDoc
      : activeDoc;

    if (view === nextView && (!targetDocId || targetDocId === activeId)) {
      return;
    }

    const docLabel = `${target.identitas.kodeMataKuliah || 'MK'} — ${target.identitas.namaMataKuliah || 'Tanpa Judul'}`;

    const promptByView: Record<
      ActiveView,
      { title: string; message: string; confirmLabel: string; detail?: string }
    > = {
      library: {
        title: 'Buka Daftar Dokumen RPS?',
        message:
          saveState === 'unsaved'
            ? 'Terdapat perubahan yang belum tersimpan penuh. Simpan ke database lalu tampilkan daftar dokumen RPS?'
            : 'Muat dan tampilkan halaman Daftar Dokumen RPS?',
        confirmLabel: 'Ya, Buka Daftar RPS',
      },
      editor: {
        title: 'Buka Editor Dokumen RPS?',
        message: 'Muat dan buka dokumen RPS ini ke dalam editor untuk membaca atau menyunting isinya?',
        detail: docLabel,
        confirmLabel: 'Ya, Buka Editor',
      },
      preview: {
        title: 'Buka Pratinjau Dokumen RPS?',
        message: 'Baca dan tampilkan pratinjau dokumen lengkap RPS siap cetak?',
        detail: docLabel,
        confirmLabel: 'Ya, Buka Pratinjau',
      },
      evaluasi: {
        title: 'Buka Evaluasi Ketercapaian CPL?',
        message: 'Baca dan hitung rekapitulasi evaluasi ketercapaian CPL untuk dokumen RPS ini?',
        detail: docLabel,
        confirmLabel: 'Ya, Buka Evaluasi',
      },
      guide: {
        title: 'Buka Panduan Pengisian RPS?',
        message: 'Muat dan baca halaman panduan pengisian dokumen RPS?',
        confirmLabel: 'Ya, Buka Panduan',
      },
    };

    const meta = promptByView[nextView];
    const ok = await confirm({
      operation: 'read',
      title: meta.title,
      message: meta.message,
      detail: meta.detail,
      confirmLabel: meta.confirmLabel,
    });
    if (!ok) return;

    if (nextView === 'library' && saveState === 'unsaved') {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      await persistToServer(activeDoc);
    }

    if (targetDocId) setActiveId(targetDocId);
    setView(nextView);
  };

  const handleRefreshFromServer = async () => {
    const ok = await confirm({
      operation: 'read',
      title: 'Muat Ulang Data dari Database?',
      message: 'Ambil dan baca ulang seluruh daftar dokumen RPS terbaru dari database SQLite?',
      confirmLabel: 'Ya, Muat Ulang',
    });
    if (!ok) return;
    await loadDocumentsFromServer(false);
  };

  const handleCreateBlank = async () => {
    const nextCode = `MK-${documents.length + 101}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Buat Dokumen RPS Baru?',
      message:
        'Dokumen RPS baru dengan struktur kosong standar akan dibuat, disimpan ke database SQLite, dan dibuka di editor.',
      detail: `Kode awal: ${nextCode} — Mata Kuliah Baru`,
      confirmLabel: 'Ya, Buat RPS Baru',
    });
    if (!ok) return;

    const newDoc = createEmptyRps('Mata Kuliah Baru', nextCode);
    const nextList = [newDoc, ...documents];
    setDocuments(nextList);
    setActiveId(newDoc.id);
    setView('editor');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch(apiUrl('/api/rps'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDoc),
      });
    } catch {
      // Cached locally
    }
  };

  const handleDuplicate = async (source: RpsDocument) => {
    const ok = await confirm({
      operation: 'create',
      title: 'Duplikasi Dokumen RPS?',
      message: `Buat salinan dokumen RPS baru dari "${source.identitas.namaMataKuliah}" ke database SQLite?`,
      detail: `${source.identitas.kodeMataKuliah || '-'} → ${source.identitas.namaMataKuliah} (Salinan)`,
      confirmLabel: 'Ya, Duplikasi',
    });
    if (!ok) return;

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
      await fetch(apiUrl('/api/rps'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(copy),
      });
    } catch {
      // Cached locally
    }
  };

  const handleImportJson = async (imported: RpsDocument) => {
    const ok = await confirm({
      operation: 'create',
      title: 'Impor Dokumen RPS dari JSON?',
      message:
        'Tambahkan dokumen RPS hasil impor berikut ke database SQLite dan buka di editor?',
      detail: `${imported.identitas.kodeMataKuliah || '-'} — ${imported.identitas.namaMataKuliah}`,
      confirmLabel: 'Ya, Impor Dokumen',
    });
    if (!ok) return;

    const nextList = [imported, ...documents];
    setDocuments(nextList);
    setActiveId(imported.id);
    setView('editor');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch(apiUrl('/api/rps'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(imported),
      });
    } catch {
      // Cached locally
    }
  };

  const handleDelete = async (id: string) => {
    const targetDoc = documents.find((d) => d.id === id);
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Dokumen RPS?',
      message:
        'Dokumen RPS ini akan dihapus secara permanen dari database SQLite dan penyimpanan lokal. Tindakan ini tidak dapat dibatalkan.',
      detail: targetDoc
        ? `${targetDoc.identitas.kodeMataKuliah || '-'} — ${targetDoc.identitas.namaMataKuliah}`
        : id,
      confirmLabel: 'Ya, Hapus Permanen',
    });
    if (!ok) return;

    const nextList = documents.filter((d) => d.id !== id);
    setDocuments(nextList);
    if (activeId === id && nextList.length > 0) {
      setActiveId(nextList[0].id);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    try {
      await fetch(apiUrl(`/api/rps/${encodeURIComponent(id)}`), { method: 'DELETE' });
    } catch {
      // Local updated
    }
  };

  const handlePrint = async () => {
    const ok = await confirm({
      operation: 'read',
      title: 'Cetak / Simpan Dokumen PDF?',
      message: `Siapkan dan buka dialog cetak/simpan PDF untuk dokumen "${activeDoc.identitas.namaMataKuliah}"?`,
      detail: `${activeDoc.identitas.kodeMataKuliah || '-'} · ${activeDoc.dokumen.kodeDokumen}`,
      confirmLabel: 'Ya, Cetak / PDF',
    });
    if (!ok) return;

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
            onClick={() => void handleNavigate('library')}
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
                onClick={() => void handleNavigate(key)}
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
              onClick={() => void handlePrint()}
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
          onSelectEdit={(id) => void handleNavigate('editor', id)}
          onSelectPreview={(id) => void handleNavigate('preview', id)}
          onSelectEvaluasi={(id) => void handleNavigate('evaluasi', id)}
          onCreateBlank={() => void handleCreateBlank()}
          onDuplicate={(doc) => void handleDuplicate(doc)}
          onDelete={(id) => void handleDelete(id)}
          onImportJson={(doc) => void handleImportJson(doc)}
          onRefresh={() => void handleRefreshFromServer()}
        />
      )}

      {view === 'editor' && (
        <RpsEditor
          doc={activeDoc}
          saveState={saveState}
          onChange={handleUpdateActiveDoc}
          onSaveNow={() => void handleManualSaveNow()}
          onBackToLibrary={() => void handleNavigate('library')}
          onOpenPreview={() => void handleNavigate('preview')}
          onOpenEvaluasi={() => void handleNavigate('evaluasi')}
        />
      )}

      {view === 'preview' && (
        <RpsDocumentPreview
          doc={activeDoc}
          onBackToEdit={() => void handleNavigate('editor')}
          onOpenEvaluasi={() => void handleNavigate('evaluasi')}
          onPrint={() => void handlePrint()}
        />
      )}

      {view === 'evaluasi' && (
        <EvaluasiPreview
          doc={activeDoc}
          onBackToEdit={() => void handleNavigate('editor')}
          onOpenDocumentPreview={() => void handleNavigate('preview')}
        />
      )}

      {view === 'guide' && <PanduanRps />}
    </div>
  );
}

export function App() {
  return (
    <ConfirmDialogProvider>
      <AppContent />
    </ConfirmDialogProvider>
  );
}

export default App;
