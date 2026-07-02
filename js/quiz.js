// ============================================================
// quiz.js - 题目生成器
// 题型 A: 看拼音选字（带上下文填空：优先诗句，其次词语）
// 题型 B: 看字选拼音（多音字必带上下文）
// ============================================================
const Quiz = {
    characters: null,  // 字库数据
    poems: null,       // 古诗词数据
    charIndex: {},     // 字 -> 字符信息（快速查找）
    poemLineIndex: {}, // 字 -> [{poem, lineIdx, charIdx}]（诗句含字索引）
    wordIndex: {},     // 字 -> [词语]（词语含字索引）
    gradeChars: {},    // 年级 -> [字符信息列表]
    loaded: false,

    // 加载数据
    async load() {
        if (this.loaded) return;
        try {
            const [charRes, poemRes] = await Promise.all([
                fetch('data/characters.json'),
                fetch('data/poems.json')
            ]);
            this.characters = await charRes.json();
            this.poems = await poemRes.json();
            this.buildIndex();
            this.loaded = true;
            console.log(`[Quiz] 字库加载完成：${this.characters.total} 字，${this.poems.total} 首古诗`);
        } catch (e) {
            console.error('[Quiz] 数据加载失败', e);
            throw e;
        }
    },

    // 构建索引
    buildIndex() {
        this.charIndex = {};
        this.poemLineIndex = {};
        this.wordIndex = {};
        this.gradeChars = {};

        // 字库索引
        for (const grade in this.characters.grades) {
            const chars = this.characters.grades[grade].characters;
            this.gradeChars[grade] = chars;
            for (const c of chars) {
                this.charIndex[c.char] = c;
                // 词语索引
                if (!this.wordIndex[c.char]) this.wordIndex[c.char] = [];
                for (const w of (c.common_words || [])) {
                    if (!this.wordIndex[c.char].includes(w)) {
                        this.wordIndex[c.char].push(w);
                    }
                }
            }
        }

        // 古诗词索引（每个字 -> 出现的诗句）
        for (const poem of this.poems.poems) {
            for (let lineIdx = 0; lineIdx < poem.content.length; lineIdx++) {
                const line = poem.content[lineIdx];
                const pinyinLine = poem.pinyin_content[lineIdx] || '';
                for (let charIdx = 0; charIdx < line.length; charIdx++) {
                    const ch = line[charIdx];
                    if (!this.poemLineIndex[ch]) this.poemLineIndex[ch] = [];
                    this.poemLineIndex[ch].push({
                        poem: poem,
                        lineIdx: lineIdx,
                        charIdx: charIdx,
                        line: line,
                        pinyinLine: pinyinLine
                    });
                }
            }
        }
    },

    // 获取指定年级的字库（支持 "all" 全部）
    getCharsForGrade(grade) {
        if (grade === 'all') {
            let all = [];
            for (const g in this.gradeChars) {
                all = all.concat(this.gradeChars[g]);
            }
            return all;
        }
        return this.gradeChars[grade] || [];
    },

    // ============================================================
    // 题型 A: 看拼音选字（带上下文填空）
    // ============================================================
    generateCharQuestion(grade) {
        const chars = this.getCharsForGrade(grade);
        if (chars.length === 0) return null;

        // 尝试 20 次找到带上下文的字
        for (let attempt = 0; attempt < 20; attempt++) {
            const charInfo = chars[Math.floor(Math.random() * chars.length)];
            const char = charInfo.char;
            const pinyin = charInfo.pinyin;

            // 优先找诗句上下文
            const poemCtx = this.findPoemContext(char, grade);
            if (poemCtx) {
                const options = this.generateCharDistractors(char, grade, 3);
                if (options.length >= 3) {
                    return {
                        type: 'char',
                        pinyin: pinyin,
                        answer: char,
                        context: poemCtx.context,
                        contextType: 'poem',
                        contextInfo: poemCtx.info,
                        options: this.shuffle([char, ...options])
                    };
                }
            }

            // 其次找词语上下文
            const wordCtx = this.findWordContext(char);
            if (wordCtx) {
                const options = this.generateCharDistractors(char, grade, 3);
                if (options.length >= 3) {
                    return {
                        type: 'char',
                        pinyin: pinyin,
                        answer: char,
                        context: wordCtx.context,
                        contextType: 'word',
                        options: this.shuffle([char, ...options])
                    };
                }
            }
        }

        // 兜底：带拼音提示但无填空（降低质量但保证有题）
        const charInfo = chars[Math.floor(Math.random() * chars.length)];
        const options = this.generateCharDistractors(charInfo.char, grade, 3);
        return {
            type: 'char',
            pinyin: charInfo.pinyin,
            answer: charInfo.char,
            context: null,
            contextType: 'none',
            options: this.shuffle([charInfo.char, ...options])
        };
    },

    // 查找诗句上下文：返回 {context: "床前明( )光", info: "《静夜思》李白"}
    findPoemContext(char, grade) {
        const entries = this.poemLineIndex[char];
        if (!entries || entries.length === 0) return null;

        // 过滤年级匹配的古诗（如果选了具体年级，优先该年级的诗）
        let filtered = entries;
        if (grade !== 'all') {
            const gradePrefix = grade;
            const gradeMatch = entries.filter(e =>
                e.poem.grade && e.poem.grade.startsWith(gradePrefix));
            if (gradeMatch.length > 0) {
                filtered = gradeMatch;
            }
        }

        const entry = filtered[Math.floor(Math.random() * filtered.length)];
        const line = entry.line;
        const charIdx = entry.charIdx;

        // 构建填空：把目标字替换为 ( )
        const context = line.substring(0, charIdx) + '（  ）' + line.substring(charIdx + 1);
        const info = `《${entry.poem.title}》${entry.poem.author}`;

        return { context: context, info: info };
    },

    // 查找词语上下文：返回 {context: "( )亮"}
    findWordContext(char) {
        const words = this.wordIndex[char];
        if (!words || words.length === 0) return null;

        // 找包含该字的词语
        const word = words[Math.floor(Math.random() * words.length)];
        const charIdx = word.indexOf(char);
        if (charIdx === -1) return null;

        const context = word.substring(0, charIdx) + '（  ）' + word.substring(charIdx + 1);
        return { context: context };
    },

    // 生成汉字干扰项（形近/音近字）
    generateCharDistractors(answer, grade, count) {
        const chars = this.getCharsForGrade(grade);
        const answerInfo = this.charIndex[answer];
        const result = [];
        const used = new Set([answer]);

        // 1. 优先找同拼音不同字的（音近）
        if (answerInfo) {
            for (const c of chars) {
                if (c.char === answer) continue;
                if (result.length >= count) break;
                // 同拼音
                if (c.pinyin === answerInfo.pinyin && !used.has(c.char)) {
                    result.push(c.char);
                    used.add(c.char);
                }
            }
        }

        // 2. 找同声母的（音近）
        if (result.length < count && answerInfo) {
            const initial = answerInfo.pinyin.charAt(0);
            for (const c of chars) {
                if (result.length >= count) break;
                if (c.char === answer || used.has(c.char)) continue;
                if (c.pinyin.charAt(0) === initial) {
                    result.push(c.char);
                    used.add(c.char);
                }
            }
        }

        // 3. 找形近字（共享偏旁部首 - 简化版：共享相同部件）
        if (result.length < count) {
            for (const c of chars) {
                if (result.length >= count) break;
                if (c.char === answer || used.has(c.char)) continue;
                // 简化：找笔画数相近的（±2画）
                // 由于没有笔画数据，用随机补充
            }
        }

        // 4. 随机补充
        while (result.length < count) {
            const c = chars[Math.floor(Math.random() * chars.length)];
            if (c.char !== answer && !used.has(c.char)) {
                result.push(c.char);
                used.add(c.char);
            }
            // 防止死循环
            if (used.size >= chars.length) break;
        }

        return result;
    },

    // ============================================================
    // 题型 B: 看字选拼音（多音字带上下文）
    // ============================================================
    generatePinyinQuestion(grade) {
        const chars = this.getCharsForGrade(grade);
        if (chars.length === 0) return null;

        for (let attempt = 0; attempt < 20; attempt++) {
            const charInfo = chars[Math.floor(Math.random() * chars.length)];
            const char = charInfo.char;
            const correctPinyin = charInfo.pinyin;
            const isPolyphone = charInfo.is_polyphone;

            let context = null;
            let contextType = 'none';
            let contextInfo = null;

            if (isPolyphone) {
                // 多音字：必须找上下文（词语优先，因为能确定读音）
                const polyWords = charInfo.polyphone_words || {};
                // 找一个用主读音的词语
                const words = polyWords[correctPinyin] || charInfo.common_words || [];
                if (words.length > 0) {
                    const word = words[Math.floor(Math.random() * words.length)];
                    const charIdx = word.indexOf(char);
                    if (charIdx !== -1) {
                        context = word.substring(0, charIdx) + '（  ）' + word.substring(charIdx + 1);
                        contextType = 'word';
                    }
                }
                if (!context) continue; // 多音字没找到上下文，跳过
            } else {
                // 单音字：可选带上下文（增加趣味性，50% 概率）
                if (Math.random() < 0.5) {
                    const poemCtx = this.findPoemContext(char, grade);
                    if (poemCtx) {
                        context = poemCtx.context;
                        contextType = 'poem';
                        contextInfo = poemCtx.info;
                    } else {
                        const wordCtx = this.findWordContext(char);
                        if (wordCtx) {
                            context = wordCtx.context;
                            contextType = 'word';
                        }
                    }
                }
            }

            const distractors = this.generatePinyinDistractors(correctPinyin, charInfo, 3);
            if (distractors.length >= 3) {
                return {
                    type: 'pinyin',
                    char: char,
                    answer: correctPinyin,
                    context: context,
                    contextType: contextType,
                    contextInfo: contextInfo,
                    isPolyphone: isPolyphone,
                    options: this.shuffle([correctPinyin, ...distractors])
                };
            }
        }

        // 兜底
        const charInfo = chars[Math.floor(Math.random() * chars.length)];
        const distractors = this.generatePinyinDistractors(charInfo.pinyin, charInfo, 3);
        return {
            type: 'pinyin',
            char: charInfo.char,
            answer: charInfo.pinyin,
            context: null,
            contextType: 'none',
            isPolyphone: false,
            options: this.shuffle([charInfo.pinyin, ...distractors])
        };
    },

    // 生成拼音干扰项（声调错位/声母相近）
    generatePinyinDistractors(correctPinyin, charInfo, count) {
        const result = new Set();
        const used = new Set([correctPinyin]);

        // 1. 声调错位（同一个音节，不同声调）
        const tones = ['ā', 'á', 'ǎ', 'à', 'ē', 'é', 'ě', 'è', 'ī', 'í', 'ǐ', 'ì',
                       'ō', 'ó', 'ǒ', 'ò', 'ū', 'ú', 'ǔ', 'ù', 'ǖ', 'ǘ', 'ǚ', 'ǜ'];
        const tonelessPinyins = ['a', 'e', 'i', 'o', 'u', 'ü'];

        // 生成所有声调变体
        const variants = this.generateToneVariants(correctPinyin);
        for (const v of variants) {
            if (result.size >= count) break;
            if (!used.has(v)) {
                result.add(v);
                used.add(v);
            }
        }

        // 2. 声母相近（b/p, d/t, n/l, g/k, z/zh, c/ch, s/sh）
        if (result.size < count) {
            const initialPairs = [
                ['b', 'p'], ['p', 'b'], ['d', 't'], ['t', 'd'],
                ['n', 'l'], ['l', 'n'], ['g', 'k'], ['k', 'g'],
                ['z', 'zh'], ['zh', 'z'], ['c', 'ch'], ['ch', 'c'],
                ['s', 'sh'], ['sh', 's']
            ];
            for (const [from, to] of initialPairs) {
                if (result.size >= count) break;
                if (correctPinyin.startsWith(from)) {
                    const swapped = to + correctPinyin.substring(from.length);
                    if (!used.has(swapped)) {
                        result.add(swapped);
                        used.add(swapped);
                    }
                }
            }
        }

        // 3. 韵母相近（简单替换）
        if (result.size < count) {
            const finals = [['an', 'ang'], ['ang', 'an'], ['en', 'eng'],
                           ['eng', 'en'], ['in', 'ing'], ['ing', 'in']];
            for (const [from, to] of finals) {
                if (result.size >= count) break;
                if (correctPinyin.includes(from)) {
                    const replaced = correctPinyin.replace(from, to);
                    if (!used.has(replaced)) {
                        result.add(replaced);
                        used.add(replaced);
                    }
                }
            }
        }

        // 4. 如果是多音字，用其他读音作为干扰项
        if (result.size < count && charInfo.is_polyphone && charInfo.all_pinyins) {
            for (const py of charInfo.all_pinyins) {
                if (result.size >= count) break;
                if (py !== correctPinyin && !used.has(py)) {
                    result.add(py);
                    used.add(py);
                }
            }
        }

        return Array.from(result);
    },

    // 生成拼音的声调变体
    generateToneVariants(pinyin) {
        const variants = new Set();
        const toneMarks = {
            'a': ['ā', 'á', 'ǎ', 'à'],
            'e': ['ē', 'é', 'ě', 'è'],
            'i': ['ī', 'í', 'ǐ', 'ì'],
            'o': ['ō', 'ó', 'ǒ', 'ò'],
            'u': ['ū', 'ú', 'ǔ', 'ù'],
            'ü': ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
            'ā': ['a', 'á', 'ǎ', 'à'],
            'á': ['ā', 'a', 'ǎ', 'à'],
            'ǎ': ['ā', 'á', 'a', 'à'],
            'à': ['ā', 'á', 'ǎ', 'a'],
            'ē': ['e', 'é', 'ě', 'è'],
            'é': ['ē', 'e', 'ě', 'è'],
            'ě': ['ē', 'é', 'e', 'è'],
            'è': ['ē', 'é', 'ě', 'e'],
            'ī': ['i', 'í', 'ǐ', 'ì'],
            'í': ['ī', 'i', 'ǐ', 'ì'],
            'ǐ': ['ī', 'í', 'i', 'ì'],
            'ì': ['ī', 'í', 'ǐ', 'i'],
            'ō': ['o', 'ó', 'ǒ', 'ò'],
            'ó': ['ō', 'o', 'ǒ', 'ò'],
            'ǒ': ['ō', 'ó', 'o', 'ò'],
            'ò': ['ō', 'ó', 'ǒ', 'o'],
            'ū': ['u', 'ú', 'ǔ', 'ù'],
            'ú': ['ū', 'u', 'ǔ', 'ù'],
            'ǔ': ['ū', 'ú', 'u', 'ù'],
            'ù': ['ū', 'ú', 'ǔ', 'u'],
            'ǖ': ['ü', 'ǘ', 'ǚ', 'ǜ'],
            'ǘ': ['ǖ', 'ü', 'ǚ', 'ǜ'],
            'ǚ': ['ǖ', 'ǘ', 'ü', 'ǜ'],
            'ǜ': ['ǖ', 'ǘ', 'ǚ', 'ü']
        };

        // 找到带声调的元音
        for (let i = 0; i < pinyin.length; i++) {
            const ch = pinyin[i];
            if (toneMarks[ch]) {
                for (const replacement of toneMarks[ch]) {
                    if (replacement !== ch) {
                        variants.add(pinyin.substring(0, i) + replacement + pinyin.substring(i + 1));
                    }
                }
                break; // 只替换第一个声调元音
            }
        }

        return Array.from(variants);
    },

    // ============================================================
    // 生成题目（根据模式）
    // ============================================================
    generate(grade, mode) {
        // mode: 'mixed' | 'char' | 'pinyin'
        if (mode === 'char') {
            return this.generateCharQuestion(grade);
        } else if (mode === 'pinyin') {
            return this.generatePinyinQuestion(grade);
        } else {
            // 混合模式：随机
            return Math.random() < 0.5
                ? this.generateCharQuestion(grade)
                : this.generatePinyinQuestion(grade);
        }
    },

    // 工具：打乱数组
    shuffle(arr) {
        const result = arr.slice();
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }
};
