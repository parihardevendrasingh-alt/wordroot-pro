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
    let libSelectedLetter = 'ALL';
    const LIB_CACHE_KEY = 'wordroot_lib_cache_v1';

    function getLibCache() {
        try { return JSON.parse(localStorage.getItem(LIB_CACHE_KEY) || '{}'); } catch (e) { return {}; }
    }
    function setLibCache(k, val) {
        if (!k || !val) return;
        const c = getLibCache();
        c[k.toLowerCase()] = val;
        try { localStorage.setItem(LIB_CACHE_KEY, JSON.stringify(c)); } catch (e) {}
    }

    function escLib(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    window.speakRootCleanTeacher = function(rootStr, meanStr, exStr) {
        const parts = String(rootStr || '').split('/').map(function(p) { return p.replace(/-/g, '').trim(); }).filter(Boolean);
        const cleanMean = String(meanStr || '').split('(')[0].replace(/—/g, ' ').trim();
        let clips = [];
        if (parts.length > 1) {
            clips.push({ text: 'इस मूल जड़ के दो रूप हैं, ' + parts[0] + ' और ' + parts[1], pause: 450 });
        } else if (parts.length === 1) {
            clips.push({ text: parts[0], pause: 400 });
        }
        if (cleanMean) clips.push({ text: 'जिसका अर्थ है ' + cleanMean, pause: 450 });
        if (exStr) clips.push({ text: 'जैसे उदाहरण शब्द है, ' + exStr, pause: 0 });
        if (typeof playTeacherClips === 'function') playTeacherClips(clips);
    };

    async function enrichVisibleLibraryCards(items) {
        const cache = getLibCache();
        const missing = (items || []).slice(0, 8).filter(function(it) {
            return it && it.root && !cache[it.root.toLowerCase()];
        });
        if (!missing.length) return;
        const prompt = 'For each root/prefix/suffix item in ' + JSON.stringify(missing.map(function(m) { return { key: m.root, mean: m.meaning, ex: m.ex }; })) +
            ', return ONLY a valid JSON array without markdown: [{"key":"exact key","variants":[{"form":"CANT","pron":"कैंट","meaning":"गाना या गुनगुनाना (To sing)","examples":[{"word":"Cantata","pron":"कैंटाटा","hindi":"संगीत रचना"},{"word":"Incantation","pron":"इनकैंटेशन","hindi":"मंत्रोच्चार"}]}]}]';
        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: missing[0].root, prompt: prompt })
            });
            const rData = await res.json();
            const txt = rData && rData.candidates && rData.candidates[0] && rData.candidates[0].content && rData.candidates[0].content.parts[0].text;
            if (!txt) return;
            const clean = txt.split('```json').join('').split('```').join('').trim();
            const arr = JSON.parse(clean);
            if (Array.isArray(arr)) {
                arr.forEach(function(entry) {
                    if (entry && entry.key && Array.isArray(entry.variants)) {
                        setLibCache(entry.key, entry.variants);
                    }
                });
                const inp = document.getElementById('rootFilterInput');
                window.renderRootLibrary(inp ? inp.value : '');
            }
        } catch (e) {}
    }
    window.setLibLetterFilter = function(ltr) {
        libSelectedLetter = ltr;
        document.querySelectorAll('.lib-az-btn').forEach(function(b) {
            b.style.background = (b.getAttribute('data-ltr') === ltr) ? '#4f46e5' : '#0f172a';
            b.style.color = (b.getAttribute('data-ltr') === ltr) ? '#ffffff' : '#94a3b8';
        });
        const inp = document.getElementById('rootFilterInput');
        window.renderRootLibrary(inp ? inp.value : '');
    };

    function mountLibraryAZBar() {
        const modalHeader = document.querySelector('#rootsModal .modal-header h3');
        if (modalHeader) modalHeader.innerText = '📚 A-Z Master Library';
        const filterInp = document.getElementById('rootFilterInput');
        if (!filterInp || document.getElementById('libAZJumpBar')) return;
        const bar = document.createElement('div');
        bar.id = 'libAZJumpBar';
        bar.style.cssText = 'display:flex; flex-wrap:wrap; gap:4px; margin-bottom:10px;';
        const letters = ['ALL'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
        bar.innerHTML = letters.map(function(l) {
            const active = l === libSelectedLetter;
            return '<button class="lib-az-btn" data-ltr="' + l + '" onclick="setLibLetterFilter(\'' + l + '\')" style="padding:3px 7px; font-size:11px; border-radius:6px; border:1px solid #334155; cursor:pointer; background:' + (active ? '#4f46e5' : '#0f172a') + '; color:' + (active ? '#ffffff' : '#94a3b8') + ';">' + (l === 'ALL' ? 'All' : l) + '</button>';
        }).join('');
        filterInp.parentElement.insertBefore(bar, filterInp.nextSibling);
    }

    window.renderRootLibrary = function(q) {
        mountLibraryAZBar();
        const query = (q || '').trim().toLowerCase();
        const list = currentLibTab === 'prefixes' ? (typeof ALL_PREFIXES_DATA !== 'undefined' ? ALL_PREFIXES_DATA : [])
            : currentLibTab === 'suffixes' ? (typeof ALL_SUFFIXES_DATA !== 'undefined' ? ALL_SUFFIXES_DATA : [])
            : (typeof ALL_ROOTS_DATA !== 'undefined' ? ALL_ROOTS_DATA : []);

        const filtered = list.filter(function(i) {
            const cleanInitial = i.root.replace(/-/g, '').trim().toUpperCase().charAt(0);
            const matchLetter = (libSelectedLetter === 'ALL') || (cleanInitial === libSelectedLetter);
            const matchText = !query || i.root.toLowerCase().indexOf(query) !== -1 || i.meaning.toLowerCase().indexOf(query) !== -1 || i.ex.toLowerCase().indexOf(query) !== -1;
            return matchLetter && matchText;
        });

        const listBox = document.getElementById('rootLibraryList');
        if (!listBox) return;
        if (!filtered.length) {
            listBox.innerHTML = '<p style="color:#64748b; text-align:center; padding:15px;">कोई परिणाम नहीं मिला।</p>';
            return;
        }

        const cache = getLibCache();
        listBox.innerHTML = filtered.map(function(i) {
            const variants = cache[i.root.toLowerCase()];
            const safeRoot = escLib(i.root);
            const safeMean = escLib(i.meaning);
            const safeEx = escLib(i.ex);
            const primarySeed = escLib(i.root.split('/')[0].replace(/-/g, '').trim());

            let stackedHtml = '';
            if (Array.isArray(variants) && variants.length) {
                stackedHtml = variants.map(function(v) {
                    const exChips = (v.examples || []).map(function(exObj) {
                        const ew = escLib(exObj.word);
                        return '<button class="chip" data-w="' + ew + '" onclick="quickSearch(this.getAttribute(\'data-w\'))" style="font-size:11.5px; padding:4px 9px;">' +
                            '<strong>' + ew + '</strong> <span style="color:#38bdf8;">(' + escLib(exObj.pron) + ')</span> — <span style="color:#6ee7b7;">' + escLib(exObj.hindi) + '</span>' +
                        '</button>';
                    }).join('');
                    return '<div style="background:#1e293b; border-left:3px solid #10b981; padding:7px 10px; border-radius:8px; margin-bottom:6px;">' +
                        '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">' +
                            '<div><strong style="color:#fde047; font-size:14.5px;">' + escLib(v.form) + '</strong>' +
                            (v.pron ? ' <span style="color:#38bdf8; font-size:13px;">(' + escLib(v.pron) + ')</span>' : '') +
                            ' — <span style="color:#e2e8f0; font-size:13px;">' + escLib(v.meaning) + '</span></div>' +
                            '<button class="mini-spk" data-r="' + escLib(v.form) + '" data-m="' + escLib(v.meaning) + '" onclick="speakRootCleanTeacher(this.getAttribute(\'data-r\'), this.getAttribute(\'data-m\'), \'\')">🔊</button>' +
                        '</div>' +
                        (exChips ? '<div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:6px;">' + exChips + '</div>' : '') +
                    '</div>';
                }).join('');
            } else {
                const rawParts = i.root.split('/').map(function(p) { return p.trim(); }).filter(Boolean);
                stackedHtml = rawParts.map(function(p) {
                    return '<div style="background:#1e293b; border-left:3px solid #10b981; padding:6px 10px; border-radius:8px; margin-bottom:5px; display:flex; justify-content:space-between; align-items:center;">' +
                        '<div><strong style="color:#fde047; font-size:14px;">' + escLib(p) + '</strong> — <span style="color:#cbd5e1; font-size:12.5px;">' + safeMean + '</span></div>' +
                        '<button class="mini-spk" data-r="' + escLib(p) + '" data-m="' + safeMean + '" data-e="' + safeEx + '" onclick="speakRootCleanTeacher(this.getAttribute(\'data-r\'), this.getAttribute(\'data-m\'), this.getAttribute(\'data-e\'))">🔊</button>' +
                    '</div>';
                }).join('') +
                '<div style="margin-top:4px;"><button class="chip" data-w="' + safeEx + '" onclick="quickSearch(this.getAttribute(\'data-w\'))">उदाहरण: <strong>' + safeEx + '</strong> का पूरा विश्लेषण ➔</button></div>';
            }

            return '<div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:11px; margin-bottom:8px;">' +
                stackedHtml +
                '<div style="display:flex; justify-content:flex-end; margin-top:6px;">' +
                    '<button class="step-tab" data-seed="' + primarySeed + '" onclick="closeModal(\'rootsModal\'); exploreRoot(this.getAttribute(\'data-seed\'))" style="font-size:11px; padding:4px 10px; color:#a5b4fc; border-color:#4f46e5;">🔗 पूरा शब्द-परिवार देखें</button>' +
                '</div>' +
            '</div>';
        }).join('');

        enrichVisibleLibraryCards(filtered);
    };

    window.renderRootLibrary('');
    window.speakRootCleanTeacher = function(rootStr, meanStr, exStr, explicitPron) {
        const cache = getLibCache();
        const parts = String(rootStr || '').split('/').map(function(p) { return p.replace(/-/g, '').trim(); }).filter(Boolean);
        let spokenNames = [];
        parts.forEach(function(p) {
            let foundPron = explicitPron || '';
            if (!foundPron) {
                Object.keys(cache).forEach(function(k) {
                    const arr = cache[k];
                    if (Array.isArray(arr)) {
                        arr.forEach(function(v) {
                            if (v.form && v.form.replace(/-/g, '').trim().toLowerCase() === p.toLowerCase() && v.pron) {
                                foundPron = v.pron;
                            }
                        });
                    }
                });
            }
            spokenNames.push(foundPron || p.toLowerCase());
        });
        const cleanMean = String(meanStr || '').split('(')[0].replace(/—/g, ' ').trim();
        let clips = [];
        if (spokenNames.length > 1) {
            clips.push({ text: 'इस जड़ के दो रूप हैं, ' + spokenNames[0] + ' और ' + spokenNames[1], pause: 450 });
        } else if (spokenNames.length === 1) {
            clips.push({ text: spokenNames[0], pause: 400 });
        }
        if (cleanMean) clips.push({ text: 'जिसका अर्थ है ' + cleanMean, pause: 450 });
        if (exStr) clips.push({ text: 'जैसे उदाहरण शब्द है, ' + exStr, pause: 0 });
        if (typeof playTeacherClips === 'function') playTeacherClips(clips);
    };

    window.exploreRoot = async function(rootText) {
        const cleanRoot = String(rootText || '').trim();
        if (!cleanRoot) return;
        const titleEl = document.getElementById('rootFamilyTitle');
        const famBody = document.getElementById('rootFamilyBody');
        if (titleEl) titleEl.innerText = '🔗 Root Word Family: "' + cleanRoot + '"';
        if (famBody) famBody.innerHTML = '<div style="text-align:center; padding:25px; color:#38bdf8;">⏳ "' + escLib(cleanRoot) + '" का शुद्ध शब्द-परिवार तैयार हो रहा है...</div>';
        if (typeof openModal === 'function') openModal('rootFamilyModal');

        const fCacheKey = 'wordroot_family_clean_v1';
        let fCache = {};
        try { fCache = JSON.parse(localStorage.getItem(fCacheKey) || '{}'); } catch (e) {}
        let wordsList = fCache[cleanRoot.toLowerCase()];

        if (!Array.isArray(wordsList) || !wordsList.length) {
            const prompt = 'List 6 genuine, commonly used English words strictly derived from the Latin/Greek root "' + cleanRoot + '" (exclude unrelated words). ' +
                'Return ONLY valid JSON array without markdown: [{"word":"Acrid","pron":"ऐक्रिड","hindi":"कड़वा या तीखा","breakdown":"acr (तीखा) + id"}]';
            try {
                const res = await fetch('/api/search', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ word: cleanRoot, prompt: prompt })
                });
                const rData = await res.json();
                const txt = rData && rData.candidates && rData.candidates[0] && rData.candidates[0].content && rData.candidates[0].content.parts[0].text;
                if (txt) {
                    const cleanJson = txt.split('```json').join('').split('```').join('').trim();
                    const parsed = JSON.parse(cleanJson);
                    if (Array.isArray(parsed) && parsed.length) {
                        wordsList = parsed;
                        fCache[cleanRoot.toLowerCase()] = parsed;
                        try { localStorage.setItem(fCacheKey, JSON.stringify(fCache)); } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        if (!famBody) return;
        if (!Array.isArray(wordsList) || !wordsList.length) {
            famBody.innerHTML = '<div style="text-align:center; padding:20px; color:#fb7185;">इस रूट के शब्द अभी लोड नहीं हो सके—कृपया पुनः प्रयास करें।</div>';
            return;
        }

        famBody.innerHTML = wordsList.map(function(w) {
            const ew = escLib(w.word);
            const ep = escLib(w.pron);
            const eh = escLib(w.hindi);
            const eb = escLib(w.breakdown);
            return '<div style="background:#0f172a; border:1px solid #334155; border-radius:10px; padding:11px 14px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px;">' +
                '<div>' +
                    '<div style="font-size:15.5px; font-weight:700; color:#ffffff;">' + ew +
                        (ep ? ' <span style="color:#38bdf8; font-weight:normal; font-size:13.5px;">(' + ep + ')</span>' : '') +
                    '</div>' +
                    '<div style="color:#6ee7b7; font-size:13.5px; margin-top:2px;">' + eh + '</div>' +
                    (eb ? '<div style="color:#94a3b8; font-size:12px; margin-top:3px;">🌱 ' + eb + '</div>' : '') +
                '</div>' +
                '<div style="display:flex; gap:6px; align-items:center; flex-shrink:0;">' +
                    '<button class="mini-spk" data-w="' + ew + '" data-h="' + eh + '" onclick="playTeacherClips([{text:this.getAttribute(\'data-w\'),pause:350},{text:\'जिसका अर्थ है, \'+this.getAttribute(\'data-h\'),pause:0}])">🔊</button>' +
                    '<button class="step-tab" data-w="' + ew + '" onclick="closeModal(\'rootFamilyModal\'); quickSearch(this.getAttribute(\'data-w\'))" style="font-size:12px; padding:6px 10px; color:#38bdf8; border-color:#0284c7;">देखें ➔</button>' +
                '</div>' +
            '</div>';
        }).join('');
    };
})();
