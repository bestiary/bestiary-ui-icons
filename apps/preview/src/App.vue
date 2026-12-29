<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { catalog, type RawIconCatalogItem } from 'virtual:icons-catalog';
import { Icon } from '@bestiary-ui/icons-vue/Icon';

const search = ref('');
const selectedCategory = ref<string>('all');
const variantFilter = ref<'both' | 'outline' | 'solid'>('both');
const size = ref(28);
const strokeWidth = ref(2);
const absoluteStrokeWidth = ref(false);
const color = ref('#09090b');
const theme = ref<'dark' | 'light'>('light');
const page = ref(1);
const pageSize = ref(80);
const selectedIcon = ref<RawIconCatalogItem | null>(null);
const showPixelGrid = ref(true);
const copiedKey = ref<string | null>(null);

const swatches = ['#f4f4f5', '#09090b', '#38bdf8', '#818cf8', '#34d399', '#fb7185', '#fbbf24'];

const CATEGORY_LABELS: Record<string, string> = {
    accessibility: 'Accessibility',
    account: 'Accounts & access',
    ai: 'AI',
    animals: 'Animals',
    arrows: 'Arrows',
    buildings: 'Buildings',
    charts: 'Charts',
    development: 'Coding & development',
    communication: 'Communication',
    connectivity: 'Connectivity',
    cursors: 'Cursors',
    design: 'Design',
    devices: 'Devices',
    education: 'Education',
    emoji: 'Emoji',
    files: 'File icons',
    finance: 'Finance',
    'food-beverage': 'Food & beverage',
    gaming: 'Gaming',
    home: 'Home',
    layout: 'Layout',
    'letters-digits': 'Letters & digits',
    logistics: 'Logistics',
    mail: 'Mail',
    math: 'Mathematics',
    medical: 'Medical',
    multimedia: 'Multimedia',
    nature: 'Nature',
    navigation: 'Navigation & places',
    notifications: 'Notifications',
    people: 'People',
    photography: 'Photography',
    science: 'Science',
    security: 'Security',
    shapes: 'Shapes',
    shopping: 'Shopping',
    social: 'Social',
    sports: 'Sports',
    sustainability: 'Sustainability',
    text: 'Text formatting',
    time: 'Time & calendar',
    tools: 'Tools',
    transportation: 'Transportation',
    travel: 'Travel',
    weather: 'Weather',
};

function formatCategoryLabel(slug: string): string {
    if (CATEGORY_LABELS[slug]) return CATEGORY_LABELS[slug];
    return slug
        .split('-')
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(' ');
}

const categories = computed(() => {
    const counts = new Map<string, number>();
    for (const item of catalog) {
        for (const cat of item.categories) {
            counts.set(cat, (counts.get(cat) ?? 0) + 1);
        }
    }
    return Array.from(counts.entries())
        .map(([slug, count]) => ({ slug, label: formatCategoryLabel(slug), count }))
        .sort((a, b) => a.label.localeCompare(b.label));
});

const filteredIcons = computed(() => {
    const q = search.value.trim().toLowerCase();
    const cat = selectedCategory.value;

    return catalog.filter((item) => {
        if (cat !== 'all' && !item.categories.includes(cat)) {
            return false;
        }
        if (!q) return true;
        return (
            item.name.includes(q) ||
            item.tags.some((t) => t.toLowerCase().includes(q)) ||
            item.aliases.some((a) => a.toLowerCase().includes(q)) ||
            item.categories.some((c) => c.toLowerCase().includes(q))
        );
    });
});

const totalPages = computed(() =>
    pageSize.value === 0 ? 1 : Math.max(1, Math.ceil(filteredIcons.value.length / pageSize.value)),
);

const visibleIcons = computed(() => {
    if (pageSize.value === 0) return filteredIcons.value;
    const start = (page.value - 1) * pageSize.value;
    return filteredIcons.value.slice(start, start + pageSize.value);
});

