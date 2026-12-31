import { defineMiddleware } from 'astro:middleware'

// Markdown and raw HTML content can't set `loading`, so make images lazy unless the markup says
// otherwise. This has to be in the served HTML: by the time a script runs, downloads have started.
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next()
  if (!response.headers.get('content-type')?.includes('text/html')) return response

  const html = await response.text()
  return new Response(
    html.replace(/<img\b(?![^>]*\sloading=)/g, '<img loading="lazy" decoding="async"'),
    { status: response.status, statusText: response.statusText, headers: response.headers },
  )
})
