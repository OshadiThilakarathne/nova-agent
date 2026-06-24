import ProductCard from './ProductCard'

export default function ProductCarousel({ products }) {
    if (!products || products.length === 0) return null

    return (
        <div className="carousel-wrap">
            <div className="carousel">
                {products.map((product, i) => (
                    <ProductCard
                        key={product.product_id || product.id || i}
                        product={product}
                    />
                ))}
            </div>
            {products.length > 2 && (
                <p className="carousel-hint">Scroll for more →</p>
            )}
        </div>
    )
}