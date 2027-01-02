import { signaler } from '@/lib/bonhommes';
import { Twitter, Linkedin, Facebook, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToast } from '@/hooks/use-toast';

interface SocialShareProps {
  title: string;
  description?: string;
  /** Chemin interne à partager ; par défaut, la page affichée. */
  path?: string;
}

export const SocialShare = ({ title, description, path }: SocialShareProps) => {
  const { toast } = useToast();
  const shareUrl = path ? new URL(path, window.location.origin).href : window.location.href;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);
  const encodedDescription = encodeURIComponent(description || '');

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedTitle}`,
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Lien copié",
        reaction: 'partage',
        description: "Le lien a été copié dans le presse-papiers",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de copier le lien",
        variant: "destructive",
      });
    }
  };

  const handleShare = (platform: keyof typeof shareLinks) => {
    signaler('partage');
    window.open(shareLinks[platform], '_blank', 'width=600,height=400');
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">
          <Share2 className="h-4 w-4 mr-2" />
          Partager
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-2" align="end">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-[#1DA1F2] hover:bg-[#1DA1F2]/10"
            onClick={() => handleShare('twitter')}
          >
            <Twitter className="h-4 w-4 mr-2" />
            Twitter
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-[#0A66C2] hover:bg-[#0A66C2]/10"
            onClick={() => handleShare('linkedin')}
          >
            <Linkedin className="h-4 w-4 mr-2" />
            LinkedIn
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-[#1877F2] hover:bg-[#1877F2]/10"
            onClick={() => handleShare('facebook')}
          >
            <Facebook className="h-4 w-4 mr-2" />
            Facebook
          </Button>
          <div className="border-t my-1" />
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={handleCopyLink}
          >
            <Share2 className="h-4 w-4 mr-2" />
            Copier le lien
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};
