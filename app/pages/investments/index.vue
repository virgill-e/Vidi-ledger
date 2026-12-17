<template>
  <div>
    <SheetHeader title="Investissements" back-to="/">
      <template #action>
        <NuxtLink v-if="buyCategory" :to="`/invest/${buyCategory.id}`" class="size-11 rounded-full bg-primary text-white flex items-center justify-center active:scale-[0.96] transition-[transform,opacity] shadow-lg shadow-primary/30" aria-label="Nouvel achat">
          <Icon name="lucide:plus" class="size-6" />
        </NuxtLink>
      </template>
    </SheetHeader>

    <div class="px-4 flex flex-col gap-6">
      <div v-if="!assets.length" class="bg-surface rounded-2xl p-6 text-center flex flex-col items-center gap-3">
        <Icon name="lucide:chart-line" class="size-10 text-primary" />
        <p class="text-ink-muted">Aucun investissement. Ajoute un achat avec + → Investissement.</p>
      </div>

      <template v-else>
        <div class="bg-surface rounded-2xl p-4 text-center">
          <p class="text-sm text-ink-muted font-medium">Prix de revient des positions</p>
          <p class="text-4xl font-light tracking-tight tabular-nums">{{ formatMoney(totalCost) }}</p>
        </div>

        <div class="bg-surface rounded-2xl p-4 flex flex-col gap-4">
            <div class="flex items-center justify-between gap-2">
              <button type="button" class="size-11 rounded-full flex items-center justify-center hover:bg-surface-muted active:scale-[0.96] transition-[transform,background-color] disabled:opacity-30" :disabled="periodIndex === 0" aria-label="Période précédente" @click="periodIndex--">
                <Icon name="lucide:chevron-left" class="size-5" />
              </button>
              <div class="text-center">
                <p class="font-semibold">Revenus {{ period === 'all' ? 'depuis le début' : period }}</p>
                <p v-if="period === currentYear" class="text-[12px] text-ink-muted">depuis le 1er janvier</p>
              </div>
              <button type="button" class="size-11 rounded-full flex items-center justify-center hover:bg-surface-muted active:scale-[0.96] transition-[transform,background-color] disabled:opacity-30" :disabled="periodIndex === periods.length - 1" aria-label="Période suivante" @click="periodIndex++">
                <Icon name="lucide:chevron-right" class="size-5" />
              </button>
            </div>
            <p :class="['text-center text-3xl font-light tracking-tight tabular-nums', toneClass(income.total)]">{{ formatMoney(income.total, { signed: true }) }}</p>
            <div class="grid grid-cols-2 gap-4">
              <MetricCell label="Plus-values réalisées" :value="formatMoney(income.realized, { signed: true })" :tone="income.realized" />
              <MetricCell label="Dividendes" :value="formatMoney(income.dividends)" />
            </div>
        </div>

        <UiGroup :title="period === 'all' ? 'Détail par actif' : `Détail ${period}`">
          <p v-if="!income.rows.length" class="px-4 py-3 text-sm text-ink-muted">
            Aucune vente ni dividende {{ period === 'all' ? 'pour l\'instant' : `en ${period}` }}.
          </p>
          <NuxtLink v-for="r in income.rows" :key="r.asset.id" :to="`/investments/${r.asset.id}`" class="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 active:bg-surface-muted">
            <span class="grow min-w-0">
              <span class="block truncate">{{ r.asset.name }}</span>
              <span class="block text-[13px] text-ink-muted">{{ incomeDetail(r) }}</span>
            </span>
            <span :class="['tabular-nums font-medium shrink-0', toneClass(r.total)]">{{ formatMoney(r.total, { signed: true }) }}</span>
          </NuxtLink>
        </UiGroup>

        <UiGroup v-if="open.length" title="Positions">
          <NuxtLink v-for="a in open" :key="a.id" :to="`/investments/${a.id}`" class="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 active:bg-surface-muted">
            <span class="grow min-w-0">
              <span class="block truncate font-medium">{{ a.name }}<span v-if="a.ticker" class="text-ink-muted font-normal"> · {{ a.ticker }}</span></span>
              <span class="block text-[13px] text-ink-muted truncate tabular-nums">{{ formatQuantity(a.position.quantity) }} part(s) · PRU {{ formatUnitPrice(a.position.averageCost!) }}</span>
            </span>
            <span class="tabular-nums font-semibold shrink-0">{{ formatMoney(a.position.costBasis) }}</span>
          </NuxtLink>
        </UiGroup>

        <UiGroup v-if="closed.length" title="Positions clôturées">
          <NuxtLink v-for="a in closed" :key="a.id" :to="`/investments/${a.id}`" class="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 active:bg-surface-muted">
            <span class="grow min-w-0">
              <span class="block truncate">{{ a.name }}</span>
              <span class="block text-[13px] text-ink-muted">{{ closedDetail(a) }}</span>
            </span>
            <span :class="['text-right shrink-0 tabular-nums', toneClass(a.result.result)]">
              <span class="block font-medium">{{ formatMoney(a.result.result, { signed: true }) }}</span>
              <span v-if="a.result.rate !== null" class="block text-[13px]">{{ formatPercent(a.result.rate) }}</span>
            </span>
          </NuxtLink>
        </UiGroup>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'sheet', middleware: 'wallet' });

