import React, { useState } from 'react';
import { Plus, Check } from 'lucide-react';
import { Product } from '../../types';
import { formatPeso, getImageUrl, imageFallback } from '../../utils/api';

interface Props {
  product: Product;
  onAdd?: (product: Product) => Promise<void> | void;
  actionLabel?: string;
}

const ProductCard: React.FC<Props> = ({ product, onAdd, actionLabel = 'Add' }) => {
  const [state, setState] = useState<'idle' | 'adding' | 'added'>('idle');
  const soldOut = product.stock !== undefined && product.stock <= 0;
  const lowStock = !soldOut && product.stock !== undefined && product.stock <= 5;

  const handleAdd = async () => {
    if (!onAdd || state === 'adding') return;
    setState('adding');
    try {
      await onAdd(product);
      setState('added');
      setTimeout(() => setState('idle'), 1400);
    } catch {
      setState('idle');
    }
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-cream-deep">
        <img
          src={getImageUrl(product.image)}
          alt={product.name}
          loading="lazy"
          onError={imageFallback}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${soldOut ? 'grayscale' : ''}`}
        />
        {soldOut && <span className="absolute left-3 top-3 rounded-full bg-ink px-2.5 py-1 text-xs font-medium text-cream">Sold out</span>}
        {lowStock && <span className="absolute left-3 top-3 rounded-full bg-berry-500 px-2.5 py-1 text-xs font-medium text-white">Only {product.stock} left</span>}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold leading-snug">{product.name}</h3>
          <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">{product.description}</p>
        </div>
        <p className="price shrink-0 pt-1 text-[15px] font-medium">{formatPeso(product.price).replace('.00', '')}</p>
      </div>
      {onAdd && (
        <button
          onClick={handleAdd}
          disabled={soldOut || state === 'adding'}
          className={`mt-3 inline-flex h-10 items-center justify-center gap-1.5 rounded-full border text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
            state === 'added' ? 'border-mint-600 bg-mint-600 text-white' : 'border-ink/15 bg-paper hover:border-ink hover:bg-ink hover:text-cream'
          }`}
          aria-label={`${actionLabel} ${product.name}`}
        >
          {state === 'added' ? <><Check className="h-4 w-4" /> Added</> : <><Plus className="h-4 w-4" /> {soldOut ? 'Sold out' : actionLabel}</>}
        </button>
      )}
    </article>
  );
};

export default ProductCard;
