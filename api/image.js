export default async function handler(req, res) {
    const { url } = req.query

    if (!url) {
        return res.status(400).json({ error: 'url parameter required' })
    }

    let target
    try {
        target = new URL(url)
    } catch {
        return res.status(400).json({ error: 'invalid url' })
    }

    // Only proxy Kapruka image hosts over https
    if (target.protocol !== 'https:' || !/(^|\.)kapruka\.com$/.test(target.hostname)) {
        return res.status(403).json({ error: 'host not allowed' })
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10000)

    try {
        const response = await fetch(target.toString(), {
            signal: controller.signal,
            headers: {
                'Referer': 'https://www.kapruka.com/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
        })

        if (!response.ok) {
            return res.status(response.status).json({ error: 'Failed to fetch image' })
        }

        const contentType = response.headers.get('content-type') || ''
        if (!contentType.startsWith('image/')) {
            return res.status(415).json({ error: 'not an image' })
        }

        const buffer = Buffer.from(await response.arrayBuffer())
        if (buffer.length > 5 * 1024 * 1024) {
            return res.status(413).json({ error: 'image too large' })
        }

        res.setHeader('Content-Type', contentType)
        res.setHeader('Cache-Control', 'public, max-age=86400')
        return res.status(200).send(buffer)
    } catch (error) {
        console.error('Image proxy error:', error.message)
        return res.status(502).json({ error: 'Image proxy failed' })
    } finally {
        clearTimeout(timer)
    }
}