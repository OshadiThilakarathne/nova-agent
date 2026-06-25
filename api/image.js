export default async function handler(req, res) {
    const { url } = req.query

    if (!url) {
        return res.status(400).json({ error: 'url parameter required' })
    }

    try {
        const response = await fetch(decodeURIComponent(url), {
            headers: {
                'Referer': 'https://www.kapruka.com/',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
        })

        if (!response.ok) {
            return res.status(response.status).json({ error: 'Failed to fetch image' })
        }

        const contentType = response.headers.get('content-type') || 'image/jpeg'
        const buffer = await response.arrayBuffer()

        res.setHeader('Content-Type', contentType)
        res.setHeader('Cache-Control', 'public, max-age=86400')
        res.status(200).send(Buffer.from(buffer))
    } catch (error) {
        console.error('Image proxy error:', error)
        res.status(500).json({ error: 'Image proxy failed' })
    }
}