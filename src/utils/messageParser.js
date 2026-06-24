
export function parseMessage(content) {
    if (!content || typeof content !== 'string') {
        return [{ type: 'text', content: '' }]
    }

    const blocks = []
    const regex = /```(\w+)\n([\s\S]*?)```/g
    let lastIndex = 0
    let match

    while ((match = regex.exec(content)) !== null) {
        // Capture any text that came before this block
        if (match.index > lastIndex) {
            const text = content.slice(lastIndex, match.index).trim()
            if (text) {
                blocks.push({ type: 'text', content: text })
            }
        }

        const blockType = match[1] // products | product | checkout | tracking
        const rawContent = match[2].trim()

        try {
            const parsed = JSON.parse(rawContent)
            blocks.push({ type: blockType, content: parsed })
        } catch {
            // If JSON parse fails, treat it as plain text
            blocks.push({ type: 'text', content: rawContent })
        }

        lastIndex = match.index + match[0].length
    }

    // Capture any remaining text after the last block
    if (lastIndex < content.length) {
        const text = content.slice(lastIndex).trim()
        if (text) {
            blocks.push({ type: 'text', content: text })
        }
    }

    // If nothing was parsed, return the whole thing as text
    return blocks.length > 0 ? blocks : [{ type: 'text', content }]
}