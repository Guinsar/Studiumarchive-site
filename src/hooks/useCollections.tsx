import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

export type Collection = Database['public']['Tables']['collections']['Row'];

export const useCollections = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCollections = useCallback(async () => {
    if (!user) {
      setCollections([]);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('collections')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setCollections(data || []);
    } catch (error) {
      console.error('Error fetching collections:', error);
    }
  }, [user]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const createCollection = async (name: string, description?: string, isPublic = false) => {
    if (!user) {
      toast({ title: 'Connexion requise', description: 'Connectez-vous pour créer une collection.', variant: 'destructive' });
      return null;
    }
    try {
      const { data, error } = await supabase
        .from('collections')
        .insert({ user_id: user.id, name, description, is_public: isPublic })
        .select()
        .single();
      if (error) throw error;
      setCollections((prev) => [data, ...prev]);
      toast({ title: 'Collection créée', description: `« ${name} » a été créée.` });
      return data;
    } catch (error) {
      console.error('Error creating collection:', error);
      toast({ title: 'Erreur', description: 'Impossible de créer la collection.', variant: 'destructive' });
      return null;
    }
  };

  const updateCollection = async (id: string, updates: Partial<Pick<Collection, 'name' | 'description' | 'is_public'>>) => {
    try {
      const { error } = await supabase.from('collections').update(updates).eq('id', id);
      if (error) throw error;
      setCollections((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
      toast({ title: 'Collection mise à jour' });
    } catch (error) {
      console.error('Error updating collection:', error);
      toast({ title: 'Erreur', description: 'Mise à jour impossible.', variant: 'destructive' });
    }
  };

  const deleteCollection = async (id: string) => {
    try {
      const { error } = await supabase.from('collections').delete().eq('id', id);
      if (error) throw error;
      setCollections((prev) => prev.filter((c) => c.id !== id));
      toast({ title: 'Collection supprimée', reaction: 'suppression' });
    } catch (error) {
      console.error('Error deleting collection:', error);
      toast({ title: 'Erreur', description: 'Suppression impossible.', variant: 'destructive' });
    }
  };

  const addToCollection = async (collectionId: string, documentId: string) => {
    if (!user) {
      toast({ title: 'Connexion requise', description: 'Connectez-vous pour utiliser les collections.', variant: 'destructive' });
      return false;
    }
    setLoading(true);
    try {
      const { error } = await supabase
        .from('collection_items')
        .insert({ collection_id: collectionId, document_id: documentId, user_id: user.id });
      if (error) {
        if (error.code === '23505') {
          toast({ title: 'Déjà présent', description: 'Ce document est déjà dans cette collection.' });
          return true;
        }
        throw error;
      }
      toast({ title: 'Ajouté à la collection', reaction: 'coeur' });
      return true;
    } catch (error) {
      console.error('Error adding to collection:', error);
      toast({ title: 'Erreur', description: "Impossible d'ajouter le document.", variant: 'destructive' });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const removeFromCollection = async (collectionId: string, documentId: string) => {
    try {
      const { error } = await supabase
        .from('collection_items')
        .delete()
        .eq('collection_id', collectionId)
        .eq('document_id', documentId);
      if (error) throw error;
      toast({ title: 'Retiré de la collection', reaction: 'suppression' });
    } catch (error) {
      console.error('Error removing from collection:', error);
      toast({ title: 'Erreur', description: 'Impossible de retirer le document.', variant: 'destructive' });
    }
  };

  return {
    collections,
    loading,
    fetchCollections,
    createCollection,
    updateCollection,
    deleteCollection,
    addToCollection,
    removeFromCollection,
  };
};
