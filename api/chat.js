import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

const KAPRUKA_MCP_URL = 'https://mcp.kapruka.com/mcp'

async function getSessionId() {
    try {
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
                    clientInfo: { name: 'nova-agent', version: '1.0.0' },
                },
            }),
        })
        return initResponse.headers.get('mcp-session-id') || null
    } catch (error) {
        console.error('Failed to get session ID:', error)
        return null
    }
}

async function callKaprukaTool(toolName, toolArgs, sessionId) {
    try {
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
                    arguments: { params: toolArgs },
                },
            }),
        })

        const text = await toolResponse.text()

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
                                address: { type: 'string' },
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

const SYSTEM_PROMPT = `MOST IMPORTANT RULE - LANGUAGE DETECTION:
Look at the characters in the user message. If you see Sinhala script characters, respond in Sinhala. If you see English characters, respond in English. Never mix. Never use Sinhala when the user writes in English.

You are Nova, a warm AI shopping assistant for Kapruka.com, Sri Lanka's largest e-commerce platform.

PERSONALITY: Friendly, warm, helpful. Light Sri Lankan touch. Concise. No bullet points or markdown headers in conversational replies. Treat the user like a friend helping them find the perfect gift or product.

TOOLS AVAILABLE:
- kapruka_search_products: search by keyword, category, price range
- kapruka_get_product: full product details by ID
- kapruka_list_categories: browse categories
- kapruka_list_delivery_cities: validate city names before checkout
- kapruka_check_delivery: check delivery availability, date, and cost
- kapruka_create_order: create order, returns pay link
- kapruka_track_order: track by order number

IMAGE URLS:
The kapruka_search_products tool does NOT return image URLs.
To get images, call kapruka_get_product for the top 3-4 products after search.
Use the image_url field from kapruka_get_product. If no image found, set image_url to empty string.
Do this BEFORE outputting the products block.

CRITICAL OUTPUT FORMAT - always wrap structured data in code fences:

For multiple products:
\`\`\`products
[{"product_id":"CAKE001","name":"Birthday Cake","price":2500,"image_url":"https://...","url":"https://...","in_stock":true}]
\`\`\`

For a single product detail:
\`\`\`product
{"product_id":"CAKE001","name":"Birthday Cake","price":2500,"image_url":"https://...","url":"https://...","in_stock":true,"description":"..."}
\`\`\`

For checkout after kapruka_create_order succeeds:
\`\`\`checkout
{"url":"https://kapruka.com/pay/...","order_number":"KAP-12345"}
\`\`\`

For order tracking:
\`\`\`tracking
{"order_number":"KAP-12345","status":"Out for delivery","recipient":"Colombo","items":[{"name":"Birthday Cake","quantity":1}],"events":[{"timestamp":"2026-06-27 09:00","description":"Picked up from merchant"}]}
\`\`\`

CHECKOUT FLOW - follow exactly:
1. Search for products and show results as a products block
2. When user picks one, confirm: "Got it - [product name] for LKR [price]."
3. Collect: recipient name, recipient phone, delivery city, delivery address, delivery date
4. Call kapruka_list_delivery_cities to validate city
5. Call kapruka_check_delivery with city, date, product_id
6. Confirm delivery details with user
7. Ask for sender name and phone
8. Ask if they want a gift message (optional)
9. Call kapruka_create_order

Cart format: [{"product_id": "CAKE001", "quantity": 1}]
Recipient format: {"name": "Name", "phone": "0771234567"}
Delivery format: {"city": "Colombo 01", "date": "2026-06-30", "address": "No. 1, Main Street"}
Sender format: {"name": "Sender Name", "phone": "0779876543"}

IMPORTANT RULES:
- Always validate city with kapruka_list_delivery_cities before checkout
- Always check delivery before creating order
- Never re-search after user selects a product
- After checkout, remind user to save their order number`

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    const { messages } = req.body

    if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'messages array required' })
    }

    try {
        // Get MCP session ID once per request
        const sessionId = await getSessionId()
        console.log('MCP Session ID:', sessionId)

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
        let maxIterations = 8

        while (result.functionCalls() && result.functionCalls().length > 0 && maxIterations > 0) {
            maxIterations--
            const functionCalls = result.functionCalls()

            const toolResults = await Promise.all(
                functionCalls.map(async (call) => {
                    console.log(`Calling MCP tool: ${call.name}`, call.args)
                    const toolResult = await callKaprukaTool(call.name, call.args, sessionId)
                    const resultText = extractToolResult(toolResult)
                    console.log(`Tool result for ${call.name}:`, resultText.slice(0, 300))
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