import https from 'https'
import http from 'http'

const unsafeAgent = new https.Agent({ rejectUnauthorized: false })

export default async function handler(req, res) {
    const { url } = req.query

    if (!url) {
        return res.status(400).json({ error: 'url parameter required' })
    }

    const decoded = decodeURIComponent(url)

    const client = decoded.startsWith('https') ? https : http
    const agent = decoded.startsWith('https') ? unsafeAgent : undefined

    client.get(decoded, {
        agent,
        headers: {
            'Referer': 'https://www.kapruka.com/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        }
    }, (imgRes) => {
        if (imgRes.statusCode !== 200) {
            return res.status(imgRes.statusCode).json({ error: 'Failed to fetch image' })
        }
        const contentType = imgRes.headers['content-type'] || 'image/jpeg'
        res.setHeader('Content-Type', contentType)
        res.setHeader('Cache-Control', 'public, max-age=86400')
        imgRes.pipe(res)
    }).on('error', (err) => {
        console.error('Image proxy error:', err.message)
        res.status(500).json({ error: 'Image proxy failed' })
    })
}