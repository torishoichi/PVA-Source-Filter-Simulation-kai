/**
 * Vocal Tract Data — Knowledge Base
 * ===================================
 * すべての音響知見を集約する唯一のデータファイル。
 * ロジックは一切含まず、データ辞書のみ。
 * 将来の更新はこのファイルだけを編集すれば完了する。
 *
 * Sections:
 *   1. formantBodyMap   — F1-F5 ↔ 身体部位の対応
 *   2. targetPresets    — ターゲット音色プリセット
 *   3. coachingHints    — コーチングヒントテンプレート
 *   4. vowelTractShapes — IPA母音 → 声道パラメータ
 *   5. tractConstants   — 声道モデル定数
 */

/* global */
// eslint-disable-next-line no-unused-vars
const VocalTractData = {

    // =============================================
    // 1. フォルマント ↔ 身体部位マッピング
    //    各フォルマントがどの身体部位に対応するか
    // =============================================
    formantBodyMap: {
        f1: {
            bodyPart: 'jaw',
            direction: 'positive',   // F1↑ = 口を開く
            label: { ja: '顎の開き（口の開口度）', en: 'Jaw opening' },
            // 声道セグメントの影響範囲 (lipStart=39 .. n=44)
            tractSegmentRange: [35, 43],
            // F1値域→声道直径の線形マッピング
            freqRange: [250, 1000],   // F1の典型的範囲
            diameterRange: [0.6, 1.8], // 閉 → 開
        },
        f2: {
            bodyPart: 'tongue_position',
            direction: 'positive',   // F2↑ = 舌が前
            label: { ja: '舌の前後位置', en: 'Tongue front/back position' },
            tractParam: 'tongueIndex',
            freqRange: [800, 2500],
            // tongueIndex: 12(後)→28(前)
            indexRange: [12, 28],
        },
        f3: {
            bodyPart: 'tongue_shape',
            direction: 'positive',
            label: { ja: '舌の高さ・形状', en: 'Tongue height/shape' },
            tractParam: 'tongueDiameter',
            freqRange: [2000, 4000],
            // tongueDiameter: 2.05(低)→3.5(高)
            diameterRange: [2.05, 3.5],
        },
        f4: {
            bodyPart: 'vocal_tract_length',
            direction: 'negative',   // F4↑ = 声道短い
            label: { ja: '声道の長さ', en: 'Vocal tract length' },
        },
        f5: {
            bodyPart: 'larynx_height',
            direction: 'negative',
            label: { ja: '喉頭の高さ', en: 'Larynx height' },
        },
    },

    // =============================================
    // 2. ターゲット音色プリセット
    //    各音色の「理想的な」パラメータセット
    //    ★ 新しい音色はここにエントリを追加するだけ
    // =============================================
    targetPresets: {
        // --- Yell (fR1 ≈ 2fo) ---
        'yell-a': {
            label: { ja: 'Yell [ɑ] (ah)', en: 'Yell [ɑ] (ah)' },
            category: 'yell',
            description: {
                ja: 'F1を2foに同調させた力強い発声。口を大きく開き、舌を低くする。',
                en: 'Powerful voice with F1 tracking 2fo. Open jaw wide, tongue low.'
            },
            formants: { f1: 750, f2: 1200, f3: 2600, f4: 3800, f5: 4800 },
            source: { pitch: 375, mechanism: 'm1', pressure: 1.5, resistance: 2.0 },
            tract: { tongueIndex: 13, tongueDiameter: 2.4, lipDiameter: 1.8, velum: 0.01 },
        },
        'yell-e': {
            label: { ja: 'Yell [e] (eh)', en: 'Yell [e] (eh)' },
            category: 'yell',
            description: {
                ja: '開いた[e]母音でのYell。舌はやや前方、口は中程度に開く。',
                en: 'Yell on open [e]. Tongue slightly forward, moderate jaw opening.'
            },
            formants: { f1: 600, f2: 1800, f3: 2500, f4: 3800, f5: 4800 },
            source: { pitch: 300, mechanism: 'm1', pressure: 1.5, resistance: 2.0 },
            tract: { tongueIndex: 20, tongueDiameter: 2.8, lipDiameter: 1.5, velum: 0.01 },
        },
        'yell-ae': {
            label: { ja: 'Yell [æ] (at)', en: 'Yell [æ] (at)' },
            category: 'yell',
            description: {
                ja: '開いた[æ]母音でのBelt/Yell。舌が前方で口を大きく開く。',
                en: 'Belt/Yell on [æ]. Tongue forward with wide jaw opening.'
            },
            formants: { f1: 800, f2: 1600, f3: 2600, f4: 3800, f5: 4800 },
            source: { pitch: 400, mechanism: 'm1', pressure: 1.8, resistance: 2.2 },
            tract: { tongueIndex: 15, tongueDiameter: 2.6, lipDiameter: 1.9, velum: 0.01 },
        },

        // --- Whoop (fR1 ≈ 1fo) ---
        'whoop-i': {
            label: { ja: 'Whoop [i] (ee)', en: 'Whoop [i] (ee)' },
            category: 'whoop',
            description: {
                ja: 'F1を1foに同調させた軽い発声。舌を高く前方に、口は狭く。',
                en: 'Light voice with F1 tracking 1fo. Tongue high and forward, narrow opening.'
            },
            formants: { f1: 300, f2: 2400, f3: 3000, f4: 3800, f5: 4800 },
            source: { pitch: 300, mechanism: 'm2', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 27, tongueDiameter: 2.5, lipDiameter: 0.8, velum: 0.01 },
        },
        'whoop-u': {
            label: { ja: 'Whoop [u] (oo)', en: 'Whoop [u] (oo)' },
            category: 'whoop',
            description: {
                ja: 'F1を1foに同調させた丸い音色。唇を丸めて声道を長くする。',
                en: 'Rounded Whoop with F1 tracking 1fo. Rounded lips lengthen the tract.'
            },
            formants: { f1: 350, f2: 800, f3: 2500, f4: 3800, f5: 4800 },
            source: { pitch: 350, mechanism: 'm2', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 23, tongueDiameter: 2.3, lipDiameter: 0.6, velum: 0.01 },
        },

        // --- Neutral / Vowels ---
        'vowel-a': {
            label: { ja: '[ɑ] (ah)', en: '[ɑ] (ah)' },
            category: 'vowel',
            description: {
                ja: '開いた後舌母音。口を大きく開き、舌を低く後方に。',
                en: 'Open back vowel. Wide jaw opening, tongue low and back.'
            },
            formants: { f1: 750, f2: 1200, f3: 2600, f4: 3800, f5: 4800 },
            source: { pitch: 220, mechanism: 'm1', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 13, tongueDiameter: 2.45, lipDiameter: 1.5, velum: 0.01 },
        },
        'vowel-i': {
            label: { ja: '[i] (ee)', en: '[i] (ee)' },
            category: 'vowel',
            description: {
                ja: '閉じた前舌母音。舌を高く前方に、口は狭く。',
                en: 'Close front vowel. Tongue high and forward, narrow opening.'
            },
            formants: { f1: 300, f2: 2400, f3: 3000, f4: 3800, f5: 4800 },
            source: { pitch: 220, mechanism: 'm1', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 27.4, tongueDiameter: 2.36, lipDiameter: 0.8, velum: 0.01 },
        },
        'vowel-u': {
            label: { ja: '[u] (oo)', en: '[u] (oo)' },
            category: 'vowel',
            description: {
                ja: '閉じた後舌円唇母音。唇を丸め、舌を高く後方に。',
                en: 'Close back rounded vowel. Lips rounded, tongue high and back.'
            },
            formants: { f1: 350, f2: 800, f3: 2500, f4: 3800, f5: 4800 },
            source: { pitch: 220, mechanism: 'm1', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 23, tongueDiameter: 2.2, lipDiameter: 0.6, velum: 0.01 },
        },
        'vowel-e': {
            label: { ja: '[e] (eh)', en: '[e] (eh)' },
            category: 'vowel',
            description: {
                ja: '半閉の前舌母音。舌はやや高め前方、口は中程度。',
                en: 'Mid-close front vowel. Tongue moderately high and forward.'
            },
            formants: { f1: 500, f2: 1800, f3: 2500, f4: 3800, f5: 4800 },
            source: { pitch: 220, mechanism: 'm1', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 20, tongueDiameter: 3.55, lipDiameter: 1.0, velum: 0.01 },
        },
        'vowel-o': {
            label: { ja: '[o] (oh)', en: '[o] (oh)' },
            category: 'vowel',
            description: {
                ja: '半閉の後舌円唇母音。唇をやや丸め、舌を中程度の高さに。',
                en: 'Mid-close back rounded vowel. Lips slightly rounded.'
            },
            formants: { f1: 500, f2: 900, f3: 2500, f4: 3800, f5: 4800 },
            source: { pitch: 220, mechanism: 'm1', pressure: 1.0, resistance: 1.0 },
            tract: { tongueIndex: 17.7, tongueDiameter: 2.12, lipDiameter: 0.7, velum: 0.01 },
        },
    },

    // =============================================
    // 3. コーチングヒントテンプレート
    //    パラメータの差分に応じた指示文テンプレート
    //    ★ 新ルールはここに追加するだけで拡張可能
    // =============================================
    coachingHints: {
        f1_too_low: {
            param: 'f1',
            condition: 'below', // 現在値がターゲットより低い
            threshold: 50,      // Hz差分のしきい値
            ja: '🔺 もっと口（顎）を開けて — F1を上げましょう',
            en: '🔺 Open your jaw wider — raise F1',
            icon: '🔺',
            priority: 'high',
        },
        f1_too_high: {
            param: 'f1',
            condition: 'above',
            threshold: 50,
            ja: '🔻 口を少し閉じて — F1を下げましょう',
            en: '🔻 Close your jaw slightly — lower F1',
            icon: '🔻',
            priority: 'high',
        },
        f2_too_low: {
            param: 'f2',
            condition: 'below',
            threshold: 100,
            ja: '👅 舌をもっと前に — F2を上げましょう',
            en: '👅 Move tongue forward — raise F2',
            icon: '👅',
            priority: 'medium',
        },
        f2_too_high: {
            param: 'f2',
            condition: 'above',
            threshold: 100,
            ja: '👅 舌をもっと奥に — F2を下げましょう',
            en: '👅 Move tongue back — lower F2',
            icon: '👅',
            priority: 'medium',
        },
        f3_too_low: {
            param: 'f3',
            condition: 'below',
            threshold: 200,
            ja: '👅 舌先を上げて、口腔を狭めましょう — F3↑',
            en: '👅 Raise tongue tip, narrow oral cavity — raise F3',
            icon: '👅',
            priority: 'low',
        },
        f3_too_high: {
            param: 'f3',
            condition: 'above',
            threshold: 200,
            ja: '👅 舌先を下げて、口腔を広げましょう — F3↓',
            en: '👅 Lower tongue tip, widen oral cavity — lower F3',
            icon: '👅',
            priority: 'low',
        },
        f1_match: {
            param: 'f1',
            condition: 'match',
            threshold: 50,
            ja: '✅ 顎の開き（F1）：バッチリです！',
            en: '✅ Jaw opening (F1): Perfect!',
            icon: '✅',
            priority: 'positive',
        },
        f2_match: {
            param: 'f2',
            condition: 'match',
            threshold: 100,
            ja: '✅ 舌の前後の位置（F2）：対象を捉えています！',
            en: '✅ Tongue front/back (F2): On target!',
            icon: '✅',
            priority: 'positive',
        },
        f3_match: {
            param: 'f3',
            condition: 'match',
            threshold: 200,
            ja: '✅ 舌の高さ・形（F3）：バッチリです！',
            en: '✅ Tongue shape (F3): Perfect!',
            icon: '✅',
            priority: 'positive',
        },
        pitch_too_low: {
            param: 'pitch',
            condition: 'below',
            threshold: 20,
            ja: '🎵 ピッチを高くして',
            en: '🎵 Raise your pitch',
            icon: '🎵',
            priority: 'high',
        },
        pitch_too_high: {
            param: 'pitch',
            condition: 'above',
            threshold: 20,
            ja: '🎵 ピッチを低くして',
            en: '🎵 Lower your pitch',
            icon: '🎵',
            priority: 'high',
        },
        pitch_match: {
            param: 'pitch',
            condition: 'match',
            threshold: 20,
            ja: '✅ ピッチ：合っています！',
            en: '✅ Pitch: Matching perfectly!',
            icon: '✅',
            priority: 'positive',
        },
        mechanism_should_m1: {
            param: 'mechanism',
            condition: 'equals',
            targetValue: 'm1',
            ja: '⚙️ 地声（M1 / Chest-like）に切り替えましょう',
            en: '⚙️ Switch to chest voice (M1)',
            icon: '⚙️',
            priority: 'high',
        },
        mechanism_should_m2: {
            param: 'mechanism',
            condition: 'equals',
            targetValue: 'm2',
            ja: '⚙️ 裏声（M2 / Head-like）に切り替えましょう',
            en: '⚙️ Switch to head voice (M2)',
            icon: '⚙️',
            priority: 'high',
        },
        pressure_too_low: {
            param: 'pressure',
            condition: 'below',
            threshold: 0.3,
            ja: '💨 呼気圧をもっと上げて — もっとしっかり息を出しましょう',
            en: '💨 Increase breath pressure — push more air',
            icon: '💨',
            priority: 'medium',
        },
        resistance_too_low: {
            param: 'resistance',
            condition: 'below',
            threshold: 0.3,
            ja: '🔒 声門をもっとしっかり閉じて — 声帯抵抗を上げましょう',
            en: '🔒 Close vocal folds more firmly — increase resistance',
            icon: '🔒',
            priority: 'medium',
        },
    },

    // =============================================
    // 4. IPA母音 → 声道形状パラメータ
    //    Pink Trombone の drawPositions() から抽出
    //    tongueIndex: 声道セグメント位置（前←→後）
    //    tongueDiameter: 声道直径（狭←→広）
    // =============================================
    vowelTractShapes: {
        'æ': { tongueIndex: 15, tongueDiameter: 2.95, label: 'pat' },   // 2.05+1.5*0.60
        'ɑ': { tongueIndex: 13, tongueDiameter: 2.45, label: 'part' },  // 2.05+1.5*0.27
        'ɒ': { tongueIndex: 12, tongueDiameter: 2.05, label: 'pot' },   // 2.05+1.5*0.00
        'ɔ': { tongueIndex: 17.7, tongueDiameter: 2.12, label: 'port' },  // rounded
        'ɪ': { tongueIndex: 27, tongueDiameter: 3.02, label: 'pit' },   // 2.05+1.5*0.65
        'i': { tongueIndex: 27.4, tongueDiameter: 2.36, label: 'peat' },  // 2.05+1.5*0.21
        'e': { tongueIndex: 20, tongueDiameter: 3.55, label: 'pet' },   // 2.05+1.5*1.00
        'ʌ': { tongueIndex: 18.1, tongueDiameter: 2.60, label: 'putt' },  // 2.05+1.5*0.37
        'u': { tongueIndex: 23, tongueDiameter: 2.20, label: 'poot' },  // rounded
        'ə': { tongueIndex: 21, tongueDiameter: 2.95, label: 'pert' },  // 2.05+1.5*0.60
    },

    // =============================================
    // 5. 声道モデル定数
    //    Pink Trombone のパラメータをそのまま保持
    // =============================================
    tractConstants: {
        n: 44,            // セグメント数
        bladeStart: 10,
        tipStart: 32,
        lipStart: 39,
        noseLength: 28,
        // 声道の初期直径プロファイル（throatからlipまで）
        defaultDiameters: {
            throat: 0.6,   // segments 0..6
            body: 1.1,     // segments 7..11
            oral: 1.5,     // segments 12..43
        },
        // 舌コントロール範囲
        tongueControl: {
            innerRadius: 2.05,
            outerRadius: 3.5,
            // lowerBound/upperBound は bladeStart+2 / tipStart-3 から算出
        },
        // 描画パラメータ
        ui: {
            originX: 340,
            originY: 449,
            radius: 298,
            scale: 60,
            angleScale: 0.64,
            angleOffset: -0.24,
            noseOffset: 0.8,
            fillColor: '#ffb4cc',      // Pink Trombone pink, adapted
            lineColor: '#C070C6',
            fillColorDark: 'rgba(255, 180, 204, 0.4)', // For dark theme
            lineColorDark: 'rgba(192, 112, 198, 0.8)',
            ghostColor: 'rgba(88, 166, 255, 0.3)',     // Target ghost overlay
            ghostLineColor: 'rgba(88, 166, 255, 0.6)',
        },
    },
};
