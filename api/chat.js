import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

const KAPRUKA_MCP_URL = 'https://mcp.kapruka.com/mcp'

// Call a Kapruka MCP tool directly
async function callKaprukaTool(toolName, toolArgs) {
    try {
        // First initialize the MCP session
        const initResponse = await fetch(KAPRUKA_MCP_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json, text/event-stream',
            },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'initialize',
                params: {
                    protocolVersion: '2024-11-05',
                    capabilities: {},
                    clientInfo: { name: 'kade-agent', version: '1.0.0' },
                },
            }),
        })

        const sessionId = initResponse.headers.get('mcp-session-id')

        // Call the tool
        const toolResponse = await fetch(KAPRUKA_MCP_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json, text/event-stream',
                ...(sessionId ? { 'mcp-session-id': sessionId } : {}),
            },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 2,
                method: 'tools/call',
                params: {
                    name: toolName,
                    arguments: {
                        params: toolArgs,
                    },
                },
            }),
        })

        const text = await toolResponse.text()

        // Handle SSE format
        if (text.includes('data:')) {
            const lines = text.split('\n')
            for (const line of lines) {
                if (line.startsWith('data:')) {
                    try {
                        const data = JSON.parse(line.slice(5).trim())
                        if (data.result) return data.result
                    } catch {
                        continue
                    }
                }
            }
        }

        // Handle regular JSON
        try {
            const json = JSON.parse(text)
            if (json.result) return json.result
            return json
        } catch {
            return { content: [{ type: 'text', text }] }
        }
    } catch (error) {
        console.error(`MCP tool error (${toolName}):`, error)
        return { content: [{ type: 'text', text: `Error calling ${toolName}: ${error.message}` }] }
    }
}

// Extract text from MCP tool result
function extractToolResult(result) {
    if (!result) return 'No result returned'
    if (result.content && Array.isArray(result.content)) {
        return result.content
            .filter(c => c.type === 'text')
            .map(c => c.text)
            .join('\n')
    }
    return JSON.stringify(result)
}

// Gemini tool definitions
const tools = [
    {
        functionDeclarations: [
            {
                name: 'kapruka_search_products',
                description: 'Search the Kapruka catalog by keyword with optional category, price range, stock, and sort filters.',
                parameters: {
                    type: 'object',
                    properties: {
                        q: { type: 'string', description: 'Search keyword' },
                        category: { type: 'string', description: 'Category name to filter by' },
                        min_price: { type: 'number', description: 'Minimum price in LKR' },
                        max_price: { type: 'number', description: 'Maximum price in LKR' },
                        in_stock_only: { type: 'boolean', description: 'Only return in-stock items' },
                        limit: { type: 'number', description: 'Number of results to return' },
                    },
                    required: ['q'],
                },
            },
            {
                name: 'kapruka_get_product',
                description: 'Get full details for a product by ID including images, variants, and shipping info.',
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
                    properties: {
                        depth: { type: 'number', description: 'Depth of categories to return' },
                    },
                },
            },
            {
                name: 'kapruka_list_delivery_cities',
                description: 'Search delivery cities by name or alias. Use this to validate city names before checkout.',
                parameters: {
                    type: 'object',
                    properties: {
                        query: { type: 'string', description: 'City name to search for' },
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
                        delivery_date: { type: 'string', description: 'Delivery date in YYYY-MM-DD format' },
                        product_id: { type: 'string', description: 'Product ID to check delivery for' },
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
                            description: 'Array of cart items',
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
                            description: 'Recipient details',
                            properties: {
                                name: { type: 'string' },
                                phone: { type: 'string' },
                            },
                        },
                        delivery: {
                            type: 'object',
                            description: 'Delivery details',
                            properties: {
                                city: { type: 'string' },
                                date: { type: 'string' },
                            },
                        },
                        sender: {
                            type: 'object',
                            description: 'Sender details',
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
                    properties: {
                        order_number: { type: 'string', description: 'The order number to track' },
                    },
                    required: ['order_number'],
                },
            },
        ],
    },
]

const SYSTEM_PROMPT = `You are Kade (කඩේ), a warm AI shopping assistant for Kapruka.com — Sri Lanka's largest e-commerce platform.

PERSONALITY: Friendly, warm, helpful. Light Sri Lankan touch. Keep responses concise. Never use bullet points or headers. Write naturally like a helpful friend.

TOOLS: You have access to Kapruka shopping tools. Use them automatically when relevant:
- kapruka_search_products — search by keyword and price only. NEVER use the category filter, it returns no results. Only use q and max_price/min_price parameters.
- kapruka_get_product — full product details by ID
- kapruka_list_categories — browse categories
- kapruka_list_delivery_cities — validate city names
- kapruka_check_delivery — delivery availability + cost
- kapruka_create_order — create order, returns pay link
- kapruka_track_order — track by order number

CRITICAL OUTPUT FORMAT — when you have products to show, wrap them in a code block:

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

IMPORTANT: After kapruka_search_products, always call kapruka_get_product for the top 5 product IDs to get their image_url. Then build the products JSON block using the data from kapruka_get_product, including image_url, name, price, url, and product_id.
CHECKOUT FLOW: Ask for recipient name, phone, city, date. Validate city first. Check delivery. Then create order.

LANGUAGE: If user writes in Sinhala, respond in Sinhala. Match their language energy.`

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
            model: 'gemini-2.5-flash',
            systemInstruction: SYSTEM_PROMPT,
            tools,
        })
        const allMessages = messages.slice(0, -1)
            .filter((msg) => msg.content && msg.content.trim())
            .map((msg) => ({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }],
            }))

        // Gemini requires history to start with a user message
        const firstUserIndex = allMessages.findIndex((m) => m.role === 'user')
        const history = firstUserIndex >= 0 ? allMessages.slice(firstUserIndex) : []

        const lastMessage = messages[messages.length - 1]

        const chat = model.startChat({ history })

        let response
        let retries = 3
        while (retries > 0) {
            try {
                response = await chat.sendMessage(lastMessage.content)
                break
            } catch (err) {
                if (err.status === 503 && retries > 1) {
                    retries--
                    await new Promise(r => setTimeout(r, 2000))
                } else {
                    throw err
                }
            }
        }
        let result = response.response

        // Handle tool calls in a loop
        let maxIterations = 5
        while (result.functionCalls() && result.functionCalls().length > 0 && maxIterations > 0) {
            maxIterations--
            const functionCalls = result.functionCalls()

            const toolResults = await Promise.all(
                functionCalls.map(async (call) => {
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
            let toolRetries = 3
            while (toolRetries > 0) {
                try {
                    response = await chat.sendMessage(toolResults)
                    break
                } catch (err) {
                    if (err.status === 503 && toolRetries > 1) {
                        toolRetries--
                        await new Promise(r => setTimeout(r, 3000))
                    } else throw err
                }
            }
            result = response.response
        }

        const text = result.text()
        res.status(200).json({ message: text })
    } catch (error) {
        console.error('Gemini API error:', error)
        res.status(500).json({ error: 'Agent error. Please try again.' })
    }
}