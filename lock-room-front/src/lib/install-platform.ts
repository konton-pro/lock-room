export function manualInstructions({ userAgent, maxTouchPoints }: Navigator) {
  if (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  )
    return 'No Safari, toque em Compartilhar → Adicionar à Tela de Início → Adicionar.'

  const safari = /Macintosh.*Version\/(\d+).*Safari\//.exec(userAgent)
  if (safari && Number(safari[1]) >= 17)
    return 'No macOS Sonoma 14 ou posterior, abra o Safari e selecione Arquivo → Adicionar ao Dock. Se a opção não aparecer, verifique a versão do macOS.'
  return null
}