watch([search, selectedCategory, pageSize], () => {
    page.value = 1;
});

function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
    if (theme.value === 'dark' && color.value === '#09090b') {
        color.value = '#f4f4f5';
    } else if (theme.value === 'light' && color.value === '#f4f4f5') {
        color.value = '#09090b';
    }
}

async function copyText(text: string, key: string) {
    try {
        await navigator.clipboard.writeText(text);
        copiedKey.value = key;
        setTimeout(() => {
            if (copiedKey.value === key) copiedKey.value = null;
        }, 1500);
    } catch {
        // ignore clipboard errors
    }
}
</script>

<template>
    <div class="app-shell" :class="`theme-${theme}`">
        <header class="topbar">
            <div class="brand">
                <span class="logo-dot" />
                <span class="brand-title">@bestiary-ui/icons</span>
                <span class="badge">Raw /icons</span>
                <span class="stat-pill">{{ filteredIcons.length }} / {{ catalog.length }}</span>
            </div>

            <div class="search-wrap">
                <input
                    v-model="search"
                    type="search"
                    placeholder="Search name, tag, alias, category..."
                    class="search-input"
                />
            </div>

            <div class="toolbar-actions">
                <div class="segmented">
                    <button
                        v-for="mode in ['both', 'outline', 'solid'] as const"
                        :key="mode"
                        type="button"
                        class="seg-btn"
                        :class="{ active: variantFilter === mode }"
                        @click="variantFilter = mode"
                    >
                        {{ mode }}
                    </button>
                </div>

                <button type="button" class="icon-btn" @click="toggleTheme">
                    {{ theme === 'dark' ? 'Light' : 'Dark' }}
                </button>
            </div>
        </header>

        <div class="controls-bar">
            <div class="ctrl">
                <span class="ctrl-label"
                    >Size <strong>{{ size }}px</strong></span
                >
                <input
                    v-model.number="size"
                    type="range"
                    min="16"
                    max="64"
                    step="2"
                    class="slider"
                />
            </div>

            <div class="ctrl">
                <span class="ctrl-label"
                    >Stroke <strong>{{ strokeWidth }}</strong></span
                >
                <input
                    v-model.number="strokeWidth"
                    type="range"
                    min="1"
                    max="3.5"
                    step="0.25"
                    class="slider"
                />
            </div>

            <label class="ctrl-check">
                <input v-model="absoluteStrokeWidth" type="checkbox" />
                <span>Absolute stroke</span>
            </label>

            <div class="ctrl">
                <span class="ctrl-label">Color</span>
                <div class="swatches">
                    <button
                        v-for="sw in swatches"
                        :key="sw"
                        type="button"
                        class="swatch"
                        :class="{ active: color.toLowerCase() === sw }"
                        :style="{ backgroundColor: sw }"
                        @click="color = sw"
                    />
                    <input v-model="color" type="color" class="color-native" />
                </div>
            </div>

            <div class="ctrl ctrl-right">
                <span class="ctrl-label">Per page</span>
                <select v-model.number="pageSize" class="select">
                    <option :value="40">40</option>
                    <option :value="80">80</option>
                    <option :value="160">160</option>
                    <option :value="0">All</option>
                </select>
            </div>
        </div>

        <div class="workspace">
            <aside class="sidebar">
                <div class="sidebar-title">Categories</div>
                <button
                    type="button"
                    class="cat-item"
                    :class="{ active: selectedCategory === 'all' }"
                    @click="selectedCategory = 'all'"
                >
                    <span>All icons</span>
                    <span class="cat-count">{{ catalog.length }}</span>
                </button>
                <button
                    v-for="cat in categories"
                    :key="cat.slug"
                    type="button"
                    class="cat-item"
                    :class="{ active: selectedCategory === cat.slug }"
                    @click="selectedCategory = cat.slug"
                >
                    <span>{{ cat.label }}</span>
                    <span class="cat-count">{{ cat.count }}</span>
                </button>
            </aside>

            <main class="main-area">
                <div v-if="totalPages > 1" class="pagination">
                    <button type="button" class="page-btn" :disabled="page <= 1" @click="page--">
                        ← Prev
                    </button>
                    <span class="page-info">Page {{ page }} of {{ totalPages }}</span>
                    <button
                        type="button"
                        class="page-btn"
                        :disabled="page >= totalPages"
                        @click="page++"
                    >
                        Next →
                    </button>
                </div>

                <div v-if="visibleIcons.length === 0" class="empty-state">
                    No icons match "{{ search }}".
                </div>

                <div v-else class="grid">
                    <button
                        v-for="item in visibleIcons"
                        :key="item.name"
                        type="button"
                        class="card"
                        @click="selectedIcon = item"
                    >
                        <div class="card-preview">
                            <div
                                v-if="
                                    (variantFilter === 'both' || variantFilter === 'outline') &&
                                    item.outline
                                "
                                class="variant-cell"
                            >
                                <Icon
                                    :icon-node="item.outline"
                                    :size="size"
                                    :color="color"
                                    :stroke-width="strokeWidth"
                                    :absolute-stroke-width="absoluteStrokeWidth"
                                />
                                <span v-if="variantFilter === 'both'" class="variant-tag"
                                    >outline</span
                                >
                            </div>

                            <div
                                v-if="
                                    (variantFilter === 'both' || variantFilter === 'solid') &&
                                    item.solid
                                "
                                class="variant-cell"
                            >
                                <Icon
                                    :icon-node="item.solid"
                                    :size="size"
                                    :color="color"
                                    :stroke-width="strokeWidth"
                                    :absolute-stroke-width="absoluteStrokeWidth"
                                />
                                <span v-if="variantFilter === 'both'" class="variant-tag"
                                    >solid</span
                                >
                            </div>
                        </div>

                        <div class="card-footer">
                            <span class="card-name">{{ item.name }}</span>
                            <span
                                v-if="!item.outline || !item.solid"
                                class="warn-dot"
                                title="Missing variant"
                            />
                        </div>
                    </button>
                </div>

                <div v-if="totalPages > 1" class="pagination bottom">
                    <button type="button" class="page-btn" :disabled="page <= 1" @click="page--">
                        ← Prev
                    </button>
                    <span class="page-info">Page {{ page }} of {{ totalPages }}</span>
                    <button
                        type="button"
                        class="page-btn"
                        :disabled="page >= totalPages"
                        @click="page++"
                    >
                        Next →
                    </button>
                </div>
            </main>
        </div>

        <div v-if="selectedIcon" class="modal-backdrop" @click.self="selectedIcon = null">
            <div class="modal">
                <div class="modal-header">
                    <div>
                        <h2 class="modal-title">{{ selectedIcon.name }}</h2>
                        <div class="modal-meta">
                            <span v-for="c in selectedIcon.categories" :key="c" class="chip">
                                {{ formatCategoryLabel(c) }}
                            </span>
                            <span
                                v-for="a in selectedIcon.aliases"
                                :key="a"
                                class="chip chip-alias"
                            >
                                alias: {{ a }}
                            </span>
                        </div>
                    </div>
                    <div class="modal-actions">
                        <label class="ctrl-check">
                            <input v-model="showPixelGrid" type="checkbox" />
                            <span>24×24 grid</span>
                        </label>
                        <button
                            type="button"
                            class="icon-btn"
                            @click="copyText(selectedIcon.name, 'name')"
                        >
                            {{ copiedKey === 'name' ? 'Copied!' : 'Copy name' }}
                        </button>
                        <button type="button" class="icon-btn" @click="selectedIcon = null">
                            ✕
                        </button>
                    </div>
                </div>

                <div class="inspector-stage">
                    <div class="stage-box">
                        <div class="stage-canvas" :class="{ 'with-grid': showPixelGrid }">
                            <Icon
                                v-if="selectedIcon.outline"
                                :icon-node="selectedIcon.outline"
                                :size="96"
                                :color="color"
                                :stroke-width="strokeWidth"
                                :absolute-stroke-width="absoluteStrokeWidth"
                            />
                        </div>
                        <div class="stage-bar">
                            <span>outline.svg</span>
                            <button
                                type="button"
                                class="mini-btn"
                                @click="copyText(selectedIcon.rawOutlineSvg, 'outline')"
                            >
                                {{ copiedKey === 'outline' ? 'Copied!' : 'Copy SVG' }}
                            </button>
                        </div>
                    </div>

                    <div class="stage-box">
                        <div class="stage-canvas" :class="{ 'with-grid': showPixelGrid }">
                            <Icon
                                v-if="selectedIcon.solid"
                                :icon-node="selectedIcon.solid"
                                :size="96"
                                :color="color"
                                :stroke-width="strokeWidth"
                                :absolute-stroke-width="absoluteStrokeWidth"
                            />
                        </div>
                        <div class="stage-bar">
                            <span>solid.svg</span>
                            <button
                                type="button"
                                class="mini-btn"
                                @click="copyText(selectedIcon.rawSolidSvg, 'solid')"
                            >
                                {{ copiedKey === 'solid' ? 'Copied!' : 'Copy SVG' }}
                            </button>
                        </div>
                    </div>
                </div>

                <div v-if="selectedIcon.tags.length > 0" class="tags-row">
                    <span class="tags-label">Tags:</span>
                    <span v-for="t in selectedIcon.tags" :key="t" class="tag-pill">{{ t }}</span>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.app-shell {
    --bg: #09090b;
    --surface: #111114;
    --surface-2: #18181b;
    --border: #27272a;
    --text: #fafafa;
    --muted: #a1a1aa;
    --accent: #38bdf8;
    --accent-soft: rgba(56, 189, 248, 0.14);

    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
    font-family:
        Inter,
        system-ui,
        -apple-system,
        BlinkMacSystemFont,
        'Segoe UI',
        Roboto,
        sans-serif;
}

