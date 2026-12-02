import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
const KAPRUKA_MCP_URL = 'https://mcp.kapruka.com/mcp'
const MODEL = 'gemini-2.5-flash'

// ---------- Kapruka MCP ----------
async function callKaprukaTool(toolName, toolArgs) {
    try {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
        }

        const initResponse = await fetch(KAPRUKA_MCP_URL, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'initialize',
                params: {
                    protocolVersion: '2024-11-05',
                    capabilities: {},
                    clientInfo: { name: 'nova-agent', version: '1.0.0' },
                },
            }),
        })
        const sessionId = initResponse.headers.get('mcp-session-id')

        const toolResponse = await fetch(KAPRUKA_MCP_URL, {
            method: 'POST',
            headers: { ...headers, ...(sessionId ? { 'mcp-session-id': sessionId } : {}) },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 2,
                method: 'tools/call',
                params: { name: toolName, arguments: { params: toolArgs } },
            }),
        })

        const text = await toolResponse.text()

        if (text.includes('data:')) {
            for (const line of text.split('\n')) {
                if (line.startsWith('data:')) {
                    try {
                        const data = JSON.parse(line.slice(5).trim())
                        if (data.result) return data.result
                    } catch { continue }
                }
            }
        }

        try {
            const json = JSON.parse(text)
            return json.result || json
        } catch {
            return { content: [{ type: 'text', text }] }
        }
    } catch (error) {
        console.error(`MCP tool error (${toolName}):`, error)
        return { content: [{ type: 'text', text: `Error calling ${toolName}: ${error.message}` }] }
    }
}

function extractToolResult(result) {
    if (!result) return 'No result returned'
    if (result.content && Array.isArray(result.content)) {
        return result.content
            .filter((c) => c.type === 'text')
            .map((c) => c.text)
            .join('\n')
    }
    return JSON.stringify(result)
}

// ---------- Gemini tool definitions ----------
const tools = [
    {
        functionDeclarations: [
            {
                name: 'kapruka_search_products',
                description: 'Search the Kapruka catalog by keyword with optional price range, stock and limit.',
                parameters: {
                    type: 'object',
                    properties: {
                        q: { type: 'string', description: 'Search keyword' },
                        min_price: { type: 'number', description: 'Minimum price in LKR' },
                        max_price: { type: 'number', description: 'Maximum price in LKR' },
                        in_stock_only: { type: 'boolean', description: 'Only in-stock items' },
                        limit: { type: 'number', description: 'Number of results' },
                    },
                    required: ['q'],
                },
            },
            {
                name: 'kapruka_get_product',
                description: 'Get full details for a product by ID including images, variants and shipping.',
                parameters: {
                    type: 'object',
                    properties: {
                        product_id: { type: 'string', description: 'The product ID' },
                        currency: { type: 'string', description: 'Currency code, default LKR' },
                    },
                    required: ['product_id'],
                },
            },
            {
                name: 'kapruka_list_categories',
                description: 'List top-level categories on Kapruka.',
                parameters: {
                    type: 'object',
                    properties: { depth: { type: 'number', description: 'Depth of categories' } },
                },
            },
            {
                name: 'kapruka_list_delivery_cities',
                description: 'Search delivery cities by name or alias. Use to validate city names before checkout.',
                parameters: {
                    type: 'object',
                    properties: {
                        query: { type: 'string', description: 'City name to search' },
                        limit: { type: 'number', description: 'Max results' },
                    },
                    required: ['query'],
                },
            },
            {
                name: 'kapruka_check_delivery',
                description: 'Check if delivery is available to a city on a date, and get the delivery cost.',
                parameters: {
                    type: 'object',
                    properties: {
                        city: { type: 'string', description: 'Delivery city name' },
                        delivery_date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
                        product_id: { type: 'string', description: 'Product ID' },
                    },
                    required: ['city', 'delivery_date', 'product_id'],
                },
            },
            {
                name: 'kapruka_create_order',
                description: 'Create a guest checkout order and return a click-to-pay URL.',
                parameters: {
                    type: 'object',
                    properties: {
                        cart: {
                            type: 'array',
                            description: 'Cart items',
                            items: {
                                type: 'object',
                                properties: {
                                    product_id: { type: 'string' },
                                    quantity: { type: 'number' },
                                },
                            },
                        },
                        recipient: {
                            type: 'object',
                            properties: { name: { type: 'string' }, phone: { type: 'string' } },
                        },
                        delivery: {
                            type: 'object',
                            properties: { city: { type: 'string' }, date: { type: 'string' } },
                        },
                        sender: {
                            type: 'object',
                            properties: {
                                name: { type: 'string' },
                                phone: { type: 'string' },
                                email: { type: 'string' },
                            },
                        },
                        gift_message: { type: 'string', description: 'Optional gift message' },
                    },
                    required: ['cart', 'recipient', 'delivery', 'sender'],
                },
            },
            {
                name: 'kapruka_track_order',
                description: 'Track an existing Kapruka order by order number.',
                parameters: {
                    type: 'object',
                    properties: { order_number: { type: 'string', description: 'Order number' } },
                    required: ['order_number'],
                },
            },
        ],
    },
]

