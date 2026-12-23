export const APP_NAME = 'Lock Room'
export const TITLE_SEPARATOR = ' | '

export function formatPageTitle(page?: string): string {
  const clean = page?.trim()
  return clean ? `${clean}${TITLE_SEPARATOR}${APP_NAME}` : APP_NAME
}
