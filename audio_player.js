(function initHandsFreeAudioPro() {
    let audioQueue = [];
    let audioIdx = 0;
    let currentTrackMode = 'dictionary';
    let isPlayingStream = false;
    let isPausedStream = false;
    let dictSeedIdx = 0;
    let streamSessionId = 0;

    const DICT_SEEDS = [
        'BENE', 'CHRON', 'THERM', 'SPECT', 'PORT', 'VOC', 'GRAPH', 'LOG', 'CRED', 'DICT',
        'SCRIB', 'VID', 'AUD', 'BIO', 'GEO', 'HYDRO', 'PHON', 'TELE', 'AUTO', 'PATH'
    ];

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function cleanForSpeech(str) {
        return String(str || '')
            .replace(/\([^)]*\)/g, '')
            .replace(/\[[^\]]*\]/g, '')
            .replace(/[\/|=—–\-:•🔹💡💬📝+]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function safeJSONParse(raw) {
        const txt = String(raw || '').split('```json').join('').split('```').join('').trim();
        try { return JSON.parse(txt); } catch (e) {
            const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
            if (a !== -1 && b !== -1) return JSON.parse(txt.slice(a, b + 1));
            throw e;
        }
    }

    async function ensureCompleteAudioItem(item) {
        if (!item || item._ready || !item.term) return;
        const cKey = 'wordroot_cards_cache_v1';
        try {
            const cache = JSON.parse(localStorage.getItem(cKey) || '{}');
            const hit = cache[item.term.toLowerCase()];
            if (hit && hit.hindi && hit.example) {
                item.pron = hit.pron || item.pron || '';
                item.hindi = hit.hindi || item.hindi || '';
                item.root = hit.root || item.root || '';
                item.syn = hit.synWord || item.syn || '';
                item.ant = hit.antWord || item.ant || '';
                item.exEn = hit.example || item.exEn || '';
                item.exHi = hit.exampleHi || item.exHi || '';
                item._ready = true;
                return;
            }
        } catch (e) {}

        const isRoot = item.isRoot === true;
        const prompt = isRoot
            ? ('For English Root/Prefix/Suffix "' + item.term + '" (meaning: ' + (item.hindi || '') + '), return ONLY valid JSON: ' +
               '{"pron":"सही देवनागरी उच्चारण","hindi":"' + (item.hindi || 'सटीक हिंदी अर्थ') + '","root":"' + item.term + ' का अर्थ है ' + (item.hindi || '') + '",' +
               '"syn":"1 main example word","ant":"2nd example word","exEn":"1 clear English sentence using the first example word","exHi":"उस वाक्य का सरल हिंदी अनुवाद"}')
            : ('For English word "' + item.term + '", return ONLY valid JSON: ' +
               '{"pron":"सही देवनागरी उच्चारण","hindi":"सटीक हिंदी अर्थ","root":"सरल Hinglish में Root बनावट",' +
               '"syn":"1 best Synonym","ant":"1 best Antonym","exEn":"1 clear English sentence using ' + item.term + '","exHi":"उस वाक्य का सरल हिंदी अनुवाद"}');

        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: item.term, prompt: prompt })
            });
            const data = await res.json();
            const txt = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0].text;
            if (txt) {
                const p = safeJSONParse(txt);
                if (p) {
                    item.pron = p.pron || item.pron || '';
                    item.hindi = p.hindi || item.hindi || '';
                    item.root = p.root || item.root || '';
                    item.syn = p.syn || item.syn || '';
                    item.ant = p.ant || item.ant || '';
                    item.exEn = p.exEn || item.exEn || '';
                    item.exHi = p.exHi || item.exHi || '';
                    item._ready = true;
                }
            }
        } catch (e) {}
    }
    function updateAudioPlayerScreen(item) {
        const box = document.getElementById('hfAudioStage');
        if (!box || !item) return;
        const pronBadge = item.pron ? ' <span style="color:#38bdf8; font-size:15px; font-weight:normal;">(' + esc(item.pron) + ')</span>' : '';
        box.innerHTML =
            '<div style="text-align:left; display:flex; flex-direction:column; gap:8px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #334155; padding-bottom:6px; flex-wrap:wrap; gap:6px;">' +
                    '<div style="font-size:22px; font-weight:800; color:#fde047;">' + esc(item.term) + pronBadge + '</div>' +
                    '<span style="font-size:11px; color:#34d399; background:rgba(16,185,129,0.15); border:1px solid #10b981; padding:2px 9px; border-radius:12px;">' + (isPausedStream ? '⏸️ Paused' : '🔊 Live Teacher Audio') + '</span>' +
                '</div>' +
                '<div style="color:#ffffff; font-size:15px; font-weight:600;">📘 Meaning: <span style="color:#6ee7b7;">' + esc(item.hindi || '...') + '</span></div>' +
                (item.root ? '<div style="color:#38bdf8; font-size:13.5px;">🌱 Root: <strong>' + esc(item.root) + '</strong></div>' : '') +
                ((item.syn || item.ant) ? '<div style="display:flex; gap:14px; flex-wrap:wrap; font-size:13px;">' +
                    (item.syn ? '<span style="color:#34d399;">🟢 ' + (item.isRoot ? 'Example 1' : 'Synonym') + ': <strong>' + esc(item.syn) + '</strong></span>' : '') +
                    (item.ant ? '<span style="color:#fb7185;">🔴 ' + (item.isRoot ? 'Example 2' : 'Antonym') + ': <strong>' + esc(item.ant) + '</strong></span>' : '') +
                '</div>' : '') +
                (item.exEn ? '<div style="background:#1e293b; border-left:3px solid #38bdf8; padding:8px 10px; border-radius:6px; font-size:13px; color:#e2e8f0;">' +
                    '<div>💬 ' + esc(item.exEn) + '</div>' +
                    (item.exHi ? '<div style="color:#a7f3d0; font-size:12.5px; margin-top:2px;">📝 हिन्दी: ' + esc(item.exHi) + '</div>' : '') +
                '</div>' : '') +
            '</div>';
    }

    async function appendMoreDictionaryWords() {
        const seed = DICT_SEEDS[dictSeedIdx % DICT_SEEDS.length];
        dictSeedIdx++;
        try {
            const res = await fetch('/api/root_words', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ root: seed, meaning: '' })
            });
            const data = await res.json();
            const words = data.words || [];
            words.forEach(function(w) {
                const rawW = (w.word || '').trim();
                if (!rawW) return;
                const capW = rawW.charAt(0).toUpperCase() + rawW.slice(1);
                audioQueue.push({
                    term: capW,
                    hindi: w.hindi || w.definition || '',
                    root: w.roots || seed,
                    isRoot: false
                });
            });
        } catch (e) {}
    }

    async function playContinuousItem(mySession) {
        if (!isPlayingStream || isPausedStream || mySession !== streamSessionId) return;
        if (!audioQueue.length) return;

        if (currentTrackMode === 'dictionary' && audioIdx >= audioQueue.length - 3) {
            appendMoreDictionaryWords();
        }

        const item = audioQueue[audioIdx % audioQueue.length];
        const nextItem = audioQueue[(audioIdx + 1) % audioQueue.length];

        updateAudioPlayerScreen(item);
        await ensureCompleteAudioItem(item);
        if (!isPlayingStream || isPausedStream || mySession !== streamSessionId) return;

        updateAudioPlayerScreen(item);
        if (nextItem) ensureCompleteAudioItem(nextItem);

        const termClean = cleanForSpeech(item.term);
        const meanClean = cleanForSpeech(item.hindi);
        const rootClean = cleanForSpeech(item.root);
        const synClean = cleanForSpeech(item.syn);
        const antClean = cleanForSpeech(item.ant);

        let clips = [
            { text: (item.isRoot ? "अगला रूट है, " : "अगला शब्द है, ") + termClean, pause: 550 }
        ];
        if (meanClean) clips.push({ text: "जिसका हिंदी अर्थ होता है, " + meanClean, pause: 600 });
        if (rootClean) clips.push({ text: "इसकी बनावट है, " + rootClean, pause: 600 });
        if (synClean) clips.push({ text: (item.isRoot ? "पहला उदाहरण शब्द है, " : "इसका समानार्थी शब्द है, ") + synClean, pause: 550 });
        if (antClean) clips.push({ text: (item.isRoot ? "दूसरा उदाहरण शब्द है, " : "और विलोम शब्द है, ") + antClean, pause: 550 });
        if (item.exEn) clips.push({ text: "उदाहरण वाक्य है, " + item.exEn, pause: 600 });
        if (item.exHi) clips.push({ text: "जिसका हिंदी अर्थ है, " + item.exHi, pause: 950 });

        playTeacherClips(clips, function() {
            if (!isPlayingStream || isPausedStream || mySession !== streamSessionId) return;
            audioIdx = (audioIdx + 1) % audioQueue.length;
            playContinuousItem(mySession);
        });
    }

    window.startHandsFreeTrack = async function(mode) {
        if (typeof stopAllAudio === 'function') stopAllAudio();
        streamSessionId++;
        const mySession = streamSessionId;
        currentTrackMode = mode;
        isPlayingStream = true;
        isPausedStream = false;
        audioQueue = [];
        audioIdx = 0;

        ['dictionary', 'roots', 'story', 'saved'].forEach(function(m) {
            const b = document.getElementById('hfBtn-' + m);
            if (b) {
                if (m === mode) b.classList.add('active');
                else b.classList.remove('active');
            }
        });

        const pauseBtn = document.getElementById('hfPauseBtn');
        if (pauseBtn) pauseBtn.innerText = '⏸️ Pause';

        const box = document.getElementById('hfAudioStage');
        if (box) box.innerHTML = '<div style="color:#38bdf8; font-size:13.5px; padding:16px;">⏳ निरंतर ऑडियो सत्र तैयार हो रहा है...</div>';

        if (mode === 'dictionary') {
            await appendMoreDictionaryWords();
        } else if (mode === 'roots') {
            try {
                const r = await fetch('roots_data.js');
                const codeTxt = await r.text();
                const s = codeTxt.indexOf('['), e = codeTxt.lastIndexOf(']');
                const arr = (s !== -1 && e !== -1) ? (new Function('return ' + codeTxt.slice(s, e + 1)))() : [];
                audioQueue = arr.map(function(rt) {
                    return { term: rt.root, hindi: rt.meaning, root: rt.root + ' का अर्थ है ' + rt.meaning, isRoot: true };
                });
            } catch (e) {}
        } else if (mode === 'story') {
            const stories = window.CURATED_MORAL_STORIES || [];
            stories.forEach(function(st) {
                (st.extracted || []).forEach(function(w) {
                    audioQueue.push({ term: w.word, hindi: w.hindi, root: w.root, isRoot: false });
                });
            });
        } else if (mode === 'saved') {
            const sw = (typeof savedWords !== 'undefined') ? savedWords : [];
            audioQueue = sw.map(function(s) {
                const fd = s.fullData || {};
                return { term: s.word, pron: fd.hindi_pron || '', hindi: s.hindi || fd.hindi || '', root: fd.roots || '', isRoot: false };
            });
        }

        if (!audioQueue.length) {
            isPlayingStream = false;
            if (box) box.innerHTML = '<div style="color:#fb7185; font-size:13.5px; padding:16px;">इस ट्रैक में अभी कोई शब्द उपलब्ध नहीं है—कृपया ऊपर से दूसरा ट्रैक चुनें।</div>';
            return;
        }
        playContinuousItem(mySession);
    };

    window.toggleHandsFreePause = function() {
        if (!audioQueue.length) return;
        const pauseBtn = document.getElementById('hfPauseBtn');
        if (!isPausedStream) {
            isPausedStream = true;
            isPlayingStream = false;
            streamSessionId++;
            if (typeof stopAllAudio === 'function') stopAllAudio();
            if (pauseBtn) pauseBtn.innerText = '▶️ Resume';
            updateAudioPlayerScreen(audioQueue[audioIdx % audioQueue.length]);
        } else {
            isPausedStream = false;
            isPlayingStream = true;
            streamSessionId++;
            if (pauseBtn) pauseBtn.innerText = '⏸️ Pause';
            playContinuousItem(streamSessionId);
        }
    };

    window.skipHandsFreeStep = function(delta) {
        if (!audioQueue.length) return;
        if (typeof stopAllAudio === 'function') stopAllAudio();
        streamSessionId++;
        isPlayingStream = true;
        isPausedStream = false;
        const pauseBtn = document.getElementById('hfPauseBtn');
        if (pauseBtn) pauseBtn.innerText = '⏸️ Pause';
        audioIdx = (audioIdx + delta + audioQueue.length) % audioQueue.length;
        playContinuousItem(streamSessionId);
    };

    window.stopHandsFreeCompletely = function() {
        isPlayingStream = false;
        isPausedStream = false;
        streamSessionId++;
        if (typeof stopAllAudio === 'function') stopAllAudio();
        const pauseBtn = document.getElementById('hfPauseBtn');
        if (pauseBtn) pauseBtn.innerText = '⏸️ Pause';
    };

    window.openWalkingAudio = function() {
        window.stopHandsFreeCompletely();
        const body = document.getElementById('walkingAudioBody');
        const headerTitle = document.querySelector('#walkingAudioModal .modal-header h3');
        if (headerTitle) headerTitle.innerText = '🎧 Hands-Free Continuous Audio Learning';
        const closeBtn = document.querySelector('#walkingAudioModal .modal-header button');
        if (closeBtn) closeBtn.setAttribute('onclick', "stopHandsFreeCompletely(); closeModal('walkingAudioModal')");

        body.innerHTML = '';

        const desc = document.createElement('p');
        desc.style.cssText = 'font-size:12.5px; color:#94a3b8; margin-bottom:10px; line-height:1.5;';
        desc.innerText = 'पहले नीचे से अपनी पसंद का ट्रैक चुनें या Start दबाएं—जब तक आप खुद न रोकें, तब तक निरंतर ऑडियो चलता रहेगा:';
        body.appendChild(desc);

        const trackGrid = document.createElement('div');
        trackGrid.style.cssText = 'display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px;';
        [
            { id: 'dictionary', label: '📚 Main Dictionary' },
            { id: 'roots', label: '🌱 400+ Roots' },
            { id: 'story', label: '📖 Story Words' },
            { id: 'saved', label: '★ Saved Words' }
        ].forEach(function(tr) {
            const btn = document.createElement('button');
            btn.id = 'hfBtn-' + tr.id;
            btn.className = 'step-tab';
            btn.style.padding = '10px';
            btn.innerText = tr.label;
            btn.onclick = function() { window.startHandsFreeTrack(tr.id); };
            trackGrid.appendChild(btn);
        });
        body.appendChild(trackGrid);

        const stage = document.createElement('div');
        stage.id = 'hfAudioStage';
        stage.style.cssText = 'background:#0f172a; padding:18px; border-radius:12px; border:1px solid #334155; min-height:145px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:10px;';

        const readyText = document.createElement('div');
        readyText.style.cssText = 'color:#cbd5e1; font-size:13.5px; text-align:center;';
        readyText.innerText = 'ऑडियो सुनने के लिए तैयार है—शुरू करने के लिए नीचे बटन दबाएं:';

        const startBtn = document.createElement('button');
        startBtn.className = 'btn-search';
        startBtn.style.cssText = 'background:#10b981; padding:11px 22px; font-size:14px; font-weight:bold; border-radius:10px;';
        startBtn.innerText = '▶️ Start Audio (शुरू करें)';
        startBtn.onclick = function() { window.startHandsFreeTrack(currentTrackMode || 'dictionary'); };

        stage.appendChild(readyText);
        stage.appendChild(startBtn);
        body.appendChild(stage);

        const ctrlGrid = document.createElement('div');
        ctrlGrid.style.cssText = 'display:grid; grid-template-columns:1fr 1.2fr 1fr 1fr; gap:8px; margin-top:12px;';

        const prevBtn = document.createElement('button');
        prevBtn.className = 'step-tab';
        prevBtn.style.cssText = 'padding:11px 6px; font-size:13px;';
        prevBtn.innerText = '⏮️ पिछला';
        prevBtn.onclick = function() { window.skipHandsFreeStep(-1); };

        const pauseBtn = document.createElement('button');
        pauseBtn.id = 'hfPauseBtn';
        pauseBtn.className = 'btn-search';
        pauseBtn.style.cssText = 'background:#0284c7; padding:11px 6px; font-size:13px;';
        pauseBtn.innerText = '⏸️ Pause';
        pauseBtn.onclick = function() { window.toggleHandsFreePause(); };

        const nextBtn = document.createElement('button');
        nextBtn.className = 'btn-search';
        nextBtn.style.cssText = 'background:#059669; padding:11px 6px; font-size:13px;';
        nextBtn.innerText = '⏭️ अगला';
        nextBtn.onclick = function() { window.skipHandsFreeStep(1); };

        const stopBtn = document.createElement('button');
        stopBtn.className = 'btn-del';
        stopBtn.style.cssText = 'padding:11px 6px; font-size:13px; font-weight:bold;';
        stopBtn.innerText = '⏹️ Stop';
        stopBtn.onclick = function() { window.stopHandsFreeCompletely(); };

        ctrlGrid.appendChild(prevBtn);
        ctrlGrid.appendChild(pauseBtn);
        ctrlGrid.appendChild(nextBtn);
        ctrlGrid.appendChild(stopBtn);
        body.appendChild(ctrlGrid);

        openModal('walkingAudioModal');
    };
    (function hideFakeWelcomeLoader() {
        const bar = document.getElementById('welcomeProgressFill');
        if (bar && bar.parentElement && bar.parentElement.parentElement) {
            bar.parentElement.parentElement.style.display = 'none';
        }
    })();
})();


    
