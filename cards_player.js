(function initSmartCardsPro() {
    let deckCards = [];
    let cardIdx = 0;
    let isFlipped = false;
    let currentDeckMode = 'dictionary';
    let dictRootCursor = 0;

    const DICT_SEED_ROOTS = [
        'BENE', 'CHRON', 'THERM', 'SPECT', 'PORT', 'VOC', 'GRAPH', 'LOG', 'CRED', 'DICT',
        'SCRIB', 'VID', 'AUD', 'BIO', 'GEO', 'HYDRO', 'PHON', 'TELE', 'AUTO', 'PATH'
    ];

    const HINDI_PRON_MAP = {
        intricate: 'इंट्रिकेट', persevere: 'पर्सिवियर', fragile: 'फ्रैजाइल', hasty: 'हेस्टी',
        meticulous: 'मेटिकुलस', harmony: 'हार्मनी', exemplary: 'एग्ज़ेम्पलरी', benevolent: 'बेनेवोलेंट',
        integrity: 'इंटेग्रिटी', deceit: 'डिसीट', candor: 'कैंडर', grateful: 'ग्रेटफुल',
        credible: 'क्रेडिबल', diligent: 'डिलिजेंट', dormant: 'डॉर्मंट', skeptical: 'स्केप्टिकल',
        resilient: 'रेज़िलिएंट', persistent: 'पर्सिस्टेंट', vigorous: 'विगरस', inquisitive: 'इनक्विज़िटिव',
        observe: 'ऑब्ज़र्व', vague: 'वेग', lucid: 'लूसिड', dispel: 'डिस्पेल',
        astute: 'अस्ट्यूट', verify: 'वेरिफाई', discord: 'डिस्कॉर्ड', mediate: 'मीडिएट',
        hostile: 'हॉस्टाइल', eloquent: 'एलोकेंट', amicable: 'एमिकेबल', collaborate: 'कोलैबोरेट',
        cohesive: 'कोहीसिव', thermometer: 'थर्मोमीटर'
    };

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function getCleanHindiPron(word, explicitPron) {
        if (explicitPron && explicitPron.indexOf('-') === -1) return explicitPron;
        const low = (word || '').trim().toLowerCase();
        return HINDI_PRON_MAP[low] || '';
    }

    function mountSmartCardsUI() {
        const sec = document.getElementById('view-cards');
        if (!sec) return;
        const card = sec.querySelector('.card');
        if (!card) return;

        card.innerHTML =
            '<div class="word-top" style="gap:10px;">' +
                '<div>' +
                    '<h3 style="color:#34d399;">3. 🃏 Smart Flashcards</h3>' +
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">सही उच्चारण, Root Word, Synonym-Antonym और Example के साथ अभ्यास करें।</p>' +
                '</div>' +
                '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
                    '<button id="deckBtn-dictionary" onclick="loadSmartDeck(\'dictionary\')" class="step-tab active">📚 Main Dictionary</button>' +
                    '<button id="deckBtn-roots" onclick="loadSmartDeck(\'roots\')" class="step-tab">🌱 400+ Roots</button>' +
                    '<button id="deckBtn-story" onclick="loadSmartDeck(\'story\')" class="step-tab">📖 Story Words</button>' +
                    '<button id="deckBtn-saved" onclick="loadSmartDeck(\'saved\')" class="step-tab">★ Saved</button>' +
                '</div>' +
            '</div>' +
            '<div id="smartFlashcardBox" onclick="flipSmartCard()" style="min-height:240px; background:linear-gradient(135deg,#1e1b4b,#0f172a); border:2px solid #4f46e5; border-radius:16px; padding:22px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; cursor:pointer; transition:0.25s; box-shadow:0 8px 25px rgba(0,0,0,0.35);">' +
                '<span style="color:#94a3b8;">Loading cards...</span>' +
            '</div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px;">' +
                '<button onclick="prevSmartCard()" class="step-tab" style="padding:10px 14px;">⬅️ पिछला</button>' +
                '<button onclick="speakCurrentSmartCard()" class="btn-search" style="background:#0284c7; flex:1;">🔊 सुनें (Listen)</button>' +
                '<button onclick="flipSmartCard()" class="btn-search" style="background:#4f46e5; flex:1;">🔄 Flip Card</button>' +
                '<button onclick="saveCurrentSmartCard(this)" class="step-tab saved-badge" style="padding:10px 14px;">★ Save</button>' +
                '<button onclick="nextSmartCard()" class="btn-search" style="background:#059669; flex:1.2;">अगला कार्ड ➡️</button>' +
            '</div>';
    }
    function renderCurrentSmartCard() {
        const box = document.getElementById('smartFlashcardBox');
        if (!box) return;
        if (!deckCards.length) {
            box.innerHTML = '<div style="color:#94a3b8; font-size:14px;">इस Deck में अभी कोई शब्द नहीं है—ऊपर से दूसरा Deck चुनें।</div>';
            return;
        }
        const item = deckCards[cardIdx % deckCards.length];
        const pronText = getCleanHindiPron(item.front, item.pron);
        const lvlBadge = item.level ? '<span style="background:rgba(245,158,11,0.18); color:#fbbf24; border:1px solid rgba(245,158,11,0.4); padding:2px 9px; border-radius:12px; font-size:11px; font-weight:bold;">' + esc(item.level) + '</span>' : '';

        if (!isFlipped) {
            box.style.background = 'linear-gradient(135deg,#1e1b4b,#0f172a)';
            box.style.borderColor = '#4f46e5';
            box.innerHTML =
                '<div style="display:flex; gap:8px; align-items:center; margin-bottom:12px;">' + lvlBadge +
                    '<span style="color:#94a3b8; font-size:11.5px;">Meaning देखने के लिए कार्ड पर क्लिक करें</span>' +
                '</div>' +
                '<div style="font-size:32px; font-weight:800; color:#ffffff; letter-spacing:0.5px;">' + esc(item.front) + '</div>' +
                (pronText ? '<div style="color:#38bdf8; font-size:16px; margin-top:8px;">🗣️ उच्चारण: <strong>(' + esc(pronText) + ')</strong></div>' : '') +
                (item.hint ? '<div style="color:#a5b4fc; font-size:12.5px; margin-top:6px;">🌱 Root Hint: ' + esc(item.hint) + '</div>' : '');
        } else {
            box.style.background = 'linear-gradient(135deg,#064e3b,#0f172a)';
            box.style.borderColor = '#10b981';
            box.innerHTML =
                '<div style="width:100%; max-width:640px; text-align:left; display:flex; flex-direction:column; gap:8px;">' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.12); padding-bottom:6px; flex-wrap:wrap; gap:6px;">' +
                        '<div><strong style="color:#fde047; font-size:20px;">' + esc(item.front) + '</strong>' +
                        (pronText ? ' <span style="color:#7dd3fc; font-size:14px;">(' + esc(pronText) + ')</span>' : '') + '</div>' +
                        lvlBadge +
                    '</div>' +
                    '<div style="color:#ffffff; font-size:15.5px; font-weight:600;">🇮🇳 Meaning: <span style="color:#6ee7b7;">' + esc(item.hindi || item.meaning) + '</span></div>' +
                    (item.englishDef ? '<div style="color:#cbd5e1; font-size:13px;">📘 English: ' + esc(item.englishDef) + '</div>' : '') +
                    (item.root ? '<div style="color:#38bdf8; font-size:13px;">🌱 Root Word: <strong>' + esc(item.root) + '</strong></div>' : '') +
                    ((item.syn || item.ant) ? '<div style="display:flex; gap:12px; flex-wrap:wrap; font-size:12.5px;">' +
                        (item.syn ? '<span style="color:#34d399;">🟢 Synonym: <strong>' + esc(item.syn) + '</strong></span>' : '') +
                        (item.ant ? '<span style="color:#fb7185;">🔴 Antonym: <strong>' + esc(item.ant) + '</strong></span>' : '') +
                    '</div>' : '') +
                    (item.example ? '<div style="background:rgba(15,23,42,0.7); border-left:3px solid #34d399; padding:8px 10px; border-radius:6px; font-size:13px; color:#e2e8f0; margin-top:2px;">💬 Example: ' + esc(item.example) + '</div>' : '') +
                '</div>';
        }
    }

    window.flipSmartCard = function() {
        if (!deckCards.length) return;
        isFlipped = !isFlipped;
        renderCurrentSmartCard();
    };

    window.nextSmartCard = function() {
        if (!deckCards.length) return;
        isFlipped = false;
        cardIdx = (cardIdx + 1) % deckCards.length;
        renderCurrentSmartCard();
        if (typeof dailyGoals !== 'undefined' && typeof saveGoals === 'function') { dailyGoals.cards++; saveGoals(); }
        if (currentDeckMode === 'dictionary' && cardIdx === deckCards.length - 2) {
            fetchDictionaryBatchForCards(true);
        }
    };

    window.prevSmartCard = function() {
        if (!deckCards.length) return;
        isFlipped = false;
        cardIdx = (cardIdx - 1 + deckCards.length) % deckCards.length;
        renderCurrentSmartCard();
    };

    window.speakCurrentSmartCard = function() {
        if (!deckCards.length) return;
        const item = deckCards[cardIdx % deckCards.length];
        if (!isFlipped) {
            if (typeof speakPlainText === 'function') speakPlainText(item.front);
        } else {
            const fullSpeech = item.front + '. ' + (item.hindi || item.meaning || '') + '. ' + (item.example || '');
            if (typeof playTeacherClips === 'function') {
                playTeacherClips([{ text: fullSpeech, pause: 400 }]);
            } else if (typeof speakPlainText === 'function') {
                speakPlainText(fullSpeech);
            }
        }
    };

    window.saveCurrentSmartCard = function(btn) {
        if (!deckCards.length || typeof savedWords === 'undefined') return;
        const item = deckCards[cardIdx % deckCards.length];
        if (!savedWords.some(function(s) { return s.word.toLowerCase() === item.front.toLowerCase(); })) {
            savedWords.push({ word: item.front, hindi: item.hindi || item.meaning || '', personalSentence: item.example || '', fullData: null });
            localStorage.setItem('wordroot_saved', JSON.stringify(savedWords));
            if (typeof updateSavedUI === 'function') updateSavedUI();
        }
        if (btn) {
            btn.innerText = '✅ Saved';
            setTimeout(function() { btn.innerText = '★ Save'; }, 1400);
        }
    };

    async function fetchDictionaryBatchForCards(append) {
        const box = document.getElementById('smartFlashcardBox');
        if (!append && box) box.innerHTML = '<span style="color:#38bdf8;">⏳ Main Dictionary से words लोड हो रहे हैं...</span>';
        const rootSeed = DICT_SEED_ROOTS[dictRootCursor % DICT_SEED_ROOTS.length];
        dictRootCursor++;
        try {
            const res = await fetch('/api/root_words', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ root: rootSeed, meaning: '' })
            });
            const data = await res.json();
            const list = data.words || [];
            const mapped = list.map(function(wObj) {
                return {
                    front: wObj.word,
                    level: wObj.level || 'Dictionary',
                    pron: wObj.hindi_pron || '',
                    hindi: wObj.hindi || wObj.definition || '',
                    englishDef: wObj.definition || '',
                    root: wObj.roots || rootSeed,
                    syn: wObj.synonym || '',
                    ant: wObj.antonym || '',
                    example: wObj.example || ''
                };
            });
            if (mapped.length) {
                if (append) { deckCards = deckCards.concat(mapped); }
                else { deckCards = mapped; cardIdx = 0; isFlipped = false; renderCurrentSmartCard(); }
            }
        } catch (e) {
            if (!append && box) box.innerHTML = '<span style="color:#fb7185;">Main Dictionary लोड नहीं हो सकी—कृपया पुनः क्लिक करें।</span>';
        }
    }

    function detectRootsArray() {
        if (typeof ROOTS_DATA !== 'undefined' && Array.isArray(ROOTS_DATA)) return ROOTS_DATA;
        if (typeof ROOTS_LIBRARY !== 'undefined' && Array.isArray(ROOTS_LIBRARY)) return ROOTS_LIBRARY;
        if (typeof ALL_ROOTS !== 'undefined' && Array.isArray(ALL_ROOTS)) return ALL_ROOTS;
        const keys = Object.keys(window);
        for (let i = 0; i < keys.length; i++) {
            const val = window[keys[i]];
            if (Array.isArray(val) && val.length > 100 && val[0] && val[0].root && val[0].meaning) return val;
        }
        return [];
    }

    window.loadSmartDeck = function(mode) {
        currentDeckMode = mode;
        isFlipped = false;
        cardIdx = 0;
        ['dictionary', 'roots', 'story', 'saved'].forEach(function(m) {
            const b = document.getElementById('deckBtn-' + m);
            if (b) {
                if (m === mode) b.classList.add('active');
                else b.classList.remove('active');
            }
        });

        if (mode === 'dictionary') {
            fetchDictionaryBatchForCards(false);
            return;
        }
        if (mode === 'roots') {
            const list = detectRootsArray();
            deckCards = list.map(function(r) {
                const exList = r.examples || r.words || [];
                const exWord = exList[0] || '';
                return {
                    front: r.root,
                    level: 'Root Word',
                    pron: '',
                    hindi: r.meaning,
                    root: r.root + ' (' + r.meaning + ')',
                    example: exList.length ? ('Words: ' + exList.join(', ')) : '',
                    hint: exWord ? ('Example: ' + exWord) : ''
                };
            });
        } else if (mode === 'story') {
            const stories = window.CURATED_MORAL_STORIES || [];
            const allW = [];
            stories.forEach(function(st) {
                (st.extracted || []).forEach(function(w) {
                    allW.push({
                        front: w.word,
                        level: w.level || 'Story',
                        pron: HINDI_PRON_MAP[(w.word || '').toLowerCase()] || '',
                        hindi: w.hindi,
                        root: w.root,
                        syn: w.role === 'Synonym' ? 'Synonym' : '',
                        ant: w.role === 'Antonym' ? 'Antonym' : '',
                        example: 'Story: ' + st.title_hi + ' (' + st.title_en + ')'
                    });
                });
            });
            deckCards = allW;
        } else if (mode === 'saved') {
            const sw = (typeof savedWords !== 'undefined') ? savedWords : [];
            deckCards = sw.map(function(s) {
                const fd = s.fullData || {};
                const pronVal = fd.hindi_pron || HINDI_PRON_MAP[(s.word || '').toLowerCase()] || '';
                const cardObj = {
                    front: s.word,
                    level: 'Saved',
                    pron: pronVal,
                    hindi: s.hindi || fd.hindi || '',
                    englishDef: fd.definition || '',
                    root: fd.roots || '',
                    syn: Array.isArray(fd.synonyms) ? (fd.synonyms[0] || '') : (fd.synonyms || ''),
                    ant: Array.isArray(fd.antonyms) ? (fd.antonyms[0] || '') : (fd.antonyms || ''),
                    example: s.personalSentence || (Array.isArray(fd.examples) ? (fd.examples[0] || '') : '')
                };
                if (!pronVal && s.word) {
                    fetch('/api/search', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ word: s.word })
                    }).then(function(r) { return r.json(); }).then(function(resData) {
                        const txt = resData && resData.candidates && resData.candidates[0] && resData.candidates[0].content && resData.candidates[0].content.parts[0].text;
                        if (!txt) return;
                        const parsed = JSON.parse(txt.replace(/```json/gi, '').replace(/```/g, '').trim());
                        if (parsed && parsed.hindi_pron) {
                            cardObj.pron = parsed.hindi_pron;
                            cardObj.hindi = cardObj.hindi || parsed.hindi || '';
                            cardObj.root = cardObj.root || parsed.roots || '';
                            s.fullData = parsed;
                            localStorage.setItem('wordroot_saved', JSON.stringify(savedWords));
                            if (currentDeckMode === 'saved') renderCurrentSmartCard();
                        }
                    }).catch(function() {});
                }
                return cardObj;
            });
        }

        renderCurrentSmartCard();
    };

    document.addEventListener('keydown', function(e) {
        const cardsView = document.getElementById('view-cards');
        if (!cardsView || !cardsView.classList.contains('active')) return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.code === 'Space') { e.preventDefault(); flipSmartCard(); }
        else if (e.code === 'ArrowRight') { nextSmartCard(); }
        else if (e.code === 'ArrowLeft') { prevSmartCard(); }
    });

    mountSmartCardsUI();
    loadSmartDeck('dictionary');
})();
