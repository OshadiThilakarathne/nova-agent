import { ExternalLink, CheckCircle, Copy, Clock } from 'lucide-react'
import { useState } from 'react'

export default function CheckoutCard({ data }) {
    const [copied, setCopied] = useState(false)

    if (!data) return null

    const { url, order_number } = data

    const handleCopy = () => {
        navigator.clipboard.writeText(order_number)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="checkout-card">
            <div className="checkout-header">
                <CheckCircle size={20} className="checkout-icon" />
                <span>Order ready to pay</span>
            </div>

            {order_number && (
                <div className="order-number-row">
                    <span className="order-label">Order number</span>
                    <div className="order-number-chip">
                        <span>{order_number}</span>
                        <button
                            className="copy-btn"
                            onClick={handleCopy}
                            title="Copy order number"
                        >
                            {copied ? '✓' : <Copy size={12} />}
                        </button>
                    </div>
                </div>
            )}

            <div className="checkout-notice">
                <Clock size={13} />
                <span>Price locked for 60 minutes. No account needed.</span>
            </div>

            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="pay-btn"
            >
                <span>Pay on Kapruka</span>
                <ExternalLink size={15} />
            </a>
        </div>
    )
}