(function auditLearnAndWelcome() {
    const syncBar = document.getElementById('syncProgressBar');
    if (syncBar && syncBar.parentElement && syncBar.parentElement.parentElement) {
        syncBar.parentElement.parentElement.style.display = 'none';
    }

    const routineBar = document.querySelector('.routine-bar');
    const tempoPill = routineBar ? routineBar.querySelector('.tempo-pill') : null;
    const stopBtn = document.querySelector('#view-learn .word-info .btn-del');
    const saveWrap = document.querySelector('#view-learn .word-top > div:last-child');

    if (tempoPill && saveWrap) {
        tempoPill.innerHTML =
            '<span style="color:#94a3b8; font-size:11.5px; margin-right:4px;">Voice Tempo:</span>' +
            '<span>🐢</span>' +
            '<input type="range" id="globalTempoSlider" min="0.70" max="1.20" step="0.05" value="' + (typeof globalTempo !== 'undefined' ? globalTempo : 0.85) + '" oninput="setGlobalTempo(this.value)" style="width:70px; cursor:pointer;">' +
            '<span id="globalTempoLabel">' + (typeof globalTempo !== 'undefined' ? Number(globalTempo).toFixed(2) : '0.85') + 'x</span>';
        saveWrap.style.alignItems = 'center';
        saveWrap.insertBefore(tempoPill, saveWrap.firstChild);
        if (stopBtn) {
            saveWrap.insertBefore(stopBtn, saveWrap.lastElementChild);
        }
    }
    if (routineBar) {
        routineBar.style.display = 'none';
    }

    const azBtn = document.querySelector('.feature-strip button');
    if (azBtn && azBtn.innerText.indexOf('A-Z Library') !== -1) {
        azBtn.innerText = '📚 A-Z Library';
    }

    const noteInput = document.getElementById('personalSentenceInput');
    if (noteInput && noteInput.parentElement) {
        noteInput.parentElement.style.display = 'none';
    }

    const nextStepBtn = document.querySelector('#view-learn .family-box > div:last-child');
    if (nextStepBtn && nextStepBtn.innerText.indexOf('अगला चरण') !== -1) {
        nextStepBtn.style.display = 'none';
    }
    function ensureExampleHiBox(hiText) {
        const exEl = document.getElementById('exampleSentence');
        if (!exEl) return;
        let hiBox = document.getElementById('exampleSentenceHi');
        if (!hiBox) {
            hiBox = document.createElement('div');
            hiBox.id = 'exampleSentenceHi';
            hiBox.style.cssText = 'color:#6ee7b7; font-size:13px; margin-top:4px;';
            exEl.parentElement.appendChild(hiBox);
        }
        hiBox.innerText = hiText ? ('हिन्दी: ' + hiText) : '';
    }

    const pronEl = document.getElementById('hindiPron');
    if (pronEl && pronEl.innerText.indexOf('थर-मॉ-मि-टर') !== -1) {
        pronEl.innerText = '(थर्मोमीटर)';
    }

    const meanEl = document.getElementById('hindiMeaning');
    if (meanEl && meanEl.innerText.indexOf('तापमापी यंत्र') !== -1) {
        meanEl.innerText = 'थर्मामीटर (तापमान मापने का यंत्र)';
    }

    const synEl = document.getElementById('synonymsText');
    if (synEl && synEl.innerText.trim() === 'Gauge, Sensor, Indicator') {
        synEl.innerText = 'Gauge (मापक यंत्र), Sensor (संवेदक), Indicator (सूचक)';
    }

    const antEl = document.getElementById('antonymsText');
    if (antEl && antEl.innerText.trim() === '—') {
        antEl.innerText = 'None (उपकरण संज्ञा का विलोम नहीं होता)';
    }

    const capEl = document.getElementById('visualCaption');
    if (capEl && capEl.innerText.trim() === 'Temperature Tool') {
        capEl.innerText = 'तापमान मापने का यंत्र';
    }

    if (document.getElementById('displayWord') && document.getElementById('displayWord').innerText.trim() === 'Thermometer') {
        ensureExampleHiBox('डॉक्टर ने बुखार जाँचने के लिए थर्मामीटर का उपयोग किया।');
    }

    const gridEl = document.getElementById('breakdownGrid');
    if (gridEl) {
        gridEl.innerHTML = gridEl.innerHTML
            .replace(/\(Mool\)/g, '')
            .replace(/\(Aage\)/g, '')
            .replace(/\(Peeche\)/g, '');
    }

    const synSpk = synEl && synEl.parentElement ? synEl.parentElement.querySelector('button') : null;
    if (synSpk) {
        synSpk.setAttribute('onclick', "speakPlainText(document.getElementById('synonymsText').innerText.replace(/\\([^)]*\\)/g, ''))");
    }

    async function enrichLearnDetails(word, exampleEn) {
        if (!word) return;
        const prompt = 'For English word "' + word + '" and sentence "' + (exampleEn || '') + '", return ONLY valid JSON without markdown: ' +
            '{"synonyms":"Word1 (हिंदी अर्थ), Word2 (हिंदी अर्थ)","antonyms":"Word1 (हिंदी अर्थ), Word2 (हिंदी अर्थ)","example_hi":"वाक्य का सरल हिंदी अनुवाद"}';
        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: word, prompt: prompt })
            });
            const rData = await res.json();
            const txt = rData && rData.candidates && rData.candidates[0] && rData.candidates[0].content && rData.candidates[0].content.parts[0].text;
            if (!txt) return;
            const parsed = JSON.parse(txt.replace(/```json/gi, '').replace(/```/g, '').trim());
            const sBox = document.getElementById('synonymsText');
            const aBox = document.getElementById('antonymsText');
            if (sBox && parsed.synonyms) sBox.innerText = parsed.synonyms;
            if (aBox && parsed.antonyms) aBox.innerText = parsed.antonyms;
            if (parsed.example_hi) ensureExampleHiBox(parsed.example_hi);
        } catch (e) {}
    }

    if (typeof window.renderWordData === 'function') {
        const origRender = window.renderWordData;
        window.renderWordData = function(data) {
            if (data && data.hindi_pron) {
                data.hindi_pron = data.hindi_pron.replace(/-/g, '').trim();
            }
            origRender(data);
            const g = document.getElementById('breakdownGrid');
            if (g) {
                g.innerHTML = g.innerHTML
                    .replace(/\(Mool\)/g, '')
                    .replace(/\(Aage\)/g, '')
                    .replace(/\(Peeche\)/g, '');
            }
            ensureExampleHiBox('');
            if (data && data.word) {
                enrichLearnDetails(data.word, data.example || '');
            }
        };
    }
})();
