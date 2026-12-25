import { disconnectExtension, getExtensionStatus } from '@/services/extension'

export const extensionQueries = {
  status: () => ({
    queryKey: ['extension', 'status'] as const,
    queryFn: getExtensionStatus,
  }),
}

export const extensionMutations = {
  disconnect: () => ({ mutationFn: disconnectExtension }),
}