const { formatMoney, formatUnitPrice, formatQuantity, formatPercent } = useFormat();
const { categories, ensureLoaded } = useCategories();
const [assets] = await Promise.all([useRequestFetch()<AssetSummary[]>('/api/assets'), ensureLoaded()]);
const buyCategory = computed(() => categories.value?.find((c) => c.isInvestment && c.kind === 'expense' && !c.archivedAt));

const open = computed(() => assets.filter((a) => a.position.quantity > 0));
// Closed positions show what they brought in, dividends included, and its share of what was bought.
const closed = computed(() => assets.filter((a) => a.position.quantity === 0).map((a) => ({ ...a, result: realizedReturn(a.position) })));
const closedDetail = (a: AssetSummary) => [
  a.position.openedOn && a.position.closedOn ? `Détenue ${durationLabel(a.position.openedOn, a.position.closedOn)}` : null,
  a.position.dividends ? `dont ${formatMoney(a.position.dividends)} de dividendes` : null,
].filter(Boolean).join(' · ');
const totalCost = computed(() => open.value.reduce((s, a) => s + a.position.costBasis, 0));

// Income of a period: realized gains of its sales (at the PRU of the moment) and dividends paid,
// per calendar year or since the beginning. Defaults to the current year.
const { wallet } = useWallet();
const currentYear = todayIn(wallet.value!.timezone).slice(0, 4);
const periods = [...new Set([currentYear, ...assets.flatMap((a) => Object.keys(a.position.yearly))])].sort().concat('all');
const periodIndex = ref(periods.indexOf(currentYear));
const period = computed(() => periods[periodIndex.value]!);

const income = computed(() => {
  const rows = assets
    .map((asset) => {
      const y = period.value === 'all'
        ? { realized: asset.position.realizedPnL, dividends: asset.position.dividends }
        : asset.position.yearly[period.value] ?? { realized: 0, dividends: 0 };
      return { asset, ...y, total: y.realized + y.dividends };
    })
    .filter((r) => r.realized !== 0 || r.dividends !== 0)
    .sort((a, b) => b.total - a.total);
  const realized = rows.reduce((s, r) => s + r.realized, 0);
  const dividends = rows.reduce((s, r) => s + r.dividends, 0);
  return { rows, realized, dividends, total: realized + dividends };
});
const incomeDetail = (r: { realized: number; dividends: number }) => [
  r.realized ? `plus-value ${formatMoney(r.realized, { signed: true })}` : null,
  r.dividends ? `dividendes ${formatMoney(r.dividends)}` : null,
].filter(Boolean).join(' · ');

const toneClass = (cents: number) => (cents > 0 ? 'text-positive' : cents < 0 ? 'text-negative' : 'text-ink-muted');
</script>
