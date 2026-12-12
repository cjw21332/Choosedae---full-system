import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Minus, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import useCustomizeStore, { CustomizationOption, CustomizeOptions } from '../../stores/customizeStore';
import useCartStore, { CustomSundaeSelection } from '../../stores/cartStore';
import { formatPeso } from '../../utils/api';

type StepKey = keyof CustomizeOptions;

const STEPS: { key: StepKey; title: string; rule: string; min: number; max: number }[] = [
  { key: 'bases', title: 'Base', rule: 'Choose 1', min: 1, max: 1 },
  { key: 'flavors', title: 'Flavors', rule: 'Choose 1 to 3', min: 1, max: 3 },
  { key: 'toppings', title: 'Toppings', rule: 'Up to 5, optional', min: 0, max: 5 },
  { key: 'drizzles', title: 'Drizzle', rule: 'Optional', min: 0, max: 1 },
];

const emptySelection: Record<StepKey, string[]> = { bases: [], flavors: [], toppings: [], drizzles: [] };

const Customize: React.FC = () => {
  const { options, isLoading, error, fetchOptions } = useCustomizeStore();
  const { addCustomSundae } = useCartStore();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(emptySelection);
  const [step, setStep] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  const byId = useMemo(() => {
    const map = new Map<string, CustomizationOption>();
    Object.values(options).flat().forEach((o) => map.set(o.id, o));
    return map;
  }, [options]);

  const unitPrice = Object.values(selected).flat().reduce((sum, id) => sum + (byId.get(id)?.price || 0), 0);
  const stepValid = (i: number) => selected[STEPS[i].key].length >= STEPS[i].min;
  const allValid = STEPS.every((_, i) => stepValid(i));
  const current = STEPS[step];

  const toggle = (key: StepKey, id: string) => {
    const rule = STEPS.find((s) => s.key === key)!;
    setSelected((prev) => {
      const list = prev[key];
      if (list.includes(id)) return { ...prev, [key]: list.filter((x) => x !== id) };
      if (rule.max === 1) return { ...prev, [key]: [id] };
      if (list.length >= rule.max) {
        toast.info(`You can pick up to ${rule.max} ${rule.title.toLowerCase()}`, { toastId: 'max' });
        return prev;
      }
      return { ...prev, [key]: [...list, id] };
    });
  };

  const handleAdd = async () => {
    if (!allValid) {
      setStep(STEPS.findIndex((_, i) => !stepValid(i)));
      return;
    }
    const payload: CustomSundaeSelection = {
      base: selected.bases[0],
      flavors: selected.flavors,
      toppings: selected.toppings,
      drizzle: selected.drizzles[0] || null,
    };
    setIsAdding(true);
    try {
      await addCustomSundae(payload, quantity);
      toast.success('Your sundae is in the cart');
      setSelected(emptySelection);
      setQuantity(1);
      setStep(0);
      navigate('/dashboard/cart');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add your sundae');
    } finally {
      setIsAdding(false);
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-ink-soft">{error}</p>
        <Button className="mt-4" variant="outline" onClick={fetchOptions}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-24 pt-10 sm:px-6 lg:grid-cols-[1fr_340px]">
      <div>
        <p className="eyebrow">Build a sundae</p>
        <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">Make it yours</h1>

        <nav className="mt-8 grid grid-cols-4 gap-1 border-b border-line" aria-label="Steps">
          {STEPS.map((s, i) => {
            const done = stepValid(i) && selected[s.key].length > 0;
            return (
              <button
                key={s.key}
                onClick={() => setStep(i)}
                aria-current={i === step ? 'step' : undefined}
                className={`-mb-px flex items-center gap-2 border-b-2 pb-3 text-left text-sm transition-colors ${
                  i === step ? 'border-ink text-ink' : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <span className={`price flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${done ? 'bg-mint-500 text-ink' : i === step ? 'bg-ink text-cream' : 'bg-ink/10'}`}>
                  {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="hidden font-medium sm:inline">{s.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-6 flex items-baseline justify-between">
          <h2 className="text-2xl font-semibold">{current.title}</h2>
          <p className="text-sm text-ink-muted">{current.rule} · {selected[current.key].length} selected</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {isLoading && options[current.key].length === 0
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-cream-deep" />)
            : options[current.key].map((o) => {
                const on = selected[current.key].includes(o.id);
                return (
                  <button
                    key={o.id}
                    onClick={() => toggle(current.key, o.id)}
                    aria-pressed={on}
                    className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                      on ? 'border-ink bg-paper ring-1 ring-ink' : 'border-line bg-paper hover:border-ink/40'
                    }`}
                  >
                    <span className="text-3xl" aria-hidden>{o.emoji || '🍨'}</span>
                    <span className="mt-3 font-medium leading-tight">{o.name}</span>
                    <span className="mt-0.5 text-[13px] text-ink-muted">{o.description}</span>
                    <span className="price mt-3 text-sm">{current.key === 'bases' ? '' : '+'}₱{o.price}</span>
                    {on && (
                      <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-cream">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
        </div>

        <div className="mt-8 flex justify-between">
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>Back</Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!stepValid(step)}>
              {selected[current.key].length === 0 && current.min === 0 ? 'Skip' : 'Next'}: {STEPS[step + 1].title}
            </Button>
          ) : (
            <Button onClick={handleAdd} isLoading={isAdding} disabled={!allValid}>Add to cart · {formatPeso(unitPrice * quantity)}</Button>
          )}
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="panel overflow-hidden">
          <div className="border-b border-dashed border-line px-5 py-4">
            <p className="eyebrow">Your cup</p>
          </div>
          <dl className="space-y-4 px-5 py-4 text-sm">
            {STEPS.map((s, i) => (
              <div key={s.key}>
                <dt className="flex items-center justify-between">
                  <button onClick={() => setStep(i)} className="font-medium hover:underline">{s.title}</button>
                  {!stepValid(i) && <span className="text-xs text-berry-600">needed</span>}
                </dt>
                <dd className="mt-1 space-y-0.5 text-ink-soft">
                  {selected[s.key].length === 0 && <span className="text-ink-muted">—</span>}
                  {selected[s.key].map((id) => {
                    const o = byId.get(id);
                    return o ? (
                      <div key={id} className="flex justify-between gap-3">
                        <span>{o.emoji} {o.name}</span>
                        <span className="price">₱{o.price}</span>
                      </div>
                    ) : null;
                  })}
                </dd>
              </div>
            ))}
          </dl>
          <div className="space-y-4 border-t border-dashed border-line px-5 py-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-soft">Quantity</span>
              <div className="flex items-center rounded-full border border-line">
                <button className="p-2 disabled:opacity-30" onClick={() => setQuantity((q) => q - 1)} disabled={quantity <= 1} aria-label="Fewer"><Minus className="h-4 w-4" /></button>
                <span className="price w-8 text-center" aria-live="polite">{quantity}</span>
                <button className="p-2 disabled:opacity-30" onClick={() => setQuantity((q) => q + 1)} disabled={quantity >= 20} aria-label="More"><Plus className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-medium">Total</span>
              <span className="price text-2xl">{formatPeso(unitPrice * quantity)}</span>
            </div>
            <Button fullWidth size="lg" onClick={handleAdd} isLoading={isAdding} disabled={!allValid}>Add to cart</Button>
            {Object.values(selected).flat().length > 0 && (
              <button onClick={() => { setSelected(emptySelection); setStep(0); }} className="mx-auto flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
                <RotateCcw className="h-3.5 w-3.5" /> Start over
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default Customize;
