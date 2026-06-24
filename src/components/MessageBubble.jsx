import { motion } from 'framer-motion'
import { parseMessage } from '../utils/messageParser'
import ProductCarousel from './ProductCarousel'
import ProductCard from './ProductCard'
import CheckoutCard from './CheckoutCard'
import OrderTracker from './OrderTracker'

export default function MessageBubble({ message }) {
    const isUser = message.role === 'user'

    if (isUser) {
        return (
            <motion.div
                className="message-row message-row--user"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
            >
                <div className="bubble bubble--user">{message.content}</div>
            </motion.div>
        )
    }

    const blocks = parseMessage(message.content)

    return (
        <motion.div
            className="message-row message-row--agent"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
        >
            <div className="agent-message-group">
                {blocks.map((block, i) => {
                    if (block.type === 'text') {
                        return (
                            <div key={i} className="bubble bubble--agent">
                                {block.content}
                            </div>
                        )
                    }
                    if (block.type === 'products') {
                        return <ProductCarousel key={i} products={block.content} />
                    }
                    if (block.type === 'product') {
                        return <ProductCard key={i} product={block.content} large />
                    }
                    if (block.type === 'checkout') {
                        return <CheckoutCard key={i} data={block.content} />
                    }
                    if (block.type === 'tracking') {
                        return <OrderTracker key={i} data={block.content} />
                    }
                    return null
                })}
            </div>
        </motion.div>
    )
}