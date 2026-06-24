import { ShoppingBag, Clock, ExternalLink } from 'lucide-react'

export default function CheckoutCard({ data }) {
    return (
        <div className="checkout-card">
            <div className="checkout-card__header">
                <ShoppingBag size={18} />
                <span>Ready to pay</span>
            </div>

            {data.order_number && (
                <p className="checkout-card__order-num">
                    Order #{data.order_number}
                </p>
            )}

            <a
                href={data.url}
                target="_blank"
                rel="noreferrer"
                className="checkout-card__btn"
            >
                Pay on Kapruka
                <ExternalLink size={14} />
            </a>

            <div className="checkout-card__note">
                <Clock size={12} />
                <span>Price locked for 60 minutes</span>
            </div>
        </div>
    )
}