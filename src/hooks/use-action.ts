import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { errorMessage } from '#/components/auth-card'

type ActionResult = { ok: boolean; error?: string }

/**
 * Run a server action from a button: toast the result and refresh the page
 * data. Used by every list page (admin, manage). Returns true on success.
 */
export function useAction() {
  const router = useRouter()
  return async function run(
    action: () => Promise<ActionResult>,
    success: string,
  ): Promise<boolean> {
    try {
      const result = await action()
      if (!result.ok) {
        toast.error(result.error ?? 'Something went wrong.')
        return false
      }
      toast.success(success)
      await router.invalidate()
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    }
  }
}
