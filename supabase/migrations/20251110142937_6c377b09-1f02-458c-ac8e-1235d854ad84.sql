-- Fix security warnings by setting search_path on all functions

-- Update update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Update update_document_rating function
CREATE OR REPLACE FUNCTION public.update_document_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.documents
  SET 
    average_rating = (
      SELECT COALESCE(AVG(rating), 0)
      FROM public.ratings
      WHERE document_id = COALESCE(NEW.document_id, OLD.document_id)
    ),
    ratings_count = (
      SELECT COUNT(*)
      FROM public.ratings
      WHERE document_id = COALESCE(NEW.document_id, OLD.document_id)
    )
  WHERE id = COALESCE(NEW.document_id, OLD.document_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Update update_conversation_replies_count function
CREATE OR REPLACE FUNCTION public.update_conversation_replies_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET replies_count = (
    SELECT COUNT(*)
    FROM public.conversation_messages
    WHERE conversation_id = COALESCE(NEW.conversation_id, OLD.conversation_id)
  )
  WHERE id = COALESCE(NEW.conversation_id, OLD.conversation_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Update update_conversation_likes_count function
CREATE OR REPLACE FUNCTION public.update_conversation_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET likes_count = (
    SELECT COUNT(*)
    FROM public.conversation_likes
    WHERE conversation_id = COALESCE(NEW.conversation_id, OLD.conversation_id)
  )
  WHERE id = COALESCE(NEW.conversation_id, OLD.conversation_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;