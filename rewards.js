/* ─────────────────────────────────────────────────────────────────────────
   UPATREE — Goals and rewards
   The goals reached on stream that are still owed, then everything a goal
   can unlock, tier by tier. Both come from goals.json.
   ───────────────────────────────────────────────────────────────────────── */

(function () {
    'use strict';

    const ROOT = new URL('.', document.currentScript.src);
    const TIERS = [['low', 'Low'], ['med', 'Medium'], ['high', 'High']];

    const status = document.querySelector('#rewards-status');
    const body = document.querySelector('#rewards-body');

    function escapeHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    const tierName = (id) => TIERS.find((t) => t[0] === id)[1];
    const tierCell = (id) => `<td class="goal-tier goal-tier--${id}">${tierName(id)}</td>`;
    const target = (g) => (g.type === 'subs' ? `${g.target} subs` : `$${g.target}`);
    const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    function table(heads, rows) {
        return `
            <table class="goal-table">
                <thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
                <tbody>${rows.join('')}</tbody>
            </table>`;
    }

    function owed(list) {
        if (!list.length) return '';
        return `
            <section class="goal-group goal-group--owed">
                <h2>Outstanding goals <span>Reached on stream, still to come</span></h2>
                ${table(['Tier', 'Reward', 'Description', 'Reached'], list.map((g) => `
                    <tr>${tierCell(g.tier)}<td class="goal-name">${escapeHtml(g.name)}</td>
                    <td>${escapeHtml(g.desc)}</td><td>${day(g.reachedAt)}, ${target(g)}</td></tr>`))}
            </section>`;
    }

    // A tier with nothing in it is left out: a roll can't pick it either
    function tier(id, rewards) {
        const list = rewards.filter((r) => r.tier === id);
        if (!list.length) return '';
        return `
            <section class="goal-group" data-tier="${id}">
                <h2>${tierName(id)} goals</h2>
                ${table(['Tier', 'Reward', 'Description'], list.map((r) => `
                    <tr>${tierCell(id)}<td class="goal-name">${escapeHtml(r.name)}</td><td>${escapeHtml(r.desc)}</td></tr>`))}
            </section>`;
    }

    function filters() {
        const button = (id, label, on) => `<button type="button" data-show="${id}" aria-pressed="${on}">${label}</button>`;
        return `<div class="goal-filters" role="group" aria-label="Show tier">${button('all', 'All tiers', true)}${TIERS.map((t) => button(t[0], t[1], false)).join('')}</div>`;
    }

    // Outstanding goals stay up whichever tier is picked
    body.addEventListener('click', (e) => {
        const show = e.target.dataset.show;
        if (!show) return;
        body.querySelectorAll('[data-show]').forEach((b) => b.setAttribute('aria-pressed', b === e.target));
        body.querySelectorAll('[data-tier]').forEach((s) => { s.hidden = show !== 'all' && s.dataset.tier !== show; });
    });

    fetch(new URL('goals.json', ROOT), { cache: 'no-cache' })
        .then((r) => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.json();
        })
        .then((goals) => {
            body.innerHTML = owed(goals.outstanding) + (goals.rewards.length ? filters() : '') + TIERS.map(([id]) => tier(id, goals.rewards)).join('');
            body.hidden = !body.innerHTML;
            status.hidden = goals.rewards.length > 0;
            status.textContent = 'No rewards listed yet. Check back soon.';
        })
        .catch((err) => {
            console.error('[rewards] goals.json:', err);
            status.textContent = 'Could not load goals.json.';
            status.style.color = 'var(--cap)';
        });
})();
