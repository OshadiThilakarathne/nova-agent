import { ExternalLink, ShoppingCart } from 'lucide-react'

export default function ProductCard({ product, large = false }) {
    const price = product.price
        ? `Rs. ${Number(product.price).toLocaleString('en-LK')}`
        : null

    const imageUrl =
        product.image_url ||
        product.images?.[0] ||
        product.image ||
        null

    return (
        <div className={`product-card ${large ? 'product-card--large' : ''}`}>
            <div className="product-card__image-wrap">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={product.name}
                        className="product-card__image"
                        loading="lazy"
                    />
                ) : (
                    <div className="product-card__image-placeholder">
                        <ShoppingCart size={24} color="var(--text-muted)" />
                    </div>
                )}
                {product.in_stock === false && (
                    <span className="product-card__badge">Out of stock</span>
                )}
            </div>

            <div className="product-card__body">
                <p className="product-card__name">{product.name}</p>
                {price && <p className="product-card__price">{price}</p>}
                {product.url && (
                    <a
                        href={product.url}
                        target="_blank"
                        rel="noreferrer"
                        className="product-card__link"
                    >
                        View on Kapruka
                        <ExternalLink size={11} />
                    </a>
                )}
            </div>
        </div>
    )
}