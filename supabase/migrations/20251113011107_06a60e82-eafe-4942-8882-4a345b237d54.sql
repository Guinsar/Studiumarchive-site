-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own notifications"
ON public.notifications
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
ON public.notifications
FOR UPDATE
USING (auth.uid() = user_id);

-- Function to create notification for document comments
CREATE OR REPLACE FUNCTION public.notify_document_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  document_owner_id UUID;
  document_title TEXT;
BEGIN
  -- Get document owner and title
  SELECT user_id, title INTO document_owner_id, document_title
  FROM public.documents
  WHERE id = NEW.document_id;
  
  -- Don't notify if commenting on own document
  IF document_owner_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      document_owner_id,
      'comment',
      'Nouveau commentaire',
      'Quelqu''un a commenté votre document "' || document_title || '"',
      '/document/' || NEW.document_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function to create notification for conversation likes
CREATE OR REPLACE FUNCTION public.notify_conversation_like()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  conversation_owner_id UUID;
  conversation_title TEXT;
BEGIN
  -- Get conversation owner and title
  SELECT user_id, title INTO conversation_owner_id, conversation_title
  FROM public.conversations
  WHERE id = NEW.conversation_id;
  
  -- Don't notify if liking own conversation
  IF conversation_owner_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      conversation_owner_id,
      'like',
      'Nouveau like',
      'Quelqu''un a aimé votre conversation "' || conversation_title || '"',
      '/conversation/' || NEW.conversation_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function to create notification for conversation replies
CREATE OR REPLACE FUNCTION public.notify_conversation_reply()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  conversation_owner_id UUID;
  conversation_title TEXT;
BEGIN
  -- Get conversation owner and title
  SELECT user_id, title INTO conversation_owner_id, conversation_title
  FROM public.conversations
  WHERE id = NEW.conversation_id;
  
  -- Don't notify if replying to own conversation
  IF conversation_owner_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      conversation_owner_id,
      'reply',
      'Nouvelle réponse',
      'Quelqu''un a répondu à votre conversation "' || conversation_title || '"',
      '/conversation/' || NEW.conversation_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER on_comment_created
AFTER INSERT ON public.comments
FOR EACH ROW
EXECUTE FUNCTION public.notify_document_comment();

CREATE TRIGGER on_conversation_liked
AFTER INSERT ON public.conversation_likes
FOR EACH ROW
EXECUTE FUNCTION public.notify_conversation_like();

CREATE TRIGGER on_conversation_reply
AFTER INSERT ON public.conversation_messages
FOR EACH ROW
EXECUTE FUNCTION public.notify_conversation_reply();