(function initSmartMasteryQuiz() {
    let quizSource = 'roots';
    let currentQ = null;
    let answered = false;
    let qCursor = 0;

    const QUIZ_BANK = [
        {
            source: 'roots', mode: 'Root Meaning', promptLabel: '🌱 ROOT — सही अर्थ चुनें:',
            question: 'MIT / MISS', pron: 'मिट / मिस',
            options: ['भेजना (To send)', 'बराबर या समान (Equal)', 'फेंकना (To throw)', 'जीवन या जीव (Life)'],
            answer: 'भेजना (To send)',
            detail: {
                title: 'MIT (मिट) / MISS (मिस) = भेजना (To send)',
                word1: 'Transmit (ट्रांसमिट) — आगे भेजना / प्रसारित करना [Trans (पार) + Mit (भेजना)]',
                word2: 'Mission (मिशन) — भेजा गया विशेष कार्य [Miss (भेजना) + Ion (प्रक्रिया)]',
                exEn: 'Radio towers transmit signals across long distances.',
                exHi: 'रेडियो टावर लंबी दूरी तक संकेत भेजते हैं।'
            }
        },
        {
            source: 'roots', mode: 'Root Application', promptLabel: '🧩 ROOT APPLICATION — सही शब्द चुनें:',
            question: 'जिस कार्य के लिए किसी व्यक्ति को विशेष रूप से भेजा जाए (MISS = भेजना):',
            pron: 'मिशन',
            options: ['Mission', 'Omission', 'Dismissal', 'Submission'],
            answer: 'Mission',
            detail: {
                title: 'MIT (मिट) / MISS (मिस) = भेजना (To send)',
                word1: 'Mission (मिशन) — विशेष उद्देश्य से भेजा गया कार्य [Miss + Ion]',
                word2: 'Dismiss (डिसमिस) — विदा करना / पद से भेज देना [Dis (दूर) + Miss (भेजना)]',
                exEn: 'The rescue team completed its mission safely.',
                exHi: 'बचाव दल ने अपना मिशन सुरक्षित रूप से पूरा किया।'
            }
        },
        {
            source: 'roots', mode: 'Root Meaning', promptLabel: '🌱 ROOT — सही अर्थ चुनें:',
            question: 'ACR / ACER', pron: 'एकर / एसर',
            options: ['तीखा या कड़वा (Sharp / Bitter)', 'मीठा या मधुर (Sweet)', 'ठंडा या शीतल (Cold)', 'तेज़ गति (Swift)'],
            answer: 'तीखा या कड़वा (Sharp / Bitter)',
            detail: {
                title: 'ACR (एकर) / ACER (एसर) = तीखा या कड़वा (Sharp / Bitter)',
                word1: 'Acrid (एक्रिड) — तीखा और जलन पैदा करने वाला [Acr + Id]',
                word2: 'Exacerbate (एग्ज़ैसर्बेट) — स्थिति को और कड़वा या बदतर बनाना [Ex + Acerb + Ate]',
                exEn: 'Acrid smoke from the fire made everyone cough.',
                exHi: 'आग के तीखे धुएं से सभी को खांसी आने लगी।'
            }
        },
        {
            source: 'dictionary', mode: 'Meaning Match', promptLabel: '📘 WORD MEANING — सटीक हिंदी अर्थ चुनें:',
            question: 'Benevolent', pron: 'बेनेवोलेंट',
            options: ['दयालु और परोपकारी', 'कठोर और क्रूर', 'अत्यंत जल्दबाज़', 'अस्पष्ट और धुंधला'],
            answer: 'दयालु और परोपकारी',
            detail: {
                title: 'Benevolent (बेनेवोलेंट) = दयालु / परोपकारी',
                word1: 'Root: Bene (अच्छा) + Vol (इच्छा) — दूसरों का भला चाहने वाला',
                word2: 'Synonym: Compassionate (कम्पैशनेट — दयालु) | Antonym: Malevolent (मैलेवोलेंट — द्वेषपूर्ण)',
                exEn: 'The benevolent donor funded the village library.',
                exHi: 'दयालु दानदाता ने गाँव के पुस्तकालय के लिए धन दिया।'
            }
        },
        {
            source: 'dictionary', mode: 'Context Fill-in-the-Blank', promptLabel: '✍️ CONTEXT — वाक्य में सही शब्द भरें:',
            question: 'Her ______ explanation made the complex science topic easy to understand.',
            pron: 'लूसिड',
            options: ['Lucid', 'Vague', 'Hostile', 'Fragile'],
            answer: 'Lucid',
            detail: {
                title: 'Lucid (लूसिड) = अत्यंत स्पष्ट और समझने योग्य',
                word1: 'Root: Luc (प्रकाश / चमक) — जो प्रकाश की तरह साफ़ दिखे',
                word2: 'Synonym: Clear (क्लियर — स्पष्ट) | Antonym: Vague (वेग — अस्पष्ट)',
                exEn: 'Her lucid explanation cleared every student’s doubt.',
                exHi: 'उनकी स्पष्ट व्याख्या ने हर छात्र का संदेह दूर कर दिया।'
            }
        },
        {
            source: 'dictionary', mode: 'Antonym Match', promptLabel: '🔴 ANTONYM — सही विलोम शब्द चुनें:',
            question: 'Chronic (क्रॉनिक — दीर्घकालिक / पुराना) का सही Antonym क्या है?',
            pron: 'एक्यूट',
            options: ['Acute', 'Persistent', 'Durable', 'Constant'],
            answer: 'Acute',
            detail: {
                title: 'Chronic (क्रॉनिक) ↔ Acute (एक्यूट)',
                word1: 'Chronic (क्रॉनिक) — लंबे समय से चला आ रहा [Chron = समय]',
                word2: 'Acute (एक्यूट) — अचानक उत्पन्न और अल्पकालिक / तीव्र [Acu = तेज़/नुकीला]',
                exEn: 'Unlike chronic fatigue, acute pain starts suddenly.',
                exHi: 'पुरानी थकान के विपरीत, तीव्र दर्द अचानक शुरू होता है।'
            }
        }
    ];
    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function shuffleArr(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
        }
        return copy;
    }

    function buildStoryQuestions() {
        const stories = window.CURATED_MORAL_STORIES || [];
        const allWords = [];
        stories.forEach(function(st) {
            (st.extracted || []).forEach(function(w) { allWords.push(w); });
        });
        if (allWords.length < 4) return [];
        return allWords.map(function(w, idx) {
            const distractors = shuffleArr(allWords.filter(function(_, i) { return i !== idx; })).slice(0, 3).map(function(d) { return d.hindi; });
            return {
                source: 'story', mode: 'Story Vocabulary', promptLabel: '📖 STORY WORD — सटीक अर्थ चुनें:',
                question: w.word, pron: '',
                options: shuffleArr([w.hindi].concat(distractors)),
                answer: w.hindi,
                detail: {
                    title: w.word + ' = ' + w.hindi,
                    word1: 'Root: ' + (w.root || 'Story Context Word'),
                    word2: 'Level: ' + (w.level || 'Medium') + ' | Role: ' + (w.role || 'Core'),
                    exEn: 'Practiced in Moral Story vocabulary.',
                    exHi: 'नैतिक कहानी से लिया गया मुख्य शब्द।'
                }
            };
        });
    }

    function buildSavedQuestions() {
        const sw = (typeof savedWords !== 'undefined') ? savedWords : [];
        if (sw.length < 4) return [];
        return sw.map(function(s, idx) {
            const ans = s.hindi || 'Saved Word';
            const distractors = shuffleArr(sw.filter(function(_, i) { return i !== idx; })).slice(0, 3).map(function(d) { return d.hindi || d.word; });
            return {
                source: 'saved', mode: 'Saved Word Mastery', promptLabel: '★ SAVED WORD — सही अर्थ चुनें:',
                question: s.word, pron: '',
                options: shuffleArr([ans].concat(distractors)),
                answer: ans,
                detail: {
                    title: s.word + ' = ' + ans,
                    word1: 'आपकी Saved सूची का शब्द',
                    word2: s.personalSentence ? ('Saved Note: ' + s.personalSentence) : 'नियमित दोहराव के लिए सुरक्षित शब्द',
                    exEn: s.personalSentence || ('Reviewing saved word: ' + s.word),
                    exHi: 'आपकी व्यक्तिगत शब्द सूची से।'
                }
            };
        });
    }

    function mountSmartQuizUI() {
        const sec = document.getElementById('view-quiz');
        if (!sec) return;
        const card = sec.querySelector('.card');
        if (!card) return;

        card.innerHTML =
            '<div class="word-top" style="gap:10px;">' +
                '<div>' +
                    '<h3 style="color:#fbbf24;">4. 🧠 Smart Mastery Quiz</h3>' +
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">4 तरह के प्रश्न (Meaning, Root, Context, Antonym) और हर उत्तर के बाद संपूर्ण व्याख्या।</p>' +
                '</div>' +
                '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
                    '<button id="qSrc-roots" onclick="setSmartQuizSource(\'roots\')" class="step-tab active">🌱 400+ Roots</button>' +
                    '<button id="qSrc-dictionary" onclick="setSmartQuizSource(\'dictionary\')" class="step-tab">📚 Main Dictionary</button>' +
                    '<button id="qSrc-story" onclick="setSmartQuizSource(\'story\')" class="step-tab">📖 Story Words</button>' +
                    '<button id="qSrc-saved" onclick="setSmartQuizSource(\'saved\')" class="step-tab">★ Saved</button>' +
                '</div>' +
            '</div>' +
            '<div style="background:#0f172a; border:1px solid #334155; border-radius:14px; padding:18px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">' +
                    '<span id="smartQLabel" style="color:#34d399; font-size:12px; font-weight:bold;"></span>' +
                    '<button onclick="speakSmartQuizPrompt()" class="mini-spk" style="padding:5px 12px; border-radius:20px;">🔊 सुनें</button>' +
                '</div>' +
                '<div id="smartQText" style="font-size:22px; font-weight:800; color:#ffffff; line-height:1.45;"></div>' +
                '<div id="smartQPron" style="color:#38bdf8; font-size:13.5px; margin-top:4px;"></div>' +
            '</div>' +
            '<div id="smartQOptions" style="display:flex; flex-direction:column; gap:10px; margin-top:10px;"></div>' +
            '<div id="smartQExplanation" style="display:none; background:linear-gradient(135deg,#0f172a,#1e1b4b); border:1.5px solid #6366f1; border-radius:12px; padding:14px; margin-top:10px;"></div>' +
            '<button onclick="nextSmartQuizQuestion()" class="btn-search" style="background:#4f46e5; width:100%; margin-top:10px; padding:12px;">अगला प्रश्न ➡️</button>';
    }

    window.setSmartQuizSource = function(src) {
        quizSource = src;
        qCursor = 0;
        ['roots', 'dictionary', 'story', 'saved'].forEach(function(k) {
            const b = document.getElementById('qSrc-' + k);
            if (b) {
                if (k === src) b.classList.add('active');
                else b.classList.remove('active');
            }
        });
        window.nextSmartQuizQuestion();
    };

    window.nextSmartQuizQuestion = function() {
        if (typeof stopAllAudio === 'function') stopAllAudio();
        answered = false;
        const expBox = document.getElementById('smartQExplanation');
        if (expBox) expBox.style.display = 'none';

        let pool = [];
        if (quizSource === 'story') pool = buildStoryQuestions();
        else if (quizSource === 'saved') pool = buildSavedQuestions();
        else pool = QUIZ_BANK.filter(function(item) { return item.source === quizSource; });

        if (!pool.length) pool = QUIZ_BANK;
        currentQ = pool[qCursor % pool.length];
        qCursor++;

        document.getElementById('smartQLabel').innerText = currentQ.promptLabel;
        document.getElementById('smartQText').innerText = currentQ.question;
        document.getElementById('smartQPron').innerHTML = currentQ.pron ? ('🗣️ उच्चारण: <strong>(' + esc(currentQ.pron) + ')</strong>') : '';

        const opts = shuffleArr(currentQ.options);
        document.getElementById('smartQOptions').innerHTML = opts.map(function(opt) {
            const safeOpt = esc(opt);
            return '<button class="quiz-opt" data-val="' + safeOpt + '" onclick="checkSmartQuizOption(this)" style="text-align:left; padding:13px 16px; border-radius:10px; border:1px solid #334155; background:#0f172a; color:#f8fafc; font-size:14.5px; cursor:pointer;">' + safeOpt + '</button>';
        }).join('');
    };

    window.checkSmartQuizOption = function(btn) {
        if (answered || !currentQ) return;
        answered = true;
        const chosen = btn.getAttribute('data-val');
        const allBtns = document.querySelectorAll('#smartQOptions .quiz-opt');
        allBtns.forEach(function(b) {
            const v = b.getAttribute('data-val');
            if (v === currentQ.answer) {
                b.style.background = 'rgba(16,185,129,0.22)';
                b.style.borderColor = '#10b981';
                b.innerHTML = esc(v) + ' &nbsp;<strong style="color:#34d399;">✅ सही</strong>';
            } else if (b === btn) {
                b.style.background = 'rgba(225,29,72,0.22)';
                b.style.borderColor = '#fb7185';
                b.innerHTML = esc(v) + ' &nbsp;<strong style="color:#fb7185;">❌ गलत</strong>';
            }
        });

        const d = currentQ.detail || {};
        const expBox = document.getElementById('smartQExplanation');
        if (expBox) {
            expBox.style.display = 'block';
            expBox.innerHTML =
                '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #334155; padding-bottom:6px; margin-bottom:8px; gap:8px;">' +
                    '<strong style="color:#fde047; font-size:15px;">💡 संपूर्ण व्याख्या: ' + esc(d.title || '') + '</strong>' +
                                    '<div style="display:flex; gap:6px; align-items:center;">' +
                        '<button onclick="speakSmartQuizExplanation()" class="mini-spk" style="padding:4px 10px; border-radius:14px;">🔊 व्याख्या सुनें</button>' +
                        '<button onclick="if(typeof stopAllAudio===\'function\') stopAllAudio();" class="btn-del" style="padding:4px 10px; border-radius:14px; font-size:12px;">⏹️ Stop</button>' +
                    '</div>' +
                '</div>' +
                '<div style="color:#e2e8f0; font-size:13.5px; margin-bottom:5px;">🔹 ' + esc(d.word1 || '') + '</div>' +
                '<div style="color:#cbd5e1; font-size:13.5px; margin-bottom:7px;">🔹 ' + esc(d.word2 || '') + '</div>' +
                '<div style="background:rgba(15,23,42,0.75); border-left:3px solid #34d399; padding:8px 10px; border-radius:6px; font-size:13px;">' +
                    '<div style="color:#ffffff;">💬 <strong>Example:</strong> ' + esc(d.exEn || '') + '</div>' +
                    '<div style="color:#6ee7b7; margin-top:2px;">📝 हिन्दी: ' + esc(d.exHi || '') + '</div>' +
                '</div>';
        }
    };

    window.speakSmartQuizPrompt = function() {
        if (!currentQ) return;
        const txt = (currentQ.detail && currentQ.detail.title) ? currentQ.detail.title : currentQ.question;
        if (typeof speakPlainText === 'function') speakPlainText(txt);
    };

    window.speakSmartQuizExplanation = function() {
        if (!currentQ || !currentQ.detail) return;
        const d = currentQ.detail;

        const stripVisualTags = function(s) {
            return String(s || '')
                .replace(/\([^)]*\)/g, '')
                .replace(/\[[^\]]*\]/g, '')
                .replace(/[\/|=—–\-:•🔹💡💬📝]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        };

        const mainTitle = stripVisualTags(d.title);
        const partOne = stripVisualTags(d.word1);
        const partTwo = stripVisualTags(d.word2);

        let clips = [
            { text: "आइए इसे विस्तार से समझते हैं", pause: 400 }
        ];
        if (mainTitle) clips.push({ text: mainTitle, pause: 600 });
        if (partOne) clips.push({ text: "पहला मुख्य बिंदु है, " + partOne, pause: 600 });
        if (partTwo) clips.push({ text: "दूसरा मुख्य बिंदु है, " + partTwo, pause: 600 });
        if (d.exEn) clips.push({ text: "उदाहरण वाक्य है, " + d.exEn, pause: 600 });
        if (d.exHi) clips.push({ text: "जिसका हिंदी अर्थ है, " + d.exHi, pause: 0 });

        playTeacherClips(clips);
    };

    mountSmartQuizUI();
    window.nextSmartQuizQuestion();
})();
