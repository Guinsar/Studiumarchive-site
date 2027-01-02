import { Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface ConfirmDeleteProps {
  /** Nom du bouton pour un lecteur d'écran. */
  label: string;
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
}

/** Corbeille qui demande confirmation avant d'agir. */
export const ConfirmDelete = ({ label, title, description, action, onConfirm }: ConfirmDeleteProps) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button size="sm" variant="destructive" aria-label={label} className="shrink-0">
        <Trash2 className="h-4 w-4" />
      </Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription className="break-words">{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Annuler</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm}>{action}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