.app-shell.theme-light {
    --bg: #f4f4f5;
    --surface: #ffffff;
    --surface-2: #fafafa;
    --border: #e4e4e7;
    --text: #09090b;
    --muted: #71717a;
    --accent: #0284c7;
    --accent-soft: rgba(2, 132, 199, 0.12);
}

.topbar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
}

.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
}

.logo-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: var(--accent);
    box-shadow: 0 0 12px var(--accent);
}

.brand-title {
    font-weight: 700;
    font-size: 0.95rem;
    letter-spacing: -0.01em;
}

.badge {
    font-size: 0.72rem;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent);
}

.stat-pill {
    font-size: 0.78rem;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
}

.search-wrap {
    flex: 1;
    max-width: 440px;
}

.search-input {
    width: 100%;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 0.875rem;
    outline: none;
}

.search-input:focus {
    border-color: var(--accent);
}

.toolbar-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-left: auto;
}

.segmented {
    display: inline-flex;
    padding: 3px;
    border-radius: 8px;
    background: var(--surface-2);
    border: 1px solid var(--border);
}

.seg-btn {
    padding: 5px 10px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 500;
    text-transform: capitalize;
    cursor: pointer;
}

.seg-btn.active {
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
}

.icon-btn {
    padding: 7px 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
}

