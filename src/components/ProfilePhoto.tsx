import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MemberAvatar } from '@/components/MemberAvatar';
import { toast } from '@/hooks/use-toast';
import { useMemberPhoto } from '@/hooks/useMemberPhoto';
import { supabase } from '@/integrations/supabase/client';
import { fileToPhoto } from '@/lib/photo';

/** Photo du membre connecté, avec les boutons pour l'ajouter, la changer ou la retirer. */
export const ProfilePhoto = ({ userId, name }: { userId: string; name: string }) => {
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const photo = useMemberPhoto(userId);

  const fail = (description: string) =>
    toast({ title: 'Photo non enregistrée', description, variant: 'destructive' });

  const save = async (value: string | null) => {
    const { error } = await supabase.rpc('set_profile_photo', { _photo: value });
    if (error) {
      fail(error.code === 'PGRST202'
        ? "Les photos ne sont pas encore activées sur le site. Réessayez un peu plus tard."
        : 'Vérifiez votre connexion, puis réessayez.');
      return;
    }
    queryClient.setQueryData(['member-photo', userId], value);
    toast({ title: value ? 'Photo enregistrée' : 'Photo retirée' });
  };

  const choose = async (file?: File) => {
    if (!file) return;
    setSaving(true);
    try {
      const value = await fileToPhoto(file).catch(() => null);
      if (value) await save(value);
      else fail("Ce fichier n'a pas pu être lu. Choisissez une image JPG ou PNG.");
    } finally {
      setSaving(false);
      if (input.current) input.current.value = '';
    }
  };

  const remove = async () => {
    setSaving(true);
    await save(null);
    setSaving(false);
  };

  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <MemberAvatar id={userId} name={name} className="h-20 w-20 text-2xl" />
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Choisir une photo de profil"
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => input.current?.click()}>
        <Camera className="mr-2 h-4 w-4" />
        {saving ? 'Envoi…' : photo ? 'Changer' : 'Ajouter une photo'}
      </Button>
      {photo && !saving && (
        <button type="button" onClick={remove} className="text-sm text-academic-slate underline">Retirer</button>
      )}
    </div>
  );
};
