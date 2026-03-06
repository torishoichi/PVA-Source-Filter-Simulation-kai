/**
 * Coaching Engine
 * ================
 * ターゲット音色と現在の状態を比較し、
 * VocalTractData.coachingHints からヒントを生成する。
 *
 * 純粋なロジックエンジン — データは一切ハードコードしない。
 * 依存: VocalTractData (global)
 */

/* global VocalTractData */

// eslint-disable-next-line no-unused-vars
const CoachingEngine = {

    // 言語設定 ('ja' or 'en')
    lang: 'ja',

    /**
     * Evaluate the current state against a target preset.
     * @param {Object} currentState - { f1, f2, f3, f4, f5, pitch, mechanism, pressure, resistance }
     * @param {string} presetKey - key in VocalTractData.targetPresets
     * @returns {Array} sorted hints [{text, icon, priority, param, diff}]
     */
    evaluate(currentState, presetKey) {
        const preset = VocalTractData.targetPresets[presetKey];
        if (!preset) return [];

        const hints = [];
        const hintDefs = VocalTractData.coachingHints;

        for (const [, def] of Object.entries(hintDefs)) {
            const hint = this._checkHint(def, currentState, preset);
            if (hint) hints.push(hint);
        }

        // Sort by priority: high > medium > low > positive, then by absolute diff
        const priorityOrder = { high: 3, medium: 2, low: 1, positive: -1 };
        hints.sort((a, b) => {
            const pd = (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
            if (pd !== 0) return pd;
            return (b.absDiff || 0) - (a.absDiff || 0);
        });

        return hints;
    },

    _checkHint(def, currentState, preset) {
        const lang = this.lang;

        // Formant hints (f1, f2, f3)
        if (['f1', 'f2', 'f3', 'f4', 'f5'].includes(def.param)) {
            const targetVal = preset.formants ? preset.formants[def.param] : null;
            const currentVal = currentState[def.param];
            if (targetVal == null || currentVal == null) return null;

            const diff = currentVal - targetVal;

            if (def.condition === 'below' && diff < -def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: def.param,
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            if (def.condition === 'above' && diff > def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: def.param,
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            if (def.condition === 'match' && Math.abs(diff) <= def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: def.param,
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            return null;
        }

        // Pitch hint
        if (def.param === 'pitch') {
            const targetPitch = preset.source ? preset.source.pitch : null;
            const currentPitch = currentState.pitch;
            if (targetPitch == null || currentPitch == null) return null;

            const diff = currentPitch - targetPitch;

            if (def.condition === 'below' && diff < -def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: 'pitch',
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            if (def.condition === 'above' && diff > def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: 'pitch',
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            if (def.condition === 'match' && Math.abs(diff) <= def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: 'pitch',
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            return null;
        }

        // Mechanism hint
        if (def.param === 'mechanism') {
            const targetMech = preset.source ? preset.source.mechanism : null;
            const currentMech = currentState.mechanism;
            if (targetMech == null || currentMech == null) return null;

            if (def.condition === 'equals' && def.targetValue === targetMech && currentMech !== targetMech) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: 'mechanism',
                    diff: 0,
                    absDiff: 1,
                };
            }
            return null;
        }

        // Pressure / Resistance hints
        if (def.param === 'pressure' || def.param === 'resistance') {
            const targetVal = preset.source ? preset.source[def.param] : null;
            const currentVal = currentState[def.param];
            if (targetVal == null || currentVal == null) return null;

            const diff = currentVal - targetVal;

            if (def.condition === 'below' && diff < -def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: def.param,
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            if (def.condition === 'above' && diff > def.threshold) {
                return {
                    text: def[lang] || def.en,
                    icon: def.icon,
                    priority: def.priority,
                    param: def.param,
                    diff: diff,
                    absDiff: Math.abs(diff),
                };
            }
            return null;
        }

        return null;
    },

    /**
     * Get a "match score" (0-100%) of how close current state is to target
     */
    getMatchScore(currentState, presetKey) {
        const preset = VocalTractData.targetPresets[presetKey];
        if (!preset) return 0;

        let totalWeight = 0;
        let matchedWeight = 0;

        // Formant matching (weight: 3 each for F1-F3, 1 each for F4-F5)
        const formantWeights = { f1: 3, f2: 3, f3: 2, f4: 1, f5: 1 };
        for (const [key, weight] of Object.entries(formantWeights)) {
            const target = preset.formants ? preset.formants[key] : null;
            const current = currentState[key];
            if (target == null || current == null) continue;

            totalWeight += weight;
            const tolerance = key === 'f1' ? 50 : key === 'f2' ? 100 : 200;
            const diff = Math.abs(current - target);
            const score = Math.max(0, 1 - diff / (tolerance * 3));
            matchedWeight += score * weight;
        }

        // Pitch matching (weight: 2)
        if (preset.source && preset.source.pitch && currentState.pitch) {
            totalWeight += 2;
            const diff = Math.abs(currentState.pitch - preset.source.pitch);
            const score = Math.max(0, 1 - diff / 100);
            matchedWeight += score * 2;
        }

        // Mechanism matching (weight: 2)
        if (preset.source && preset.source.mechanism && currentState.mechanism) {
            totalWeight += 2;
            if (currentState.mechanism === preset.source.mechanism) matchedWeight += 2;
        }

        return totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
    },
};