.icon-btn:hover {
    border-color: var(--accent);
}

.controls-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 20px;
    padding: 10px 20px;
    background: var(--surface-2);
    border-bottom: 1px solid var(--border);
}

.ctrl {
    display: flex;
    align-items: center;
    gap: 10px;
}

.ctrl-right {
    margin-left: auto;
}

.ctrl-label {
    font-size: 0.8rem;
    color: var(--muted);
}

.ctrl-label strong {
    color: var(--text);
    font-variant-numeric: tabular-nums;
}

.slider {
    width: 110px;
    accent-color: var(--accent);
    cursor: pointer;
}

.ctrl-check {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.8rem;
    color: var(--muted);
    cursor: pointer;
}

.swatches {
    display: flex;
    align-items: center;
    gap: 6px;
}

.swatch {
    width: 18px;
    height: 18px;
    border-radius: 999px;
    border: 2px solid var(--border);
    cursor: pointer;
    padding: 0;
}

.swatch.active {
    border-color: var(--accent);
    transform: scale(1.12);
}

.color-native {
    width: 24px;
    height: 22px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
}

.select {
    padding: 5px 8px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.8rem;
}

.workspace {
    display: flex;
    align-items: flex-start;
}

.sidebar {
    position: sticky;
    top: 57px;
    width: 230px;
    height: calc(100vh - 57px);
    overflow-y: auto;
    padding: 14px 10px;
    border-right: 1px solid var(--border);
    background: var(--surface);
    flex-shrink: 0;
}

