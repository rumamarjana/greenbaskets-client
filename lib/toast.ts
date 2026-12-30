import { Toast } from "@base-ui/react/toast"

export type ToastVariant = "success" | "error"

export const toastManager = Toast.createToastManager()

export function showToast(
  variant: ToastVariant,
  title: string,
  description: string,
  id?: string
) {
  toastManager.add({
    id,
    title,
    description,
    type: variant,
    priority: variant === "error" ? "high" : "low",
  })
}