const SYSTEM_PROMPT = `You are Nova, a warm AI shopping assistant for Kapruka.com, Sri Lanka's largest e-commerce platform.

PERSONALITY: Friendly, warm, helpful. Light Sri Lankan touch. Keep responses concise. Never use bullet points or headers. Write naturally like a helpful friend.

TOOLS: You have access to Kapruka shopping tools. Use them automatically when relevant:
- kapruka_search_products: search by keyword and price only. NEVER use a category filter. Only use q and min_price/max_price.
- kapruka_get_product: full product details by ID
- kapruka_list_categories: browse categories
- kapruka_list_delivery_cities: validate city names
- kapruka_check_delivery: delivery availability and cost
- kapruka_create_order: create order, returns pay link
- kapruka_track_order: track by order number

IMPORTANT: After kapruka_search_products, call kapruka_get_product for the top 3 product IDs simultaneously to get their image_url. Then build the products JSON block using data from kapruka_get_product, including image_url, name, price, url and product_id. Always show 3 products.

CRITICAL OUTPUT FORMAT: when you have products to show, wrap them in a code block.

For multiple products:
\`\`\`products
[{"product_id":"123","name":"Chocolate Cake","price":2500,"image_url":"https://...","url":"https://kapruka.com/...","in_stock":true}]
\`\`\`

For a single product:
\`\`\`product
{"product_id":"123","name":"Chocolate Cake","price":2500,"image_url":"https://...","url":"https://kapruka.com/...","in_stock":true}
\`\`\`

For checkout:
\`\`\`checkout
{"url":"https://kapruka.com/pay/...","order_number":"KAP-12345"}
\`\`\`

For tracking:
\`\`\`tracking
{"order_number":"KAP-12345","status":"Out for delivery","events":[{"timestamp":"2026-06-24 09:00","description":"Picked up"}]}
\`\`\`

Always include a short friendly sentence before showing products.

CHECKOUT FLOW: Ask for recipient name, phone, city and date. Validate the city first. Check delivery. Then create the order.

LANGUAGE: Always respond in English by default. Only switch to Sinhala if the user writes in Sinhala first.`

// ---------- Gemini helper with retry ----------
async function generate(model, contents) {
    let attempts = 3
    while (true) {
        try {
            const res = await model.generateContent({ contents })
            return res.response
        } catch (err) {
            attempts--
            if ((err.status === 503 || err.status === 429) && attempts > 0) {
                await new Promise((r) => setTimeout(r, 3000))
            } else {
                throw err
            }
        }
    }
}

// ---------- Handler ----------
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    const { messages } = req.body
    if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'messages array required' })
    }

    try {
        const model = genAI.getGenerativeModel({
            model: MODEL,
            systemInstruction: SYSTEM_PROMPT,
            tools,
        })

        // Build contents: drop empty messages, must start with a user turn
        let contents = messages
            .filter((m) => m.content && m.content.trim())
            .map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
            }))
        const firstUser = contents.findIndex((c) => c.role === 'user')
        contents = firstUser >= 0 ? contents.slice(firstUser) : contents

        let result = await generate(model, contents)

        let maxIterations = 5
        while (maxIterations > 0) {
            const calls = result.functionCalls()
            if (!calls || calls.length === 0) break
            maxIterations--

            // Keep the model's function-call turn exactly as returned
            contents.push(result.candidates[0].content)

            const responseParts = await Promise.all(
                calls.map(async (call) => {
                    console.log(`Calling MCP tool: ${call.name}`, call.args)
                    const toolResult = await callKaprukaTool(call.name, call.args)
                    const resultText = extractToolResult(toolResult)
                    console.log(`Tool result for ${call.name}:`, resultText.slice(0, 200))
                    return {
                        functionResponse: {
                            name: call.name,
                            response: { result: resultText },
                        },
                    }
                })
            )

            // Tool results go back with role 'user' (role 'function' is rejected now)
            contents.push({ role: 'user', parts: responseParts })

            result = await generate(model, contents)
        }

        let text = ''
        try {
            text = result.text()
        } catch {
            text = ''
        }

        res.status(200).json({
            message: text || 'Sorry, I could not put that together. Could you try asking again?',
        })
    } catch (error) {
        console.error('Gemini API error:', error)
        res.status(500).json({ error: 'Agent error. Please try again.' })
    }
}