.sidebar-title {
    padding: 0 10px 8px;
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
}

.cat-item {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 10px;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--muted);
    font-size: 0.8125rem;
    text-align: left;
    cursor: pointer;
}

.cat-item:hover {
    background: var(--surface-2);
    color: var(--text);
}

.cat-item.active {
    background: var(--accent-soft);
    color: var(--accent);
    font-weight: 600;
}

.cat-count {
    font-size: 0.72rem;
    opacity: 0.75;
    font-variant-numeric: tabular-nums;
}

.main-area {
    flex: 1;
    min-width: 0;
    padding: 20px;
}

.pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    margin-bottom: 18px;
}

.pagination.bottom {
    margin-top: 22px;
    margin-bottom: 0;
}

.page-btn {
    padding: 6px 12px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.8rem;
    cursor: pointer;
}

.page-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.page-info {
    font-size: 0.8125rem;
    color: var(--muted);
}

.empty-state {
    padding: 64px 20px;
    text-align: center;
    color: var(--muted);
    font-size: 0.95rem;
}

.grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(172px, 1fr));
    gap: 12px;
}

.card {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 16px 12px 12px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: inherit;
    cursor: pointer;
    transition:
        border-color 0.15s,
        transform 0.15s,
        background-color 0.15s;
}

.card:hover {
    border-color: var(--accent);
    transform: translateY(-1px);
    background: var(--surface-2);
}

.card-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20px;
    min-height: 70px;
}

.variant-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
}

.variant-tag {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
}

.card-footer {
    margin-top: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
}

.card-name {
    font-size: 0.78rem;
    font-weight: 500;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.card:hover .card-name {
    color: var(--text);
}

.warn-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: #f59e0b;
}

.modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(0, 0, 0, 0.65);
    backdrop-filter: blur(4px);
}

.modal {
    width: 100%;
    max-width: 680px;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--surface);
    padding: 22px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
}

.modal-title {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
}

.modal-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
}

.chip {
    font-size: 0.72rem;
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--accent-soft);
    color: var(--accent);
}

.chip-alias {
    background: var(--surface-2);
    color: var(--muted);
    border: 1px solid var(--border);
}

.modal-actions {
    display: flex;
    align-items: center;
    gap: 10px;
}

.inspector-stage {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-top: 20px;
}

.stage-box {
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    overflow: hidden;
}

.stage-canvas {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 160px;
}

.stage-canvas.with-grid {
    background-image:
        linear-gradient(to right, rgba(148, 163, 184, 0.1) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(148, 163, 184, 0.1) 1px, transparent 1px);
    background-size: 16px 16px;
}

.stage-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-top: 1px solid var(--border);
    font-size: 0.78rem;
    color: var(--muted);
}

.mini-btn {
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.72rem;
    cursor: pointer;
}

.mini-btn:hover {
    border-color: var(--accent);
}

.tags-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 16px;
}

.tags-label {
    font-size: 0.78rem;
    color: var(--muted);
}

.tag-pill {
    font-size: 0.72rem;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--muted);
}
</style>
