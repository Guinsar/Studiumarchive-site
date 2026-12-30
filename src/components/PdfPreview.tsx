import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ExternalLink, FileText, Maximize2, Minimize2 } from 'lucide-react';
import { createDocumentSignedUrl } from '@/lib/documentFiles';

interface PdfPreviewProps {
  fileUrl: string;
  title: string;
  trigger?: React.ReactNode;
}

export const PdfPreview = ({ fileUrl, title, trigger }: PdfPreviewProps) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  // La plupart des téléphones n'affichent pas un PDF dans une page, ou seulement sa première feuille.
  const [isPhone] = useState(
    () => navigator.pdfViewerEnabled === false || window.matchMedia('(pointer: coarse)').matches,
  );

  const openFile = async () => {
    // L'onglet doit s'ouvrir pendant le clic, sinon le navigateur le bloque.
    const tab = window.open('', '_blank');
    try {
      const url = await createDocumentSignedUrl(fileUrl);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else window.location.href = url;
    } catch {
      tab?.close();
      setError(true);
    }
  };

  useEffect(() => {
    if (!isOpen || isPhone) return;

    let cancelled = false;
    let objectUrl: string | null = null;
    setLoading(true);
    setError(false);
    setPreviewUrl(null);

    const loadPreview = async () => {
      try {
        const signedUrl = await createDocumentSignedUrl(fileUrl);
        const response = await fetch(signedUrl);
        if (!response.ok) throw new Error('document_preview_unavailable');
        const blob = new Blob([await response.arrayBuffer()], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setPreviewUrl(objectUrl);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPreview();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isOpen, isPhone, fileUrl]);

  const defaultTrigger = (
    <Button className="bg-academic-blue hover:bg-blue-700 text-white">
      <FileText className="h-4 w-4 mr-2" />
      Prévisualiser
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent
        className={`${isFullscreen ? 'max-w-[95vw] max-h-[95vh] w-[95vw] h-[95vh]' : 'max-w-4xl max-h-[85vh]'} p-0`}
      >
        <DialogHeader className="p-4 border-b flex flex-row items-center justify-between">
          <DialogTitle className="text-lg font-semibold truncate pr-4">{title}</DialogTitle>
          {!isPhone && (
            <Button
              variant="ghost"
              size="icon"
              className="mr-8"
              aria-label={isFullscreen ? 'Réduire' : 'Agrandir'}
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          )}
        </DialogHeader>
        <div className={`${isPhone ? 'h-auto' : isFullscreen ? 'h-[calc(95vh-80px)]' : 'h-[70vh]'} w-full`}>
          {isPhone && (
            <div className="p-6 text-center">
              <p className="mb-4 text-academic-slate">Le PDF s'ouvre dans un nouvel onglet, avec le lecteur de votre appareil.</p>
              <Button onClick={openFile} className="bg-academic-blue hover:bg-blue-700 text-white">
                <ExternalLink className="h-4 w-4 mr-2" /> Lire le PDF
              </Button>
            </div>
          )}
          {loading && <p className="p-6 text-sm text-muted-foreground">Chargement du PDF...</p>}
          {error && <p className="p-6 text-sm text-muted-foreground">Impossible de charger ce PDF.</p>}
          {previewUrl && (
            <iframe
              src={`${previewUrl}#toolbar=1&navpanes=0&scrollbar=1`}
              className="w-full h-full border-0"
              title={title}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
