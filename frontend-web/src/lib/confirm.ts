export type ConfirmOptions = {
  title: string
  text?: string
  confirm?: string
  cancel?: string
  danger?: boolean
}



/**
 * Confirmation dans l’interface (jamais la fenêtre du navigateur).
 * `if (!(await askConfirm({ title: 'Supprimer ?' }))) return`
 */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent('brainet:confirm', { detail: { ...options, resolve } }))
  })
}

