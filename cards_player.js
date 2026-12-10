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
        cohesive: 'कोहीसिव', thermometer: 'थर्मोमीटर', chronic: 'क्रॉनिक'
    };

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function safeParseJSON(raw) {
        const txt = String(raw || '').split('```json').join('').split('```').join('').trim();
        try { return JSON.parse(txt); } catch (e) {
            const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
            if (a !== -1 && b !== -1) return JSON.parse(txt.slice(a, b + 1));
            throw e;
        }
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
            '<div id="smartFlashcardBox" onclick="flipSmartCard()" style="min-height:245px; background:linear-gradient(135deg,#1e1b4b,#0f172a); border:2px solid #4f46e5; border-radius:16px; padding:22px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; cursor:pointer; transition:0.25s; box-shadow:0 8px 25px rgba(0,0,0,0.35);">' +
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
    async function enrichSingleCard(cardObj) {
        if (!cardObj || !cardObj.front || cardObj._enriched || cardObj._fetching) return;
        cardObj._fetching = true;
        const isRootItem = cardObj.level === 'Root Word';
        const prompt = isRootItem
            ? ('For the English Root/Prefix/Suffix "' + cardObj.front + '" (meaning: ' + (cardObj.hindi || '') + '), return ONLY valid JSON: ' +
               '{"hindi_pron":"दोनों रूपों का सही देवनागरी उच्चारण जैसे एकर / एसर","hindi":"' + (cardObj.hindi || 'सटीक हिंदी अर्थ') + '","roots":"' + cardObj.front + ' — ' + (cardObj.hindi || '') + '",' +
               '"synonym":{"word":"1 main example word using this root","pron":"उस शब्द का देवनागरी उच्चारण","hindi":"उस शब्द का हिंदी अर्थ"},' +
               '"antonym":{"word":"2nd example word using this root","pron":"उस शब्द का देवनागरी उच्चारण","hindi":"उस शब्द का हिंदी अर्थ"},' +
               '"example_en":"1 clear English sentence using the first example word","example_hi":"उस वाक्य का सरल हिंदी अनुवाद"}')
            : ('For the English word "' + cardObj.front + '", return ONLY valid JSON with strictly separated synonym and antonym objects: ' +
               '{"hindi_pron":"सही देवनागरी उच्चारण","hindi":"सटीक हिंदी अर्थ","roots":"सरल Hinglish में Root सूत्र",' +
               '"synonym":{"word":"1 exact Synonym of ' + cardObj.front + '","pron":"उसी Synonym का देवनागरी उच्चारण","hindi":"उसी Synonym का हिंदी अर्थ"},' +
               '"antonym":{"word":"1 exact Antonym of ' + cardObj.front + '","pron":"उसी Antonym का देवनागरी उच्चारण","hindi":"उसी Antonym का हिंदी अर्थ"},' +
               '"example_en":"1 clear English sentence using ' + cardObj.front + '","example_hi":"उस पूरे वाक्य का सरल हिंदी अनुवाद"}');
        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: cardObj.front, prompt: prompt })
            });
            const resData = await res.json();
            const txt = resData && resData.candidates && resData.candidates[0] && resData.candidates[0].content && resData.candidates[0].content.parts[0].text;
            if (txt) {
                const parsed = safeParseJSON(txt);
                if (parsed) {
                    cardObj.pron = parsed.hindi_pron || cardObj.pron || '';
                    cardObj.hindi = parsed.hindi || cardObj.hindi || '';
                    cardObj.root = parsed.roots || cardObj.root || '';
                    const synObj = parsed.synonym || {};
                    const antObj = parsed.antonym || {};
                    cardObj.synWord = synObj.word || '';
                    cardObj.synDetail = synObj.word ? (synObj.word + ' (' + (synObj.pron || '') + ' — ' + (synObj.hindi || '') + ')') : '';
                    cardObj.antWord = antObj.word || '';
                    cardObj.antDetail = antObj.word ? (antObj.word + ' (' + (antObj.pron || '') + ' — ' + (antObj.hindi || '') + ')') : '';
                    cardObj.example = parsed.example_en || cardObj.example || '';
                    cardObj.exampleHi = parsed.example_hi || cardObj.exampleHi || '';
                    cardObj._enriched = true;
                }
            }
        } catch (e) {}
        finally {
            cardObj._fetching = false;
            if (deckCards[cardIdx % deckCards.length] === cardObj) renderCurrentSmartCard();
        }
    }

    function renderCurrentSmartCard() {
        const box = document.getElementById('smartFlashcardBox');
        if (!box) return;
        if (!deckCards.length) {
            box.innerHTML = '<div style="color:#94a3b8; font-size:14px;">इस Deck में अभी कोई शब्द नहीं है—ऊपर से दूसरा Deck चुनें।</div>';
            return;
        }
        const item = deckCards[cardIdx % deckCards.length];
        if (!item._enriched) enrichSingleCard(item);
        const nextItem = deckCards[(cardIdx + 1) % deckCards.length];
        if (nextItem && !nextItem._enriched) enrichSingleCard(nextItem);

        const pronText = item.pron || HINDI_PRON_MAP[(item.front || '').toLowerCase()] || '';
        const lvlBadge = '<span style="background:rgba(245,158,11,0.18); color:#fbbf24; border:1px solid rgba(245,158,11,0.4); padding:2px 10px; border-radius:12px; font-size:11px; font-weight:bold;">' + esc(item.level || 'Word') + '</span>';

        if (!isFlipped) {
            box.style.background = 'linear-gradient(135deg,#1e1b4b,#0f172a)';
            box.style.borderColor = '#4f46e5';
            box.innerHTML =
                '<div style="display:flex; gap:8px; align-items:center; margin-bottom:12px;">' + lvlBadge +
                    '<span style="color:#94a3b8; font-size:11.5px;">Meaning, Synonym-Antonym व Example देखने के लिए कार्ड पर क्लिक करें</span>' +
                '</div>' +
                '<div style="font-size:32px; font-weight:800; color:#ffffff; letter-spacing:0.5px;">' + esc(item.front) + '</div>' +
                '<div style="color:#38bdf8; font-size:16px; margin-top:8px;">🗣️ उच्चारण: <strong>' + (pronText ? '(' + esc(pronText) + ')' : 'लोड हो रहा है...') + '</strong></div>';
        } else {
            box.style.background = 'linear-gradient(135deg,#064e3b,#0f172a)';
            box.style.borderColor = '#10b981';
            const synText = item.synDetail || 'लोड हो रहा है...';
            const antText = item.antDetail || 'लोड हो रहा है...';
            const synSpeak = esc(item.synWord || '');
            const antSpeak = esc(item.antWord || '');
            const exSpeak = esc(item.example || '');

            box.innerHTML =
                '<div style="width:100%; max-width:680px; text-align:left; display:flex; flex-direction:column; gap:8px;">' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.14); padding-bottom:6px; flex-wrap:wrap; gap:6px;">' +
                        '<div><strong style="color:#fde047; font-size:21px;">' + esc(item.front) + '</strong>' +
                        (pronText ? ' <span style="color:#7dd3fc; font-size:14px;">(' + esc(pronText) + ')</span>' : '') + '</div>' +
                        lvlBadge +
                    '</div>' +
                    '<div style="color:#ffffff; font-size:15.5px; font-weight:600;">📘 Meaning: <span style="color:#6ee7b7;">' + esc(item.hindi || item.meaning || 'लोड हो रहा है...') + '</span></div>' +
                    '<div style="color:#38bdf8; font-size:13.5px;">🌱 Root Word: <strong>' + esc(item.root || 'लोड हो रहा है...') + '</strong></div>' +
                    '<div style="display:flex; flex-direction:column; gap:5px; background:rgba(15,23,42,0.55); padding:8px 10px; border-radius:8px; font-size:13px;">' +
                        '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">' +
                            '<span style="color:#34d399;">🟢 Synonym: <strong>' + esc(synText) + '</strong></span>' +
                            (synSpeak ? '<button class="mini-spk" data-w="' + synSpeak + '" onclick="event.stopPropagation(); speakPlainText(this.getAttribute(\'data-w\'))">🔊</button>' : '') +
                        '</div>' +
                        '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">' +
                            '<span style="color:#fb7185;">🔴 Antonym: <strong>' + esc(antText) + '</strong></span>' +
                            (antSpeak ? '<button class="mini-spk" data-w="' + antSpeak + '" onclick="event.stopPropagation(); speakPlainText(this.getAttribute(\'data-w\'))">🔊</button>' : '') +
                        '</div>' +
                    '</div>' +
                    '<div style="background:rgba(15,23,42,0.75); border-left:3px solid #34d399; padding:8px 11px; border-radius:6px; font-size:13px; color:#e2e8f0; display:flex; justify-content:space-between; align-items:center; gap:8px;">' +
                        '<div>' +
                            '<div>💬 <strong>Example:</strong> ' + esc(item.example || 'लोड हो रहा है...') + '</div>' +
                            (item.exampleHi ? '<div style="color:#a7f3d0; font-size:12.5px; margin-top:2px;">📝 हिन्दी: ' + esc(item.exampleHi) + '</div>' : '') +
                        '</div>' +
                        (exSpeak ? '<button class="mini-spk" data-w="' + exSpeak + '" onclick="event.stopPropagation(); speakPlainText(this.getAttribute(\'data-w\'))">🔊</button>' : '') +
                    '</div>' +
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
        const cleanTxt = function(s) {
            return String(s || '')
                .replace(/\([^)]*\)/g, '')
                .replace(/\[[^\]]*\]/g, '')
                .replace(/[\/|=—–\-:•]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        };
        const frontClean = cleanTxt(item.front);
        if (!isFlipped) {
            playTeacherClips([{ text: frontClean, pause: 0 }]);
            return;
        }
        const meanClean = cleanTxt(item.hindi || item.meaning);
        const rootClean = cleanTxt(item.root);
        const synClean = cleanTxt(item.synWord || item.syn);
        const antClean = cleanTxt(item.antWord || item.ant);

        let clips = [
            { text: "शब्द है, " + frontClean, pause: 500 }
        ];
        if (meanClean) clips.push({ text: "जिसका अर्थ है, " + meanClean, pause: 550 });
        if (rootClean) clips.push({ text: "इसका मूल रूट है, " + rootClean, pause: 550 });
        if (synClean) clips.push({ text: "इसका समानार्थी शब्द है, " + synClean, pause: 500 });
        if (antClean) clips.push({ text: "और विलोम शब्द है, " + antClean, pause: 500 });
        if (item.example) clips.push({ text: "उदाहरण वाक्य है, " + item.example, pause: 550 });
        if (item.exampleHi) clips.push({ text: "जिसका हिंदी अर्थ है, " + item.exampleHi, pause: 0 });

        playTeacherClips(clips);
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
        if (!append && box) box.innerHTML = '<span style="color:#38bdf8;">⏳ Main Dictionary से कार्ड तैयार हो रहे हैं...</span>';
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
                const rawW = (wObj.word || '').trim();
                const capW = rawW ? (rawW.charAt(0).toUpperCase() + rawW.slice(1)) : '';
                return {
                    front: capW,
                    level: wObj.level || 'Dictionary',
                    pron: HINDI_PRON_MAP[rawW.toLowerCase()] || '',
                    hindi: wObj.hindi || wObj.definition || '',
                    root: wObj.roots || rootSeed
                };
            });
            if (mapped.length) {
                if (append) { deckCards = deckCards.concat(mapped); }
                else {
                    await enrichSingleCard(mapped[0]);
                    deckCards = mapped;
                    cardIdx = 0;
                    isFlipped = false;
                    renderCurrentSmartCard();
                }
            }
        } catch (e) {
            if (!append && box) box.innerHTML = '<span style="color:#fb7185;">Main Dictionary लोड नहीं हो सकी—कृपया पुनः क्लिक करें।</span>';
        }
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
            fetch('roots_data.js').then(function(r) { return r.text(); }).then(function(codeTxt) {
                const s = codeTxt.indexOf('[');
                const e = codeTxt.lastIndexOf(']');
                const arr = (s !== -1 && e !== -1) ? (new Function('return ' + codeTxt.slice(s, e + 1)))() : [];
                deckCards = arr.map(function(r) {
                    const exList = r.examples || r.words || [];
                    return {
                        front: r.root,
                        level: 'Root Word',
                        pron: HINDI_PRON_MAP[(r.root || '').toLowerCase()] || '',
                        hindi: r.meaning,
                        root: r.root + ' (' + r.meaning + ')',
                        example: exList.length ? ('Words: ' + exList.join(', ')) : ''
                    };
                });
                renderCurrentSmartCard();
            }).catch(function() { renderCurrentSmartCard(); });
            return;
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
                        root: w.root
                    });
                });
            });
            deckCards = allW;
        } else if (mode === 'saved') {
            const sw = (typeof savedWords !== 'undefined') ? savedWords : [];
            deckCards = sw.map(function(s) {
                const fd = s.fullData || {};
                return {
                    front: s.word,
                    level: 'Saved',
                    pron: fd.hindi_pron || HINDI_PRON_MAP[(s.word || '').toLowerCase()] || '',
                    hindi: s.hindi || fd.hindi || '',
                    root: fd.roots || ''
                };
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
