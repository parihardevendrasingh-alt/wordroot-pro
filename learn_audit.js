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
    let activeTrackLvl = 'daily';
    const TRACK_CACHE_KEY = 'wordroot_tracks_clean_v1';

    const INSTANT_TRACK_WORDS = {
        daily: [
            { word: 'Grateful', pron: 'ग्रेटफुल', hindi: 'आभारी / कृतज्ञ', breakdown: 'grat (कृपा/धन्यवाद) + ful (भरा हुआ)' },
            { word: 'Diligent', pron: 'डिलिजेंट', hindi: 'परिश्रमी / मेहनती', breakdown: 'di (चुनना) + leg (लगन से कार्य करना)' },
            { word: 'Observe', pron: 'ऑब्ज़र्व', hindi: 'ध्यान से देखना / निरीक्षण करना', breakdown: 'ob (सामने) + serv (निगरानी रखना)' },
            { word: 'Fragile', pron: 'फ्रैजाइल', hindi: 'नाज़ुक / आसानी से टूटने वाला', breakdown: 'frag (टूटना) + ile (योग्य)' },
            { word: 'Hasty', pron: 'हेस्टी', hindi: 'जल्दबाज़ / उतावला', breakdown: 'hast (शीघ्रता) + y (युक्त)' },
            { word: 'Collaborate', pron: 'कोलैबोरेट', hindi: 'मिलकर काम करना / सहयोग करना', breakdown: 'col (साथ) + labor (परिश्रम) + ate' }
        ],
        exams: [
            { word: 'Benevolent', pron: 'बेनेवोलेंट', hindi: 'दयालु / परोपकारी', breakdown: 'bene (अच्छा) + vol (इच्छा) + ent' },
            { word: 'Credible', pron: 'क्रेडिबल', hindi: 'विश्वसनीय / भरोसेमंद', breakdown: 'cred (विश्वास) + ible (योग्य)' },
            { word: 'Amicable', pron: 'एमिकेबल', hindi: 'मैत्रीपूर्ण / सौहार्दपूर्ण', breakdown: 'amic (मित्र) + able (योग्य)' },
            { word: 'Meticulous', pron: 'मेटिकुलस', hindi: 'अति सावधान / बारीकी से काम करने वाला', breakdown: 'metus (सावधानी) + ous (पूर्ण)' },
            { word: 'Integrity', pron: 'इंटेग्रिटी', hindi: 'ईमानदारी / नैतिक दृढ़ता', breakdown: 'integr (अखंड / संपूर्ण) + ity' },
            { word: 'Candid', pron: 'कैंडिड', hindi: 'स्पष्टवादी / निष्कपट', breakdown: 'cand (चमकदार / साफ़) + id' }
        ],
        advanced: [
            { word: 'Eloquent', pron: 'एलोकेंट', hindi: 'प्रभावशाली वक्ता / वाक्पटु', breakdown: 'e (बाहर) + loqu (बोलना) + ent' },
            { word: 'Resilient', pron: 'रेज़िलिएंट', hindi: 'कठिनाई से उबरने वाला / अडिग', breakdown: 're (पुनः) + sal (उछलना) + ent' },
            { word: 'Lucid', pron: 'लूसिड', hindi: 'अत्यंत स्पष्ट और समझने योग्य', breakdown: 'luc (प्रकाश / चमक) + id' },
            { word: 'Astute', pron: 'अस्ट्यूट', hindi: 'चतुर / सूक्ष्म बुद्धि वाला', breakdown: 'astut (तीक्ष्ण बुद्धि)' },
            { word: 'Intricate', pron: 'इंट्रिकेट', hindi: 'जटिल / बारीक पेचीदा', breakdown: 'in (अंदर) + tric (उलझन) + ate' },
            { word: 'Persevere', pron: 'पर्सिवियर', hindi: 'कठिनाई के बावजूद डटे रहना', breakdown: 'per (पूरी तरह) + sever (दृढ़ रहना)' }
        ]
    };

    function getTrackStorage() {
        try { return JSON.parse(localStorage.getItem(TRACK_CACHE_KEY) || '{}'); } catch (e) { return {}; }
    }
    function saveTrackStorage(lvl, arr) {
        const s = getTrackStorage();
        s[lvl] = arr;
        try { localStorage.setItem(TRACK_CACHE_KEY, JSON.stringify(s)); } catch (e) {}
    }

    function renderTrackCardsList(lvl, list) {
        const box = document.getElementById('cleanTracksBody');
        if (!box) return;
        box.innerHTML = (list || []).map(function(w) {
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
                    '<button class="step-tab" data-w="' + ew + '" onclick="closeModal(\'tracksModal\'); quickSearch(this.getAttribute(\'data-w\'))" style="font-size:12px; padding:6px 10px; color:#38bdf8; border-color:#0284c7;">देखें ➔</button>' +
                '</div>' +
            '</div>';
        }).join('');
    }
    window.switchCleanTrackLevel = function(lvl) {
        activeTrackLvl = lvl;
        ['daily', 'exams', 'advanced'].forEach(function(k) {
            const b = document.getElementById('trkTab-' + k);
            if (b) {
                if (k === lvl) b.classList.add('active');
                else b.classList.remove('active');
            }
        });
        const stored = getTrackStorage()[lvl];
        const list = (Array.isArray(stored) && stored.length) ? stored : (INSTANT_TRACK_WORDS[lvl] || []);
        renderTrackCardsList(lvl, list);
    };

    window.fetchFreshTrackBatch = async function() {
        const box = document.getElementById('cleanTracksBody');
        if (box) box.innerHTML = '<div style="text-align:center; padding:25px; color:#38bdf8;">⏳ नए सार्थक शब्द तैयार हो रहे हैं...</div>';
        const levelDesc = activeTrackLvl === 'daily' ? 'everyday practical English'
            : activeTrackLvl === 'exams' ? 'SSC, Banking, and competitive exam vocabulary'
            : 'advanced GRE and expressive English vocabulary';
        const prompt = 'Provide 6 useful, high-frequency ' + levelDesc + ' words (avoid obscure chemical terms or Greek letters). ' +
            'Return ONLY a valid JSON array without markdown: [{"word":"Word","pron":"सही देवनागरी उच्चारण","hindi":"सटीक हिंदी अर्थ","breakdown":"सरल Root विच्छेद"}]';
        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: activeTrackLvl, prompt: prompt })
            });
            const rData = await res.json();
            const txt = rData && rData.candidates && rData.candidates[0] && rData.candidates[0].content && rData.candidates[0].content.parts[0].text;
            if (txt) {
                const parsed = JSON.parse(txt.split('```json').join('').split('```').join('').trim());
                if (Array.isArray(parsed) && parsed.length) {
                    saveTrackStorage(activeTrackLvl, parsed);
                    renderTrackCardsList(activeTrackLvl, parsed);
                    return;
                }
            }
        } catch (e) {}
        renderTrackCardsList(activeTrackLvl, INSTANT_TRACK_WORDS[activeTrackLvl] || []);
    };
    window.openLevelTracks = function() {
        const modalEl = document.getElementById('levelTracksModal') || document.getElementById('tracksModal') || document.getElementById('curatedTracksModal') || document.getElementById('rootFamilyModal');
        if (!modalEl) return;
        const innerCard = modalEl.querySelector('.modal-content') || modalEl.firstElementChild || modalEl;

        innerCard.innerHTML =
            '<div class="modal-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">' +
                '<h3 style="margin:0; color:#fbbf24;">🎯 Level 1-2-3 Tracks</h3>' +
                '<button onclick="closeModal(\'' + modalEl.id + '\')" style="background:none; border:none; color:#94a3b8; font-size:20px; cursor:pointer;">✖</button>' +
            '</div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">' +
                '<button id="trkTab-daily" class="step-tab active" style="flex:1; padding:10px;" onclick="switchCleanTrackLevel(\'daily\')">🌱 Level 1: Daily</button>' +
                '<button id="trkTab-exams" class="step-tab" style="flex:1; padding:10px;" onclick="switchCleanTrackLevel(\'exams\')">📘 Level 2: Exams</button>' +
                '<button id="trkTab-advanced" class="step-tab" style="flex:1; padding:10px;" onclick="switchCleanTrackLevel(\'advanced\')">🎓 Level 3: Advanced</button>' +
                '<button class="btn-search" style="padding:10px 14px; background:#0284c7;" onclick="fetchFreshTrackBatch()">🔄 नए शब्द</button>' +
            '</div>' +
            '<div id="cleanTracksBody"></div>';

        if (typeof openModal === 'function') openModal(modalEl.id);
        else modalEl.style.display = 'flex';
        window.switchCleanTrackLevel('daily');
    };
    const REV_CACHE_KEY = 'wordroot_reverse_pro_v1';
    function getRevCache() {
        try { return JSON.parse(localStorage.getItem(REV_CACHE_KEY) || '{}'); } catch (e) { return {}; }
    }
    function setRevCache(q, arr) {
        if (!q || !Array.isArray(arr)) return;
        const c = getRevCache();
        c[q.trim().toLowerCase()] = arr;
        try { localStorage.setItem(REV_CACHE_KEY, JSON.stringify(c)); } catch (e) {}
    }

    function renderReverseCards(list) {
        const resBox = document.getElementById('revProResults');
        if (!resBox) return;
        if (!Array.isArray(list) || !list.length) {
            resBox.innerHTML = '<div style="text-align:center; padding:18px; color:#fb7185;">कोई सटीक परिणाम नहीं मिला—कृपया भाव थोड़ा और स्पष्ट लिखें।</div>';
            return;
        }
        resBox.innerHTML = list.map(function(item) {
            const ew = escLib(item.word);
            const ep = escLib(item.pron);
            const eh = escLib(item.hindi);
            const tone = escLib(item.tone || 'General');
            const root = escLib(item.breakdown || '');
            const exEn = escLib(item.example_en || '');
            const exHi = escLib(item.example_hi || '');
            return '<div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:12px 14px; margin-bottom:10px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">' +
                    '<div>' +
                        '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">' +
                            '<strong style="font-size:16.5px; color:#ffffff;">' + ew + '</strong>' +
                            (ep ? '<span style="color:#38bdf8; font-size:13.5px;">(' + ep + ')</span>' : '') +
                            '<span style="background:rgba(99,102,241,0.2); color:#a5b4fc; border:1px solid rgba(99,102,241,0.4); padding:1px 8px; border-radius:10px; font-size:11px;">' + tone + '</span>' +
                        '</div>' +
                        '<div style="color:#6ee7b7; font-size:13.5px; margin-top:3px; font-weight:600;">' + eh + '</div>' +
                        (root ? '<div style="color:#94a3b8; font-size:12px; margin-top:3px;">🌱 ' + root + '</div>' : '') +
                    '</div>' +
                    '<div style="display:flex; gap:6px; align-items:center; flex-shrink:0;">' +
                        '<button class="mini-spk" data-w="' + ew + '" data-h="' + eh + '" data-ex="' + exEn + '" onclick="playTeacherClips([{text:this.getAttribute(\'data-w\'),pause:350},{text:\'जिसका अर्थ है, \'+this.getAttribute(\'data-h\'),pause:400},{text:this.getAttribute(\'data-ex\'),pause:0}])">🔊</button>' +
                        '<button class="step-tab" data-w="' + ew + '" onclick="closeModal(\'reverseFinderModal\'); quickSearch(this.getAttribute(\'data-w\'))" style="font-size:12px; padding:6px 10px; color:#38bdf8; border-color:#0284c7;">देखें ➔</button>' +
                    '</div>' +
                '</div>' +
                (exEn ? '<div style="background:#1e293b; border-left:3px solid #10b981; padding:7px 10px; border-radius:6px; margin-top:8px; font-size:12.5px; color:#e2e8f0;">' +
                    '<div>💬 ' + exEn + '</div>' +
                    (exHi ? '<div style="color:#a7f3d0; margin-top:2px;">📝 ' + exHi + '</div>' : '') +
                '</div>' : '') +
            '</div>';
        }).join('');
    }
    window.runProReverseSearch = async function(customQuery) {
        document.querySelectorAll('.rev-preset-chip').forEach(function(b) {
            b.style.background = '#1e293b';
            b.style.borderColor = '#475569';
            b.style.color = '#e2e8f0';
        });
        if (arguments[1]) {
            arguments[1].style.background = '#4f46e5';
            arguments[1].style.borderColor = '#818cf8';
            arguments[1].style.color = '#ffffff';
        }

        const inp = document.getElementById('revProInput');
        const q = (customQuery !== undefined) ? String(customQuery).trim() : (inp ? inp.value.trim() : '');
        if (!q) return;
        if (inp && customQuery !== undefined) inp.value = q;

        const cached = getRevCache()[q.toLowerCase()];
        if (Array.isArray(cached) && cached.length) {
            renderReverseCards(cached);
            return;
        }

        const resBox = document.getElementById('revProResults');
        if (resBox) resBox.innerHTML = '<div style="text-align:center; padding:22px; color:#38bdf8;">⏳ "' + escLib(q) + '" के लिए सटीक अंग्रेजी शब्द और प्रयोग तैयार हो रहे हैं...</div>';

        const prompt = 'The user describes a Hindi idea, emotion, or situation: "' + q + '". ' +
            'Suggest 4 distinct, accurate English words with nuance differences (e.g., Formal/Office, Daily Conversation, Exam One-Word). ' +
            'Return ONLY a valid JSON array without markdown: ' +
            '[{"word":"Reticent","pron":"रेटिसेंट","tone":"Formal / साहित्यिक","hindi":"स्वभाव से कम बोलने वाला / संकोची","breakdown":"re (पीछे) + tic (चुप रहना) + ent","example_en":"She is reticent about her personal achievements.","example_hi":"वह अपनी व्यक्तिगत उपलब्धियों के बारे में कम बोलती हैं।"}]';

        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: q, prompt: prompt })
            });
            const rData = await res.json();
            const txt = rData && rData.candidates && rData.candidates[0] && rData.candidates[0].content && rData.candidates[0].content.parts[0].text;
            if (txt) {
                const parsed = JSON.parse(txt.split('```json').join('').split('```').join('').trim());
                if (Array.isArray(parsed) && parsed.length) {
                    setRevCache(q, parsed);
                    renderReverseCards(parsed);
                    return;
                }
            }
        } catch (e) {}
        renderReverseCards([]);
    };
    window.openReverseFinder = function() {
        const modalEl = document.getElementById('reverseFinderModal');
        if (!modalEl) return;
        const innerCard = modalEl.querySelector('.modal-content');
        if (!innerCard) return;

        innerCard.innerHTML =
            '<div class="modal-header">' +
                '<h3 style="color:#fbbf24;">💡 Reverse Idea Finder</h3>' +
                '<button onclick="closeModal(\'reverseFinderModal\')" style="background:none; color:#94a3b8; font-size:18px; border:none; cursor:pointer;">✖</button>' +
            '</div>' +
            '<p style="font-size:12.5px; color:#94a3b8; margin-bottom:10px;">कोई भी हिंदी भाव, परिस्थिति या वाक्य लिखें—सटीक अंग्रेजी शब्द, उनका सूक्ष्म अंतर (Tone) और तैयार वाक्य पाएं:</p>' +
            '<div style="display:flex; gap:8px; margin-bottom:10px;">' +
                '<input type="text" id="revProInput" placeholder="जैसे: बिना स्वार्थ मदद करने वाला, या विनम्रता से मना करना..." onkeypress="if(event.key===\'Enter\') runProReverseSearch()" style="flex:1; padding:10px 12px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#ffffff; font-size:13px;">' +
                '<button class="btn-search" style="background:#0284c7;" onclick="runProReverseSearch()">🔍 खोजें</button>' +
            '</div>' +
            '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">' +
                '<button class="chip rev-preset-chip" onclick="runProReverseSearch(\'ऑफिस में विनम्रता से मना करना या असहमति जताने के शब्द\', this)">💼 Office & Email</button>' +
                '<button class="chip rev-preset-chip" onclick="runProReverseSearch(\'जो बहुत कम बोलता हो या शांत रहता हो\', this)">🧠 One-Word (Exams)</button>' +
                '<button class="chip rev-preset-chip" onclick="runProReverseSearch(\'बिना स्वार्थ दूसरों की मदद करने वाला\', this)">💬 Daily Emotions</button>' +
                '<button class="chip rev-preset-chip" onclick="runProReverseSearch(\'प्रभावशाली और स्पष्ट भाषण देने वाला\', this)">🗣️ Public Speaking</button>' +
            '</div>' +
            '<div id="revProResults" style="max-height:55vh; overflow-y:auto;"></div>';
    };

    const origOpenModalFn = window.openModal;
    window.openModal = function(id) {
        if (id === 'reverseFinderModal') {
            window.openReverseFinder();
        }
        if (typeof origOpenModalFn === 'function') origOpenModalFn(id);
    };
    window.openStudyGuide = function() {
        const modalEl = document.getElementById('studyGuideModal');
        if (!modalEl) return;
        const innerCard = modalEl.querySelector('.modal-content');
        if (!innerCard) return;

        const sections = [
            { color: '#34d399', title: '1. 📚 Learn & Roots (मुख्य विश्लेषण पृष्ठ)', desc: 'किसी भी अंग्रेजी शब्द को खोजें। यह पृष्ठ शब्द को Prefix, Root और Suffix में तोड़कर उसका सही देवनागरी उच्चारण, सरल हिंदी अर्थ, Synonyms-Antonyms (हिंदी अर्थ सहित) और उदाहरण वाक्य दिखाता है। किसी भी Root कार्ड पर क्लिक करके उसका पूरा शब्द-परिवार देखें।' },
            { color: '#c084fc', title: '2. 📖 Moral Stories (संदर्भ आधारित कहानियाँ)', desc: 'नैतिक कहानियों के माध्यम से शब्दों को वास्तविक संदर्भ में सीखें। कहानी के भीतर हाइलाइट किए गए शब्दों पर क्लिक करने से तुरंत उनका उच्चारण, Root और हिंदी अर्थ दिखता है।' },
            { color: '#818cf8', title: '3. 🃏 Smart Flashcards (स्मरण कार्ड्स)', desc: 'Main Dictionary, 400+ Roots, Story Words और Saved डेक से अभ्यास करें। हर कार्ड के पीछे सही उच्चारण, हिंदी अर्थ, Root सूत्र, Synonym-Antonym और उदाहरण वाक्य मिलता है।' },
            { color: '#fbbf24', title: '4. 🧠 Smart Mastery Quiz (मूल्यांकन प्रश्नोत्तरी)', desc: 'Meaning, Root Application, Context और Antonym पर आधारित प्रश्नों से अपनी समझ परखें। हर उत्तर के बाद संपूर्ण व्याख्या कार्ड और टीचर आवाज़ में स्पष्टीकरण उपलब्ध है।' },
            { color: '#38bdf8', title: '5. 🎧 Hands-Free Continuous Audio (निरंतर श्रवण)', desc: 'टहलते या यात्रा करते समय बिना स्क्रीन देखे सुनें। Start दबाने पर आपकी चुनी हुई श्रेणी के शब्द, उच्चारण, अर्थ और उदाहरण वाक्य तब तक लगातार चलते हैं जब तक आप खुद न रोकें।' },
            { color: '#34d399', title: '6. 📚 A-Z Library • 🎯 Level Tracks • 💡 Reverse Finder', desc: 'A-Z Library से सभी Roots/Prefixes/Suffixes देखें, Level 1-2-3 Tracks से स्तर-आधारित शब्द सीखें, और Reverse Idea Finder में कोई भी हिंदी भाव लिखकर सटीक अंग्रेजी शब्द व उसका प्रयोग संदर्भ (Tone) पाएं।' }
        ];

        innerCard.innerHTML =
            '<div class="modal-header">' +
                '<h3 style="color:#a5b4fc;">📖 Study Guide (ऐप उपयोग मार्गदर्शिका)</h3>' +
                '<button onclick="closeStudyGuide()" style="background:none; color:#94a3b8; font-size:18px; border:none; cursor:pointer;">✖</button>' +
            '</div>' +
            '<div style="display:flex; flex-direction:column; gap:10px; font-size:13px; color:#e2e8f0; line-height:1.55;">' +
                sections.map(function(s) {
                    return '<div style="background:#0f172a; padding:11px 13px; border-radius:10px; border-left:3px solid ' + s.color + ';">' +
                        '<strong style="color:' + s.color + '; font-size:13.5px;">' + s.title + '</strong>' +
                        '<p style="margin-top:4px; color:#cbd5e1;">' + s.desc + '</p>' +
                    '</div>';
                }).join('') +
            '</div>';

        modalEl.classList.add('active');
    };
    const glowStyle = document.createElement('style');
    glowStyle.innerHTML =
        '.spk-live-playing { background: rgba(16, 185, 129, 0.28) !important; border-color: #34d399 !important; color: #fde047 !important; box-shadow: 0 0 12px rgba(52, 211, 153, 0.75) !important; transform: scale(1.06); transition: 0.15s; }' +
        '.spk-live-paused { background: rgba(245, 158, 11, 0.25) !important; border-color: #fbbf24 !important; color: #fde047 !important; box-shadow: 0 0 8px rgba(245, 158, 11, 0.55) !important; transition: 0.15s; }' +
        '.btn-click-active { background: #4f46e5 !important; color: #ffffff !important; border-color: #818cf8 !important; box-shadow: 0 0 10px rgba(99, 102, 241, 0.7) !important; }';
    document.head.appendChild(glowStyle);

    let activeSpkBtn = null;
    let activeSpkOrigText = '';
    let isAudioPausedState = false;
    let singleClickTimer = null;

    function resetActiveSpeakerUI() {
        if (activeSpkBtn) {
            activeSpkBtn.classList.remove('spk-live-playing', 'spk-live-paused');
            if (activeSpkOrigText) activeSpkBtn.innerText = activeSpkOrigText;
            activeSpkBtn = null;
            activeSpkOrigText = '';
        }
        isAudioPausedState = false;
    }

    function setSpeakerStateUI(btn, state) {
        if (!btn) return;
        if (activeSpkBtn && activeSpkBtn !== btn) {
            resetActiveSpeakerUI();
        }
        if (!activeSpkBtn) {
            activeSpkBtn = btn;
            activeSpkOrigText = btn.innerText;
        }
        btn.classList.remove('spk-live-playing', 'spk-live-paused');
        if (state === 'playing') {
            btn.classList.add('spk-live-playing');
            btn.innerText = activeSpkOrigText.indexOf(' ') !== -1 ? activeSpkOrigText.replace(/^[^\s]+/, '⏸️') : '⏸️';
        } else if (state === 'paused') {
            btn.classList.add('spk-live-paused');
            btn.innerText = activeSpkOrigText.indexOf(' ') !== -1 ? activeSpkOrigText.replace(/^[^\s]+/, '▶️') : '▶️';
        } else {
            resetActiveSpeakerUI();
        }
    }

    const origStopAllFn = window.stopAllAudio;
    window.stopAllAudio = function() {
        if (typeof origStopAllFn === 'function') origStopAllFn();
        resetActiveSpeakerUI();
    };
    const origPlayTeacherFn = window.playTeacherClips;
    window.playTeacherClips = function(clips, onComplete) {
        const currentBtn = activeSpkBtn;
        const currentOrig = activeSpkOrigText;
        if (typeof origStopAllFn === 'function') origStopAllFn();
        if (currentBtn) {
            activeSpkBtn = currentBtn;
            activeSpkOrigText = currentOrig;
            setSpeakerStateUI(currentBtn, 'playing');
        }
        if (typeof origPlayTeacherFn === 'function') {
            origPlayTeacherFn(clips, function() {
                resetActiveSpeakerUI();
                if (typeof onComplete === 'function') onComplete();
            });
        }
    };

    document.addEventListener('click', function(e) {
        const navActionBtn = e.target.closest('button');
        if (navActionBtn && navActionBtn.innerText && navActionBtn.innerText.indexOf('देखें') !== -1) {
            navActionBtn.classList.add('btn-click-active');
            navActionBtn.innerText = '⏳ खुल रहा है...';
        }

        const spkBtn = e.target.closest('.mini-spk, .btn-speak, button[onclick*="speak"], button[onclick*="teach"], button[onclick*="playTeacherClips"], button[onclick*="playVisualStoryPlayer"]');
        if (!spkBtn) return;

        if (activeSpkBtn === spkBtn) {
            e.preventDefault();
            e.stopImmediatePropagation();

            if (singleClickTimer) {
                clearTimeout(singleClickTimer);
                singleClickTimer = null;
                window.stopAllAudio();
                return;
            }

            singleClickTimer = setTimeout(function() {
                singleClickTimer = null;
                if (!isAudioPausedState) {
                    isAudioPausedState = true;
                    if (activeAudio && !activeAudio.paused) activeAudio.pause();
                    if (window.speechSynthesis && window.speechSynthesis.speaking) window.speechSynthesis.pause();
                    setSpeakerStateUI(spkBtn, 'paused');
                } else {
                    isAudioPausedState = false;
                    if (activeAudio && activeAudio.paused) activeAudio.play().catch(function() {});
                    if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
                    setSpeakerStateUI(spkBtn, 'playing');
                }
            }, 240);
        } else {
            if (singleClickTimer) { clearTimeout(singleClickTimer); singleClickTimer = null; }
            resetActiveSpeakerUI();
            activeSpkBtn = spkBtn;
            activeSpkOrigText = spkBtn.innerText;
            setSpeakerStateUI(spkBtn, 'playing');
        }
    }, true);
    
    const glowStyle = document.createElement('style');
    glowStyle.innerHTML =
        '.spk-live-playing { background: rgba(16, 185, 129, 0.28) !important; border-color: #34d399 !important; color: #fde047 !important; box-shadow: 0 0 12px rgba(52, 211, 153, 0.75) !important; transform: scale(1.06); transition: 0.15s; }' +
        '.spk-live-paused { background: rgba(245, 158, 11, 0.25) !important; border-color: #fbbf24 !important; color: #fde047 !important; box-shadow: 0 0 8px rgba(245, 158, 11, 0.55) !important; transition: 0.15s; }' +
        '.btn-click-active { background: #4f46e5 !important; color: #ffffff !important; border-color: #818cf8 !important; box-shadow: 0 0 10px rgba(99, 102, 241, 0.7) !important; }';
    document.head.appendChild(glowStyle);

    let activeSpkBtn = null;
    let activeSpkOrigText = '';
    let isAudioPausedState = false;
    let singleClickTimer = null;

    function resetActiveSpeakerUI() {
        if (activeSpkBtn) {
            activeSpkBtn.classList.remove('spk-live-playing', 'spk-live-paused');
            if (activeSpkOrigText) activeSpkBtn.innerText = activeSpkOrigText;
            activeSpkBtn = null;
            activeSpkOrigText = '';
        }
        isAudioPausedState = false;
    }

    function setSpeakerStateUI(btn, state) {
        if (!btn) return;
        if (activeSpkBtn && activeSpkBtn !== btn) resetActiveSpeakerUI();
        if (!activeSpkBtn) {
            activeSpkBtn = btn;
            activeSpkOrigText = btn.innerText;
        }
        btn.classList.remove('spk-live-playing', 'spk-live-paused');
        if (state === 'playing') {
            btn.classList.add('spk-live-playing');
            btn.innerText = activeSpkOrigText.indexOf(' ') !== -1 ? activeSpkOrigText.replace(/^[^\s]+/, '⏸️') : '⏸️';
        } else if (state === 'paused') {
            btn.classList.add('spk-live-paused');
            btn.innerText = activeSpkOrigText.indexOf(' ') !== -1 ? activeSpkOrigText.replace(/^[^\s]+/, '▶️') : '▶️';
        } else {
            resetActiveSpeakerUI();
        }
    }

    const origStopAllFn = window.stopAllAudio;
    window.stopAllAudio = function() {
        if (typeof origStopAllFn === 'function') origStopAllFn();
        resetActiveSpeakerUI();
    };

    const origPlayTeacherFn = window.playTeacherClips;
    window.playTeacherClips = function(clips, onComplete) {
        const currentBtn = activeSpkBtn;
        const currentOrig = activeSpkOrigText;
        if (typeof origStopAllFn === 'function') origStopAllFn();
        if (currentBtn) {
            activeSpkBtn = currentBtn;
            activeSpkOrigText = currentOrig;
            setSpeakerStateUI(currentBtn, 'playing');
        }
        if (typeof origPlayTeacherFn === 'function') {
            origPlayTeacherFn(clips, function() {
                resetActiveSpeakerUI();
                if (typeof onComplete === 'function') onComplete();
            });
        }
    };

    document.addEventListener('click', function(e) {
        const navActionBtn = e.target.closest('button');
        if (navActionBtn && navActionBtn.innerText && navActionBtn.innerText.indexOf('देखें') !== -1) {
            navActionBtn.classList.add('btn-click-active');
            navActionBtn.innerText = '⏳ खुल रहा है...';
        }

        const spkBtn = e.target.closest('.mini-spk, .btn-speak, button[onclick*="speak"], button[onclick*="teach"], button[onclick*="playTeacherClips"], button[onclick*="playVisualStoryPlayer"]');
        if (!spkBtn) return;

        if (activeSpkBtn === spkBtn) {
            e.preventDefault();
            e.stopImmediatePropagation();

            if (singleClickTimer) {
                clearTimeout(singleClickTimer);
                singleClickTimer = null;
                window.stopAllAudio();
                return;
            }

            singleClickTimer = setTimeout(function() {
                singleClickTimer = null;
                if (!isAudioPausedState) {
                    isAudioPausedState = true;
                    if (activeAudio && !activeAudio.paused) activeAudio.pause();
                    if (window.speechSynthesis && window.speechSynthesis.speaking) window.speechSynthesis.pause();
                    setSpeakerStateUI(spkBtn, 'paused');
                } else {
                    isAudioPausedState = false;
                    if (activeAudio && activeAudio.paused) activeAudio.play().catch(function() {});
                    if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
                    setSpeakerStateUI(spkBtn, 'playing');
                }
            }, 240);
        } else {
            if (singleClickTimer) { clearTimeout(singleClickTimer); singleClickTimer = null; }
            resetActiveSpeakerUI();
            activeSpkBtn = spkBtn;
            activeSpkOrigText = spkBtn.innerText;
            setSpeakerStateUI(spkBtn, 'playing');
        }
    }, true);
})();
    
