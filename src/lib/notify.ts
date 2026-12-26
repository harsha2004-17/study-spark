import { toast } from '@/hooks/use-toast';
import { normalizeError, type ErrorContextHint } from '@/lib/errorNormalizer';
import { logger } from '@/lib/logger';

export const notify = {
  success(title: string, description?: string) {
    return toast({
      title,
      description,
      duration: 4000,
    });
  },

  info(title: string, description?: string) {
    return toast({
      title,
      description,
      duration: 4500,
    });
  },

  warning(title: string, description?: string) {
    return toast({
      title,
      description,
      duration: 5000,
    });
  },

  error(
    title: string,
    errorOrMessage?: unknown,
    hint: ErrorContextHint = 'general',
    module = 'ui'
  ) {
    const normalized = normalizeError(errorOrMessage, hint);
    if (errorOrMessage) {
      logger.error(module, normalized.category, normalized.logMessage, {
        safeCode: normalized.safeCode,
        hint,
      });
    }
    return toast({
      variant: 'destructive',
      title,
      description: normalized.userMessage,
      duration: 6000,
    });
  },

  loading(title: string, description?: string) {
    const handle = toast({
      title,
      description,
      duration: 60000,
    });
    return {
      update(nextTitle: string, nextDescription?: string, variant: 'default' | 'destructive' = 'default') {
        handle.update({
          id: handle.id,
          title: nextTitle,
          description: nextDescription,
          variant,
        });
      },
      dismiss: handle.dismiss,
    };
  },
};
