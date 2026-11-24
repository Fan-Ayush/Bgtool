export async function downloadImage(url, fileName) {
  if (!url) return
  try {
    const blob = await fetch(url).then((response) => response.blob())
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(objectUrl)
  } catch {
    window.open(url, '_blank', 'noopener')
  }
}

export const baseNameOf = (name) =>
  (name || 'bgtool-cutout').replace(/\.[^/.]+$/, '') || 'bgtool-cutout'
