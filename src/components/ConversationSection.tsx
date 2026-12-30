import { usePhrase } from '@/hooks/usePhrase';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, MessageCircle, Pin, Send, Plus, Search, Clock, Heart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { MemberAvatar } from './MemberAvatar';
import { LikeButton } from './LikeButton';
import { NewConversationDialog } from './NewConversationDialog';
import { useMemberNames } from '@/hooks/useMemberNames';
import { useUserRole } from '@/hooks/useUserRole';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

type Conversation = Database['public']['Tables']['conversations']['Row'];
type ConversationMessage = Database['public']['Tables']['conversation_messages']['Row'];

export const ConversationSection = () => {
  const intro = usePhrase('conversations');
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedConversation = searchParams.get('conversation');
  const setSelectedConversation = (id: string) => setSearchParams({ tab: 'conversations', conversation: id });
  const [newMessage, setNewMessage] = useState('');
  const [showNewTopicForm, setShowNewTopicForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const { toast } = useToast();

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    setMessages([]);
    if (selectedConversation) {
      fetchMessages(selectedConversation);
    }
  }, [selectedConversation]);

  const fetchConversations = async () => {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setConversations(data || []);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les conversations",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const { data, error } = await supabase
        .from('conversation_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les messages",
        variant: "destructive",
      });
    }
  };

  const categories = ['all', 'Sciences Sociales', 'Outils', 'Recherche', 'Méthodologie', 'Technologie'];

  const filteredConversations = conversations.filter(conv => {
    const matchesSearch = conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (conv.tags || []).some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || conv.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !user) {
      if (!user) {
        toast({
          title: "Authentification requise",
          description: "Vous devez être connecté pour envoyer un message.",
          variant: "destructive",
        });
      }
      return;
    }

    try {
      const { error } = await supabase
        .from('conversation_messages')
        .insert({
          conversation_id: selectedConversation,
          user_id: user.id,
          content: newMessage,
        });

      if (error) throw error;

      setNewMessage('');
      fetchMessages(selectedConversation);
      fetchConversations();

      toast({
        title: "Message envoyé",
        description: "Votre message a été publié avec succès.",
      });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer le message",
        variant: "destructive",
      });
    }
  };

  const setWeeklyQuestion = async (id: string | null) => {
    const { error } = await supabase.rpc('set_weekly_question', { _conversation_id: id });
    if (error) {
      toast({ title: 'Erreur', description: "La question de la semaine n'a pas changé.", variant: 'destructive' });
      return;
    }
    toast({ title: id ? "Question affichée sur l'accueil" : "Question retirée de l'accueil" });
    fetchConversations();
  };

  const nameOf = useMemberNames([...conversations, ...messages].map((item) => item.user_id));
  const selectedConv = conversations.find(c => c.id === selectedConversation);

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-academic-slate">Chargement des conversations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de la section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl text-academic-navy mb-2">Conversations</h2>
          <p className="text-academic-slate">
            {intro}
          </p>
        </div>
        <Button 
          onClick={() => setShowNewTopicForm(true)}
          className="bg-academic-blue hover:bg-academic-blue/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nouveau sujet
        </Button>
      </div>

      <NewConversationDialog
        open={showNewTopicForm}
        onOpenChange={setShowNewTopicForm}
        categories={categories.filter((category) => category !== 'all')}
        onCreated={(id) => {
          fetchConversations();
          setSelectedConversation(id);
        }}
      />

      {/* Barre de recherche et filtres */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Rechercher dans les conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2 border rounded-lg bg-white"
        >
          {categories.map(cat => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'Toutes les catégories' : cat}
            </option>
          ))}
        </select>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Liste des conversations */}
        <div className={`lg:col-span-1 space-y-4 ${selectedConv ? 'hidden lg:block' : ''}`}>
          <h3 className="font-semibold text-lg text-academic-navy">Discussions actives</h3>
          {filteredConversations.length === 0 && (
            <p className="text-sm text-academic-slate">Aucune conversation pour le moment.</p>
          )}
          {filteredConversations.map((conversation) => (
            <Card 
              key={conversation.id} 
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedConversation === conversation.id ? 'ring-2 ring-academic-blue' : ''
              }`}
              onClick={() => setSelectedConversation(conversation.id)}
            >
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-academic-navy line-clamp-2">
                      {conversation.title}
                    </h4>
                    {conversation.pinned_at && (
                      <Badge className="mr-1 mt-1 border-0 bg-[#be123c] text-xs text-white hover:bg-[#be123c]">
                        Question de la semaine
                      </Badge>
                    )}
                    {conversation.category && (
                      <Badge variant="secondary" className="mt-1 text-xs">
                        {conversation.category}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-academic-slate">
                    <div className="flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" />
                      {conversation.replies_count || 0}
                    </div>
                    {(conversation.likes_count || 0) > 0 && (
                      <div className="flex items-center gap-1">
                        <Heart className="w-3 h-3" />
                        {conversation.likes_count}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1 text-xs text-academic-slate">
                    <Clock className="w-3 h-3" />
                    {new Date(conversation.updated_at).toLocaleDateString('fr-FR')}
                  </div>
                  
                  {conversation.tags && conversation.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {conversation.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Zone de conversation */}
        <div className={`lg:col-span-2 ${selectedConv ? '' : 'hidden lg:block'}`}>
          {selectedConv && (
            <Button variant="ghost" className="lg:hidden mb-2" onClick={() => setSearchParams({ tab: 'conversations' })}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Toutes les conversations
            </Button>
          )}
          {selectedConv ? (
            <Card className="h-[600px] flex flex-col">
              <CardHeader className="border-b">
                <CardTitle className="text-xl text-academic-navy">
                  {selectedConv.title}
                </CardTitle>
                <p className="text-sm text-academic-slate">Sujet ouvert par {nameOf(selectedConv.user_id)}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {selectedConv.category && (
                    <Badge className="bg-academic-blue/10 text-academic-blue">
                      {selectedConv.category}
                    </Badge>
                  )}
                  <div className="ml-auto flex items-center gap-3">
                    <span className="text-sm text-academic-slate">
                      {selectedConv.replies_count || 0} réponse{(selectedConv.replies_count || 0) > 1 ? 's' : ''}
                    </span>
                    <LikeButton
                      conversationId={selectedConv.id}
                      count={selectedConv.likes_count || 0}
                      onChanged={fetchConversations}
                    />
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-auto self-start whitespace-normal text-left"
                    onClick={() => setWeeklyQuestion(selectedConv.pinned_at ? null : selectedConv.id)}
                  >
                    <Pin className="mr-2 h-4 w-4" />
                    {selectedConv.pinned_at ? "Retirer de l'accueil" : 'En faire la question de la semaine'}
                  </Button>
                )}
                {selectedConv.description && (
                  <p className="text-sm text-academic-slate mt-2">{selectedConv.description}</p>
                )}
              </CardHeader>

              <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((message) => (
                  <div key={message.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MemberAvatar id={message.user_id} name={nameOf(message.user_id)} className="h-8 w-8 text-xs" />
                        <span className="text-sm text-academic-slate">
                          <strong className="font-medium text-academic-navy">{nameOf(message.user_id)}</strong>
                          {' · '}
                          {new Date(message.created_at).toLocaleString('fr-FR')}
                        </span>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3 ml-10">
                      <p className="text-academic-slate whitespace-pre-wrap break-words">{message.content}</p>
                    </div>
                  </div>
                ))}
              </CardContent>

              <div className="border-t p-4">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Rédigez votre réponse..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="resize-none"
                    rows={3}
                  />
                  <Button 
                    onClick={handleSendMessage}
                    className="bg-academic-blue hover:bg-academic-blue/90"
                    disabled={!newMessage.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="h-[600px] flex items-center justify-center">
              <div className="text-center space-y-4">
                <MessageCircle className="w-16 h-16 text-gray-300 mx-auto" />
                <div>
                  <h3 className="text-lg font-medium text-academic-navy">
                    Sélectionnez une conversation
                  </h3>
                  <p className="text-academic-slate">
                    Choisissez une discussion pour participer
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
