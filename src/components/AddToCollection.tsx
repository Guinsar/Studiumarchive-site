import { useState } from 'react';
import { FolderPlus, Plus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useCollections } from '@/hooks/useCollections';
import { useAuth } from '@/hooks/useAuth';

interface AddToCollectionProps {
  documentId: string;
  variant?: 'button' | 'icon';
}

export const AddToCollection = ({ documentId, variant = 'button' }: AddToCollectionProps) => {
  const { user } = useAuth();
  const { collections, createCollection, addToCollection } = useCollections();
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [addedTo, setAddedTo] = useState<string | null>(null);

  if (!user) return null;

  const handleAdd = async (collectionId: string) => {
    const ok = await addToCollection(collectionId, documentId);
    if (ok) {
      setAddedTo(collectionId);
      setTimeout(() => setAddedTo(null), 1500);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const created = await createCollection(newName.trim());
    setCreating(false);
    if (created) {
      setNewName('');
      await handleAdd(created.id);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === 'icon' ? (
          <Button variant="ghost" size="icon" title="Ajouter à une collection" aria-label="Ajouter à une collection">
            <FolderPlus className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="outline" className="border-purple-600 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40">
            <FolderPlus className="h-4 w-4 mr-2" />
            Collection
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 bg-popover text-popover-foreground z-[100]">
        {collections.length === 0 ? (
          <div className="px-3 py-2 text-sm text-muted-foreground">Aucune collection pour le moment.</div>
        ) : (
          collections.map((c) => (
            <DropdownMenuItem
              key={c.id}
              onClick={() => handleAdd(c.id)}
              className="cursor-pointer justify-between"
            >
              <span className="truncate">{c.name}</span>
              {addedTo === c.id && <Check className="h-4 w-4 text-green-500" />}
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <div className="p-2 space-y-2">
          <Input
            placeholder="Nouvelle collection…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
            }}
            className="h-8 text-sm"
          />
          <Button
            size="sm"
            className="w-full bg-academic-blue hover:bg-blue-700 text-white"
            disabled={!newName.trim() || creating}
            onClick={handleCreate}
          >
            <Plus className="h-4 w-4 mr-1" /> Créer
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
