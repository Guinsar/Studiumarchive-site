import { useState, useEffect } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: {
    full_name: string | null;
  } | null;
}

interface DocumentCommentsProps {
  documentId: string;
}

export const DocumentComments = ({ documentId }: DocumentCommentsProps) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchComments();
  }, [documentId]);

  const fetchComments = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('comments')
      .select('id, content, created_at, user_id')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching comments:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les commentaires.",
        variant: "destructive",
      });
    } else {
      const ids = [...new Set((data || []).map((comment) => comment.user_id))];
      const { data: authors, error: authorError } = ids.length
        ? await supabase.from('public_profiles').select('id, full_name').in('id', ids)
        : { data: [], error: null };
      if (authorError) console.error('Error fetching public authors:', authorError);
      setComments((data || []).map((comment) => ({
        ...comment,
        profiles: authors?.find((author) => author.id === comment.user_id) || null,
      })));
    }
    setIsLoading(false);
  };

  const handleSubmitComment = async () => {
    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour commenter.",
        variant: "destructive",
      });
      return;
    }

    if (!newComment.trim()) {
      toast({
        title: "Commentaire vide",
        description: "Veuillez saisir un commentaire.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          document_id: documentId,
          user_id: user.id,
          content: newComment.trim(),
        });

      if (error) throw error;

      toast({
        title: "Commentaire ajouté",
        description: "Votre commentaire a été publié avec succès.",
      });

      setNewComment('');
      fetchComments();
    } catch (error) {
      console.error('Error submitting comment:', error);
      toast({
        title: "Erreur",
        description: "Impossible de publier votre commentaire.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitials = (name: string | null) => {
    if (name) {
      return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return '?';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-academic-blue" />
        <h3 className="font-semibold">Commentaires ({comments.length})</h3>
      </div>

      {user && (
        <div className="space-y-2">
          <Textarea
            placeholder="Ajouter un commentaire..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="min-h-[80px]"
          />
          <div className="flex justify-end">
            <Button
              onClick={handleSubmitComment}
              disabled={isSubmitting || !newComment.trim()}
              className="bg-academic-blue hover:bg-blue-700"
            >
              <Send className="h-4 w-4 mr-2" />
              Publier
            </Button>
          </div>
        </div>
      )}

      {!user && (
        <p className="text-sm text-muted-foreground">
          Connectez-vous pour laisser un commentaire
        </p>
      )}

      <div className="space-y-4">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Chargement des commentaires...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun commentaire pour le moment</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 p-4 bg-muted/30 rounded-lg">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-academic-blue text-white">
                  {getInitials(comment.profiles?.full_name || null)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">
                    {comment.profiles?.full_name || 'Utilisateur'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-sm">{comment.content}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
