(function initSmartCardsPro() {
    let deckCards = [];
    let cardIdx = 0;
    let isFlipped = false;
    let currentDeckMode = 'dictionary';

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function getSyllablePron(word) {
        const w = (word || '').trim();
        if (!w || w.indexOf('/') !== -1 || w.indexOf(' ') !== -1) return '';
        return w.toLowerCase()
            .replace(/([^aeiouy]{1,2})([aeiouy]+[^aeiouy]{1,2})(?=[aeiouy])/g, '$1$2-')
            .replace(/([aeiouy])([^aeiouy][aeiouy])/g, '$1-$2')
            .replace(/--+/g, '-');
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
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">Pronunciation, Root Word, Synonym-Antonym और आसान Example के साथ अभ्यास करें।</p>' +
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
        const pronText = item.pron || getSyllablePron(item.front);
        const lvlBadge = item.level ? '<span style="background:rgba(245,158,11,0.18); color:#fbbf24; border:1px solid rgba(245,158,11,0.4); padding:2px 9px; border-radius:12px; font-size:11px; font-weight:bold;">' + esc(item.level) + '</span>' : '';

        if (!isFlipped) {
            box.style.background = 'linear-gradient(135deg,#1e1b4b,#0f172a)';
            box.style.borderColor = '#4f46e5';
            box.innerHTML =
                '<div style="display:flex; gap:8px; align-items:center; margin-bottom:12px;">' + lvlBadge +
                    '<span style="color:#94a3b8; font-size:11.5px;">Meaning देखने के लिए कार्ड पर क्लिक करें</span>' +
                '</div>' +
                '<div style="font-size:32px; font-weight:800; color:#ffffff; letter-spacing:0.5px;">' + esc(item.front) + '</div>' +
                (pronText ? '<div style="color:#38bdf8; font-size:14px; margin-top:8px;">🗣️ Pronunciation: <strong>' + esc(pronText) + '</strong></div>' : '') +
                (item.hint ? '<div style="color:#a5b4fc; font-size:12.5px; margin-top:6px;">🌱 Root Hint: ' + esc(item.hint) + '</div>' : '');
        } else {
            box.style.background = 'linear-gradient(135deg,#064e3b,#0f172a)';
            box.style.borderColor = '#10b981';
            box.innerHTML =
                '<div style="width:100%; max-width:640px; text-align:left; display:flex; flex-direction:column; gap:8px;">' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.12); padding-bottom:6px; flex-wrap:wrap; gap:6px;">' +
                        '<div><strong style="color:#fde047; font-size:20px;">' + esc(item.front) + '</strong>' +
                        (pronText ? ' <span style="color:#7dd3fc; font-size:13px;">(' + esc(pronText) + ')</span>' : '') + '</div>' +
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
        if (!append && box) box.innerHTML = '<span style="color:#38bdf8;">⏳ Main Dictionary से नए words लोड हो रहे हैं...</span>';
        try {
            const res = await fetch('/api/level_tracks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            });
            const raw = await res.json();
            const src = raw.tracks ? raw.tracks : raw;
            const merged = [];
            ['easy', 'medium', 'advanced'].forEach(function(lvlKey) {
                const label = lvlKey === 'easy' ? 'Easy' : lvlKey === 'medium' ? 'Medium' : 'Advanced';
                (src[lvlKey] || []).forEach(function(wObj) {
                    merged.push({
                        front: wObj.word,
                        level: label,
                        pron: getSyllablePron(wObj.word),
                        hindi: wObj.meaning || wObj.definition || '',
                        englishDef: wObj.definition || '',
                        root: wObj.roots || '',
                        syn: wObj.synonym || '',
                        ant: wObj.antonym || '',
                        example: wObj.example || ''
                    });
                });
            });
            if (merged.length) {
                if (append) { deckCards = deckCards.concat(merged); }
                else { deckCards = merged; cardIdx = 0; isFlipped = false; renderCurrentSmartCard(); }
            } else if (!append && box) {
                box.innerHTML = '<span style="color:#fb7185;">Main Dictionary से अभी डेटा नहीं मिला—कृपया पुनः क्लिक करें।</span>';
            }
        } catch (e) {
            if (!append && box) box.innerHTML = '<span style="color:#fb7185;">नेटवर्क त्रुटि—कृपया पुनः प्रयास करें।</span>';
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
            const list = (typeof ROOTS_DATA !== 'undefined') ? ROOTS_DATA : ((typeof ROOTS_LIBRARY !== 'undefined') ? ROOTS_LIBRARY : []);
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
                        pron: getSyllablePron(w.word),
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
                return {
                    front: s.word,
                    level: 'Saved',
                    pron: getSyllablePron(s.word),
                    hindi: s.hindi,
                    example: s.personalSentence || ''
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
