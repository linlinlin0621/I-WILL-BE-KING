// =========================================================================
    // 3. STATE & PERSISTENCE
    // =========================================================================
    const STORAGE_KEY = "bedsheet_sect_xianxia_v2";

    function createDefaultState() {
      return {
        page: "cover", // cover, auth, create, hall, library, custom, study, trial, cave
        authTab: "login",
        muted: false,
        user: {
          loggedIn: false,
          account: "bedsheet_master@xianxia.tw",
          charId: "cat",
          breedId: "orange",
          charName: "糰子",
          daoTitle: "被單真君",
          petId: "turtle",
          petAffection: 35,
          xp: 65,
          realmIndex: 0,
          streakDays: 3,
          totalReviews: 12
        },
        // wordId -> "familiar" | "unfamiliar" | "unknown"
        mastery: {
          1: "familiar",
          2: "familiar",
          3: "unfamiliar",
          6: "unknown",
          18: "unfamiliar",
          45: "unknown"
        },
        customBooks: [
          {
            id: "book_demo_1",
            name: "宗主私房必背秘笈",
            desc: "睡前蓋好被單必看的高頻商業字",
            isPublic: true,
            author: "被單真君",
            words: [
              { id: "c_1", word: "procrastinate", pos: "v.", ipa: "/prəˈkræstɪneɪt/", zh: "拖延（蓋被單專用詞）", exEn: "Stop procrastinating and memorize ten words!", exZh: "別再拖延了，快背十個單字！" },
              { id: "c_2", word: "resilient", pos: "adj.", ipa: "/rɪˈzɪliənt/", zh: "有韌性的；能迅速恢復的", exEn: "A resilient cultivator never fears heart demons.", exZh: "有韌性的修仙者從不畏懼心魔。" },
              { id: "c_3", word: "consensus", pos: "n.", ipa: "/kənˈsensəs/", zh: "共識", exEn: "The cats and dogs reached a consensus on nap time.", exZh: "貓咪與狗狗對午睡時間達成了共識。" }
            ]
          }
        ],
        recentDeck: { type: "topic", id: 1, title: "1. 商業會議" },
        studySession: {
          deckType: "topic",
          deckId: 1,
          deckTitle: "1. 商業會議",
          mode: "flashcard", // flashcard, spelling, matching, listening
          index: 0,
          flipped: false,
          sessionXp: 0,
          spellInput: "",
          spellHint: false,
          spellResult: null, // null | "correct" | "wrong"
          listenOptions: null,
          listenAnswered: null,
          matchBatch: null, // { pairs: [], leftOrder: [], rightOrder: [], selLeft: null, selRight: null, matchedIds: [], wrongFlash: false }
        },
        libraryFilter: {
          search: "",
          level: "all",
          expandedTopicId: null
        },
        selectedCustomBookId: "book_demo_1",
        editingWordId: null,
        quests: {
          studyCount: 2,
          studyClaimed: false,
          trialWins: 0,
          trialClaimed: false,
          customAdded: 0,
          customClaimed: false
        },
        trial: {
          active: false,
          unlockedStage: 0,
          monsterId: "spider",
          bossHp: 100,
          bossMaxHp: 100,
          playerHp: 3,
          playerMaxHp: 3,
          lastEvent: "",
          lastResult: null,
          queue: [],
          qIndex: 0,
          answered: null,
          correctCount: 0
        },
        logs: [
          "踏入仙界大殿，領取了《萬語天書》與宗主入門被單。",
          "在藏經閣翻閱「商業會議」卷軸，獲得 45 點修為。"
        ],
        mascotReply: "",
        coverBubble: { cat: "喵～點本座試試看！", dog: "汪！點我聽熱血叫聲！" }
      };
    }

    let state = loadState();

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const def = createDefaultState();
          return {
            ...def,
            ...parsed,
            page: "cover",
            user: { ...def.user, ...(parsed.user || {}) },
            quests: { ...def.quests, ...(parsed.quests || {}) },
            studySession: { ...def.studySession, ...(parsed.studySession || {}) },
            libraryFilter: { ...def.libraryFilter, ...(parsed.libraryFilter || {}) },
            trial: { ...def.trial, ...(parsed.trial || {}), active: false }
          };
        }
      } catch (e) {}
      return createDefaultState();
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}
    }

    // =========================================================================
    // 4. HELPERS & GAME LOGIC
    // =========================================================================
    function getCurrentRealm() {
      return REALMS[state.user.realmIndex] || REALMS[0];
    }

    function canBreakthrough() {
      const curr = getCurrentRealm();
      return state.user.realmIndex < REALMS.length - 1 && state.user.xp >= curr.maxXp;
    }

    function addXp(amount, reason = "") {
      state.user.xp += amount;
      SoundEngine.xp();
      showFloatingXp(`+${amount} 修為`);
      if (reason) {
        state.logs.unshift(`${reason}（+${amount} 修為）`);
        state.logs = state.logs.slice(0, 12);
      }
      saveState();
    }

    function triggerBreakthrough() {
      if (!canBreakthrough()) return;
      state.user.realmIndex += 1;
      const newRealm = getCurrentRealm();
      SoundEngine.breakthrough();
      state.logs.unshift(`突破境界！晉升為【${newRealm.name}・${newRealm.title}】！`);
      saveState();
      try {
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 }, colors: ["#4F7D5A", "#C6993A", "#FAF6EE", "#6B9B76"] });
      } catch (e) {}
      openModal(`
        <div class="text-5xl mb-3">${newRealm.badge}</div>
        <div class="text-xs uppercase tracking-widest text-gold font-bold mb-1">境界突破成功</div>
        <h2 class="font-xianxia text-3xl font-bold text-ink mb-2">晉升「${newRealm.name}」</h2>
        <p class="text-sm font-medium text-bamboo mb-3">${newRealm.title}</p>
        <p class="text-sm text-charcoal/80 mb-5 leading-relaxed">${newRealm.desc}</p>
        <button onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-ink text-cream font-medium hover:bg-bamboo transition">領旨謝恩</button>
      `);
      render();
    }

    function showFloatingXp(text) {
      const layer = document.getElementById("xpFloatLayer");
      const el = document.createElement("div");
      el.className = "fixed left-1/2 top-1/3 -translate-x-1/2 font-xianxia font-bold text-xl text-gold drop-shadow animate-xp";
      el.textContent = text;
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1150);
    }

    function showToast(msg, tone = "bamboo") {
      const layer = document.getElementById("toastLayer");
      const el = document.createElement("div");
      const bg = tone === "plum" ? "bg-plum text-cream" : tone === "gold" ? "bg-gold text-ink-deep" : "bg-ink text-cream";
      el.className = `${bg} px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium pointer-events-auto transition-all duration-300 border border-gold/30`;
      el.textContent = msg;
      layer.appendChild(el);
      setTimeout(() => {
        el.style.opacity = "0";
        setTimeout(() => el.remove(), 300);
      }, 2400);
    }

    function openModal(html) {
      const ov = document.getElementById("modalOverlay");
      const card = document.getElementById("modalCard");
      card.innerHTML = html;
      ov.classList.remove("hidden");
      ov.classList.add("flex");
    }

    function closeModal() {
      const ov = document.getElementById("modalOverlay");
      ov.classList.add("hidden");
      ov.classList.remove("flex");
    }

    function getTopicsSummary() {
      const map = new Map();
      for (const w of TOEIC_WORDS) {
        if (!map.has(w.topicId)) {
          map.set(w.topicId, { id: w.topicId, name: w.topic, level: w.level, words: [] });
        }
        map.get(w.topicId).words.push(w);
      }
      return Array.from(map.values());
    }

    function getDeckWords(deckType, deckId) {
      if (deckType === "topic") {
        return TOEIC_WORDS.filter(w => w.topicId === Number(deckId));
      }
      const book = state.customBooks.find(b => b.id === deckId);
      return book ? book.words : [];
    }

    function getHeartDemonWords() {
      const ids = Object.entries(state.mastery)
        .filter(([, status]) => status === "unfamiliar" || status === "unknown")
        .map(([id]) => id);
      const allCustom = state.customBooks.flatMap(b => b.words);
      const list = [];
      for (const id of ids) {
        const found = TOEIC_WORDS.find(w => String(w.id) === String(id)) || allCustom.find(w => String(w.id) === String(id));
        if (found) list.push({ ...found, status: state.mastery[id] });
      }
      return list;
    }

    function navigate(page) {
      SoundEngine.click();
      state.page = page;
      saveState();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function startStudyDeck(deckType, deckId, deckTitle) {
      const words = getDeckWords(deckType, deckId);
      if (!words.length) {
        showToast("這個單字本目前沒有單字，請先新增單字！", "plum");
        return;
      }
      SoundEngine.click();
      state.studySession = { ...state.studySession, deckType, deckId, deckTitle, index: 0, flipped: false, sessionXp: 0, spellInput: "", spellHint: false, spellResult: null, listenOptions: null, listenAnswered: null, matchBatch: null };
      state.recentDeck = { type: deckType, id: deckId, title: deckTitle };
      state.page = "study";
      saveState();
      render();
    }

    // =========================================================================
    // 5. PAGE RENDERERS
    // =========================================================================
    function renderSidebar() {
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const breed = getBreed(u.charId, u.breedId);
      const realm = getCurrentRealm();
      const demonCount = getHeartDemonWords().length;

      const navItems = [
        { id: "hall", label: "仙界大殿", icon: "landmark" },
        { id: "library", label: "藏經閣", icon: "book-open" },
        { id: "custom", label: "自創功法", icon: "scroll-text" },
        { id: "study", label: "單字修煉", icon: "sparkles" },
        { id: "trial", label: "心魔試煉", icon: "swords", badge: demonCount },
        { id: "cave", label: "個人洞府", icon: "home" }
      ];

      return `
        <!-- Desktop Fixed Left Sidebar -->
        <aside class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-ink-deep text-cream border-r border-gold/25 z-30">
          <div class="p-5 border-b border-gold/20">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-bamboo flex items-center justify-center text-xl shadow border border-gold/40">🛏️</div>
              <div>
                <div class="font-xianxia font-bold text-base tracking-wide text-gold-light leading-tight">我要變成被單宗宗主</div>
                <div class="text-[11px] text-jade/75">喵汪修仙錄・英文修煉界</div>
              </div>
            </div>
          </div>

          <!-- Mini Profile -->
          <div class="p-4 mx-3 mt-4 rounded-xl bg-ink/80 border border-gold/20 flex items-center gap-3">
            ${renderCharacterAvatar(u.charId, u.breedId, "w-11 h-11", "rounded-full")}
            <div class="min-w-0">
              <div class="text-sm font-bold truncate text-cream">${escapeHtml(u.daoTitle)}</div>
              <div class="text-xs text-gold-light flex items-center gap-1">${realm.badge} ${realm.name}</div>
            </div>
          </div>

          <nav class="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
            ${navItems.map(item => {
              const active = state.page === item.id;
              return `
                <button onclick="navigate('${item.id}')" class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${active ? "bg-bamboo text-cream shadow-md border border-gold/40" : "text-jade/80 hover:bg-ink hover:text-cream"}">
                  <span class="flex items-center gap-3">
                    <i data-lucide="${item.icon}" class="w-4 h-4 ${active ? "text-gold-light" : ""}"></i>
                    ${item.label}
                  </span>
                  ${item.badge ? `<span class="px-2 py-0.5 text-[11px] rounded-full bg-plum text-cream font-bold">${item.badge}</span>` : ""}
                </button>
              `;
            }).join("")}
          </nav>

          <div class="p-4 border-t border-gold/20 space-y-2">
            <button onclick="toggleMute()" class="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-ink/70 hover:bg-ink text-xs text-jade/90 transition">
              <span class="flex items-center gap-2"><i data-lucide="${state.muted ? "volume-x" : "volume-2"}" class="w-4 h-4 text-gold-light"></i> 仙界音效</span>
              <span>${state.muted ? "已靜音" : "開啟中"}</span>
            </button>
            <div class="flex gap-2">
              <button onclick="navigate('create')" class="flex-1 px-2.5 py-1.5 rounded-lg border border-gold/30 text-xs text-jade hover:bg-ink transition">重塑法相</button>
              <button onclick="logout()" class="flex-1 px-2.5 py-1.5 rounded-lg border border-jade/20 text-xs text-jade/70 hover:bg-ink transition">登出</button>
            </div>
          </div>
        </aside>

        <!-- Mobile Top Bar -->
        <header class="lg:hidden sticky top-0 z-30 bg-ink-deep/95 backdrop-blur text-cream px-4 py-3 flex items-center justify-between border-b border-gold/25">
          <div class="flex items-center gap-2.5">
            <span class="text-xl">🛏️</span>
            <span class="font-xianxia font-bold text-sm text-gold-light">被單宗宗主</span>
            <span class="text-[11px] px-2 py-0.5 rounded-full bg-bamboo text-cream">${realm.badge} ${realm.name}</span>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="toggleMute()" class="p-1.5 rounded-lg bg-ink text-gold-light" aria-label="切換音效">
              <i data-lucide="${state.muted ? "volume-x" : "volume-2"}" class="w-4 h-4"></i>
            </button>
            <button onclick="navigate('create')" class="text-xs px-2.5 py-1 rounded-lg border border-gold/30 text-jade">重塑</button>
          </div>
        </header>

        <!-- Mobile Bottom Nav -->
        <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-ink-deep/95 backdrop-blur border-t border-gold/25 grid grid-cols-6 py-1.5 px-1 text-cream">
          ${navItems.map(item => {
            const active = state.page === item.id;
            return `
              <button onclick="navigate('${item.id}')" class="flex flex-col items-center justify-center py-1 rounded-lg text-[10px] ${active ? "text-gold-light font-bold" : "text-jade/75"}">
                <i data-lucide="${item.icon}" class="w-4 h-4 mb-0.5"></i>
                <span>${item.label.slice(0, 4)}</span>
              </button>
            `;
          }).join("")}
        </nav>
      `;
    }

    // 0. 遊戲主視覺封面頁（純淨修仙 RPG 封面）
    function renderCover() {
      return `
        <div class="relative min-h-screen w-full flex flex-col items-center justify-start overflow-hidden bg-cream">
          <!-- Full-Screen RPG Key Visual (Untouched) -->
          <img src="${ASSETS.coverKeyVisual}" alt="我要變成被單宗宗主 遊戲主視覺" class="absolute inset-0 w-full h-full object-cover object-bottom" />

          <!-- Top-Center Title & Start Button (Above the characters, zero obstruction) -->
          <div class="relative z-10 max-w-4xl w-full mx-auto px-4 pt-5 md:pt-7 text-center flex flex-col items-center">
            <div class="inline-block px-7 py-3.5 rounded-3xl bg-cream/55 backdrop-blur-sm border border-gold/40 shadow-md">
              <h1 class="font-xianxia text-3xl sm:text-5xl md:text-6xl font-black text-ink tracking-wider drop-shadow-sm">
                我要變成被單宗宗主
              </h1>
              <p class="mt-1.5 text-sm sm:text-base md:text-lg font-bold text-ink/85">
                「修仙不修英文，怎麼飛升上天？」
              </p>
            </div>

            <button onclick="enterGameFromCover()" class="mt-4 px-9 py-3 rounded-2xl bg-gradient-to-r from-ink via-bamboo to-ink text-cream font-xianxia text-lg md:text-xl font-bold tracking-wider shadow-xl border-2 border-gold/80 hover:scale-105 transition flex items-center gap-2.5">
              <span>✨ 開啟遊戲</span>
              <i data-lucide="sparkles" class="w-5 h-5 text-gold-light"></i>
            </button>
          </div>
        </div>
      `;
    }

    // 1. 登入／註冊頁面（網站封面首頁）
    function renderAuth() {
      const isLogin = state.authTab === "login";
      const catSide = BREEDS.cat.slice(1); // 賓士、布偶、白貓、黑貓、暹羅
      const dogSide = BREEDS.dog.slice(1); // 哈士奇、吉娃娃、馬爾濟斯、金毛、狐狸犬

      return `
        <div class="min-h-screen flex flex-col">
          <!-- Grand Xianxia Game Cover Hero -->
          <div class="relative overflow-hidden border-b border-gold/35">
            <img src="${ASSETS.heroBg}" alt="仙界山門" class="w-full h-[380px] md:h-[430px] object-cover object-center opacity-85" />
            <div class="absolute inset-0 bg-gradient-to-b from-ink-deep/45 via-cream/35 to-cream"></div>

            <div class="relative max-w-6xl mx-auto px-4 md:px-6 -mt-[340px] md:-mt-[385px] pb-6">
              <!-- Centerpiece: Large Orange Cat + Title + Large Shiba Dog -->
              <div class="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8">
                <!-- Left Giant Mascot: 橘貓喵喵大王 -->
                <div class="hidden md:flex flex-col items-center animate-float">
                  <img src="${ASSETS.catImg}" alt="喵喵大王・橘貓" class="w-44 h-44 rounded-3xl object-cover border-4 border-gold/70 shadow-xl bg-beige" />
                  <span class="mt-2 px-3 py-0.5 rounded-full bg-ink text-gold-light text-xs font-bold shadow">👑 喵喵大王・橘貓</span>
                </div>

                <!-- Center Title Emblem -->
                <div class="text-center max-w-xl">
                  <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream/95 border border-gold/45 shadow-sm text-xs font-medium text-ink mb-3">
                    <span>📜 傳說《萬語天書》現世</span>
                    <span class="text-gold">•</span>
                    <span>喵汪修仙錄</span>
                  </div>
                  <h1 class="font-xianxia text-3xl sm:text-4xl md:text-5xl font-black text-ink tracking-wide drop-shadow-sm leading-tight">
                    我要變成被單宗宗主
                  </h1>
                  <p class="mt-2.5 text-sm md:text-base text-ink font-medium bg-cream/80 backdrop-blur-sm inline-block px-4 py-1.5 rounded-full border border-gold/25">
                    「蓋好被單也能修仙，背完多益單字直接飛升！」
                  </p>

                  <!-- Mobile Dual Giant Mascots -->
                  <div class="flex md:hidden items-center justify-center gap-4 mt-4">
                    <div class="flex flex-col items-center">
                      <img src="${ASSETS.catImg}" alt="喵喵大王・橘貓" class="w-28 h-28 rounded-2xl object-cover border-2 border-gold/70 shadow-lg bg-beige" />
                      <span class="mt-1 px-2 py-0.5 rounded-full bg-ink text-gold-light text-[10px] font-bold">👑 喵喵大王</span>
                    </div>
                    <div class="flex flex-col items-center">
                      <img src="${ASSETS.dogImg}" alt="熱血小汪・柴犬" class="w-28 h-28 rounded-2xl object-cover border-2 border-gold/70 shadow-lg bg-beige" />
                      <span class="mt-1 px-2 py-0.5 rounded-full bg-bamboo text-cream text-[10px] font-bold">🎋 熱血小汪</span>
                    </div>
                  </div>
                </div>

                <!-- Right Giant Mascot: 柴犬熱血小汪 -->
                <div class="hidden md:flex flex-col items-center animate-float" style="animation-delay:0.7s">
                  <img src="${ASSETS.dogImg}" alt="熱血小汪・柴犬" class="w-44 h-44 rounded-3xl object-cover border-4 border-gold/70 shadow-xl bg-beige" />
                  <span class="mt-2 px-3 py-0.5 rounded-full bg-bamboo text-cream text-xs font-bold shadow">🎋 熱血小汪・柴犬</span>
                </div>
              </div>

              <!-- Small Entourage Lineup (其餘 10 品種排面展示) -->
              <div class="mt-5 xianxia-card rounded-2xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div class="text-xs font-bold text-ink shrink-0 flex items-center gap-1.5">
                  <span>✨ 宗門十二仙獸排面</span>
                  <span class="text-charcoal/60 font-normal hidden sm:inline">（創角可任選品種）</span>
                </div>
                <div class="flex items-center justify-center flex-wrap gap-2">
                  ${catSide.map(b => `
                    <div class="flex flex-col items-center group" title="喵喵大王・${b.name}">
                      <img src="${b.img}" alt="${b.name}" class="w-10 h-10 rounded-xl object-cover border border-gold/50 shadow-sm group-hover:scale-110 transition bg-beige" />
                      <span class="text-[10px] text-charcoal/75 mt-0.5">${b.name}</span>
                    </div>
                  `).join("")}
                  <div class="w-px h-8 bg-gold/30 mx-1 hidden sm:block"></div>
                  ${dogSide.map(b => `
                    <div class="flex flex-col items-center group" title="熱血小汪・${b.name}">
                      <img src="${b.img}" alt="${b.name}" class="w-10 h-10 rounded-xl object-cover border border-bamboo/40 shadow-sm group-hover:scale-110 transition bg-beige" />
                      <span class="text-[10px] text-charcoal/75 mt-0.5">${b.name}</span>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>
          </div>

          <!-- Lower Section: Lore Highlights + Login/Register -->
          <div class="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-7 space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="xianxia-card rounded-2xl p-4">
                  <div class="flex items-center gap-2 mb-1.5">
                    <span class="px-2.5 py-0.5 rounded-full bg-jade text-ink text-xs font-bold">傲嬌派・喵喵大王</span>
                  </div>
                  <p class="text-xs text-charcoal/80 leading-relaxed">「本座才不是想教你英文，只是怕你連商業簡報都看不懂很丟臉！還不快蓋好被單背單字。」</p>
                </div>
                <div class="xianxia-card rounded-2xl p-4">
                  <div class="flex items-center gap-2 mb-1.5">
                    <span class="px-2.5 py-0.5 rounded-full bg-beige text-bronze text-xs font-bold border border-gold/30">熱血派・熱血小汪</span>
                  </div>
                  <p class="text-xs text-charcoal/80 leading-relaxed">「宗主衝啊！今天多背十個單字，明天就能斬斷多益心魔，離飛升被單宗宗主更近一步！」</p>
                </div>
              </div>

              <div class="xianxia-card-soft rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-ink">
                <div class="flex items-center gap-2"><span class="text-lg">🏔️</span> <div><b>單人獨立洞府</b><div class="text-[11px] text-charcoal/70">免組隊壓力隨時閉關</div></div></div>
                <div class="flex items-center gap-2"><span class="text-lg">📘</span> <div><b>241 個多益單字</b><div class="text-[11px] text-charcoal/70">19 大職場主題隨開隨背</div></div></div>
                <div class="flex items-center gap-2"><span class="text-lg">⚔️</span> <div><b>8 大境界飛升</b><div class="text-[11px] text-charcoal/70">從小廢材修煉成宗主</div></div></div>
              </div>
            </div>

            <!-- Login / Register Form -->
            <div class="lg:col-span-5 xianxia-card gold-border-glow rounded-2xl p-6">
              <div class="flex rounded-xl bg-beige p-1 mb-5">
                <button onclick="switchAuthTab('login')" class="flex-1 py-2 rounded-lg text-sm font-bold transition ${isLogin ? "bg-ink text-cream shadow" : "text-ink/70 hover:text-ink"}">山門登入</button>
                <button onclick="switchAuthTab('register')" class="flex-1 py-2 rounded-lg text-sm font-bold transition ${!isLogin ? "bg-ink text-cream shadow" : "text-ink/70 hover:text-ink"}">拜師註冊</button>
              </div>

              <form onsubmit="handleAuthSubmit(event)" class="space-y-4">
                <div>
                  <label class="block text-xs font-bold text-ink mb-1">修仙信箱 / 帳號</label>
                  <input id="authAccount" type="text" required value="${escapeHtml(state.user.account)}" placeholder="例：cat_master@xianxia.tw" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/30 focus:outline-none focus:border-gold text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-ink mb-1">山門暗號（密碼）</label>
                  <input id="authPass" type="password" required value="bedsheet888" placeholder="輸入山門暗號" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/30 focus:outline-none focus:border-gold text-sm" />
                </div>
                ${!isLogin ? `
                  <div>
                    <label class="block text-xs font-bold text-ink mb-1">入宗口號（選填）</label>
                    <input id="authMotto" type="text" value="我要成為全仙界最會背單字的被單宗宗主！" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/30 focus:outline-none focus:border-gold text-sm" />
                  </div>
                ` : ""}
                <button type="submit" class="w-full py-3 rounded-xl bg-ink text-cream font-bold text-sm hover:bg-bamboo transition shadow-md flex items-center justify-center gap-2">
                  <span>${isLogin ? "踏入仙界大殿" : "領取被單，前往創角"}</span>
                  <i data-lucide="arrow-right" class="w-4 h-4"></i>
                </button>
              </form>

              <div class="mt-4 pt-4 border-t border-gold/20 text-center">
                <button onclick="quickDemoEnter()" class="text-xs font-bold text-bamboo hover:text-ink underline underline-offset-4">
                  ⚡ 懶得打字？點此直接以「示範宗主」進入創角體驗
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 2. 角色創建頁面
    function renderCreate() {
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const breeds = BREEDS[u.charId] || BREEDS.cat;
      const currBreed = getBreed(u.charId, u.breedId);
      const gear = UNIFIED_GEAR[u.charId] || UNIFIED_GEAR.cat;

      return `
        <div class="min-h-screen py-8 px-4 md:px-8 max-w-5xl mx-auto">
          <div class="text-center mb-6">
            <span class="text-xs font-bold tracking-widest text-gold uppercase">Step 1・重塑仙骨</span>
            <h1 class="font-xianxia text-3xl font-bold text-ink mt-1">選擇你的修仙法相</h1>
            <p class="text-sm text-charcoal/70 mt-1">僅有「喵喵大王」與「熱血小汪」兩大流派，挑選你的品種，踏上成為被單宗宗主之路！</p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <!-- Left: Live Character Preview -->
            <div class="lg:col-span-5 xianxia-card gold-border-glow rounded-2xl p-6 flex flex-col items-center text-center justify-center">
              <div class="mb-4 animate-float">
                ${renderCharacterAvatar(u.charId, currBreed.id, "w-44 h-44", "rounded-3xl")}
              </div>
              <h2 class="font-xianxia text-2xl font-bold text-ink">${escapeHtml(u.daoTitle || "被單真君")}</h2>
              <div class="text-xs font-bold text-bamboo mt-0.5">${char.name}（${currBreed.name}）・${escapeHtml(u.charName || "糰子")}</div>
              <div class="mt-3 p-3 rounded-xl bg-beige/80 text-xs text-charcoal/80 leading-relaxed w-full">
                ${char.slogan}
              </div>
              <div class="mt-3 px-3 py-2 rounded-xl bg-jade/60 border border-bamboo/25 text-xs text-ink font-medium w-full">
                <div>統一宗門配件：${gear.icon} <b>${gear.name}</b></div>
                <div class="text-[11px] text-charcoal/70 mt-0.5">${gear.desc}</div>
              </div>
            </div>

            <!-- Right: Customization Controls -->
            <div class="lg:col-span-7 xianxia-card rounded-2xl p-6 space-y-5">
              <!-- Choose ONLY Cat or Dog -->
              <div>
                <label class="block text-xs font-bold text-ink mb-2">1. 選擇修仙角色（二選一）</label>
                <div class="grid grid-cols-2 gap-3">
                  ${Object.values(CHARACTERS).map(c => `
                    <button type="button" onclick="selectChar('${c.id}')" class="p-3 rounded-xl border text-left transition flex items-center gap-3 ${u.charId === c.id ? "bg-jade border-bamboo ring-2 ring-bamboo/40" : "bg-cream border-gold/25 hover:bg-beige"}">
                      <img src="${c.img}" class="w-12 h-12 rounded-xl object-cover border border-gold/40 shrink-0" />
                      <div>
                        <div class="font-bold text-sm text-ink">${c.name}</div>
                        <div class="text-[11px] text-charcoal/70">${c.style}</div>
                      </div>
                    </button>
                  `).join("")}
                </div>
              </div>

              <!-- Choose Breed -->
              <div>
                <label class="block text-xs font-bold text-ink mb-2">2. 選擇${char.name}品種（配件統一為${gear.icon} ${gear.name}）</label>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  ${breeds.map(b => `
                    <button type="button" onclick="selectBreed('${b.id}')" class="p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${currBreed.id === b.id ? "bg-ink text-cream border-ink shadow" : "bg-cream text-ink border-gold/30 hover:bg-beige"}">
                      <span class="w-4 h-4 rounded-full border border-gold/60 shrink-0" style="background:${b.swatch}"></span>
                      <div class="min-w-0">
                        <div class="text-xs font-bold truncate">${b.name}</div>
                        <div class="text-[10px] opacity-75 truncate">${b.desc}</div>
                      </div>
                    </button>
                  `).join("")}
                </div>
              </div>

              <!-- Name & Dao Title -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-ink mb-1">3. 角色暱稱</label>
                  <input id="inputCharName" type="text" value="${escapeHtml(u.charName)}" oninput="updateUserField('charName', this.value)" class="w-full px-3.5 py-2 rounded-xl bg-cream border border-bamboo/30 focus:outline-none focus:border-gold text-sm" />
                </div>
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <label class="text-xs font-bold text-ink">4. 仙界道號</label>
                    <button type="button" onclick="randomizeDaoTitle()" class="text-[11px] text-bamboo font-bold hover:underline">🎲 隨機賜號</button>
                  </div>
                  <input id="inputDaoTitle" type="text" value="${escapeHtml(u.daoTitle)}" oninput="updateUserField('daoTitle', this.value)" class="w-full px-3.5 py-2 rounded-xl bg-cream border border-bamboo/30 focus:outline-none focus:border-gold text-sm" />
                </div>
              </div>

              <!-- Companion Pet -->
              <div>
                <label class="block text-xs font-bold text-ink mb-2">5. 挑選初階靈寵夥伴</label>
                <div class="grid grid-cols-3 gap-2.5">
                  ${PETS.map(p => `
                    <button type="button" onclick="selectPet('${p.id}')" class="p-2.5 rounded-xl border text-center transition flex flex-col items-center ${u.petId === p.id ? "bg-jade border-bamboo ring-2 ring-bamboo/30" : "bg-cream border-gold/25 hover:bg-beige"}">
                      <div class="scale-75 -my-2">${p.svg}</div>
                      <div class="text-xs font-bold text-ink mt-1">${p.species}</div>
                    </button>
                  `).join("")}
                </div>
              </div>

              <button type="button" onclick="confirmCharacter()" class="w-full py-3.5 rounded-xl bg-ink text-cream font-bold text-sm hover:bg-bamboo transition shadow-md">
                ✨ 確認法相，朝「被單宗宗主」之路邁進
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 3. 仙界大殿（主首頁）
    function renderHall() {
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const currBreed = getBreed(u.charId, u.breedId);
      const realm = getCurrentRealm();
      const nextRealm = REALMS[u.realmIndex + 1];
      const pct = nextRealm ? Math.min(100, Math.round(((u.xp - realm.minXp) / (realm.maxXp - realm.minXp)) * 100)) : 100;
      const readyBreak = canBreakthrough();
      const masteredCount = Object.values(state.mastery).filter(v => v === "familiar").length;
      const demonCount = getHeartDemonWords().length;
      const pet = PETS.find(p => p.id === u.petId) || PETS[0];

      const quests = [
        {
          id: "study",
          title: "今日翻卡修煉 5 個單字",
          progress: Math.min(5, state.quests.studyCount),
          target: 5,
          reward: 40,
          claimed: state.quests.studyClaimed
        },
        {
          id: "trial",
          title: "在心魔試煉中擊敗 1 次心魔",
          progress: Math.min(1, state.quests.trialWins),
          target: 1,
          reward: 60,
          claimed: state.quests.trialClaimed
        },
        {
          id: "custom",
          title: "在自創功法新增 1 個個人單字",
          progress: Math.min(1, state.quests.customAdded),
          target: 1,
          reward: 30,
          claimed: state.quests.customClaimed
        }
      ];

      return `
        <div class="space-y-6">
          <!-- Top Cultivation Hero Card -->
          <div class="xianxia-card gold-border-glow rounded-2xl p-6 relative overflow-hidden">
            <div class="flex flex-col md:flex-row gap-6 items-center justify-between">
              <div class="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                <button onclick="pokeMascot()" class="relative group shrink-0" title="點擊與夥伴互動">
                  ${renderCharacterAvatar(u.charId, u.breedId, "w-28 h-28 group-hover:scale-105 transition", "rounded-2xl")}
                  <span class="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-ink text-gold-light text-[10px] font-bold whitespace-nowrap">點我互動</span>
                </button>
                <div>
                  <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                    <span class="px-3 py-0.5 rounded-full bg-jade text-ink text-xs font-bold border border-bamboo/30">${realm.badge} ${realm.name}</span>
                    <span class="text-xs text-bronze font-medium">${realm.title}</span>
                  </div>
                  <h1 class="font-xianxia text-2xl md:text-3xl font-bold text-ink">${escapeHtml(u.daoTitle)}・${escapeHtml(u.charName)}</h1>
                  <p class="text-xs text-charcoal/75 mt-1">${state.mascotReply || char.slogan}</p>
                </div>
              </div>

              <div class="w-full md:w-72 bg-beige/90 rounded-2xl p-4 border border-gold/30">
                <div class="flex items-center justify-between text-xs font-bold text-ink mb-1.5">
                  <span>靈氣修為進度</span>
                  <span class="text-bamboo">${u.xp} / ${nextRealm ? realm.maxXp : "圓滿"} XP</span>
                </div>
                <div class="w-full h-3 rounded-full bg-cream overflow-hidden border border-bamboo/25">
                  <div class="h-full bg-gradient-to-r from-bamboo to-gold transition-all duration-500" style="width:${pct}%"></div>
                </div>
                <div class="mt-3 flex items-center justify-between">
                  <span class="text-[11px] text-charcoal/70">${nextRealm ? `距離【${nextRealm.name}】還差 ${Math.max(0, realm.maxXp - u.xp)} 修為` : "已登峰造極！"}</span>
                  ${readyBreak ? `<button onclick="triggerBreakthrough()" class="px-3 py-1.5 rounded-lg bg-gold text-ink-deep text-xs font-bold shadow hover:bg-gold-light animate-pulse">⚡ 突破境界</button>` : ""}
                </div>
              </div>
            </div>
          </div>

          <!-- Realm Roadmap Strip -->
          <div class="xianxia-card rounded-2xl p-4 overflow-x-auto">
            <div class="text-xs font-bold text-ink mb-3 flex items-center justify-between">
              <span>🏔️ 修仙境界階梯（萬語天書修行路）</span>
              <span class="text-charcoal/60 font-normal">累積修為即可突破</span>
            </div>
            <div class="flex items-center gap-2 min-w-max">
              ${REALMS.map((r, i) => {
                const passed = i < u.realmIndex;
                const current = i === u.realmIndex;
                return `
                  <div class="flex items-center gap-2">
                    <div class="px-3 py-2 rounded-xl border text-center min-w-[84px] ${current ? "bg-ink text-cream border-gold shadow" : passed ? "bg-jade text-ink border-bamboo/40" : "bg-cream text-charcoal/50 border-gold/20"}">
                      <div class="text-base">${r.badge}</div>
                      <div class="text-xs font-bold mt-0.5">${r.name}</div>
                    </div>
                    ${i < REALMS.length - 1 ? `<span class="text-gold/60 text-xs">→</span>` : ""}
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Grid: Daily Quests + Recent Deck & Quick Portals -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <!-- Today's Cultivation Quests -->
            <div class="lg:col-span-6 xianxia-card rounded-2xl p-5">
              <h2 class="font-xianxia text-lg font-bold text-ink mb-3 flex items-center gap-2">
                <i data-lucide="scroll" class="w-5 h-5 text-bamboo"></i> 今日修煉任務
              </h2>
              <div class="space-y-3">
                ${quests.map(q => {
                  const done = q.progress >= q.target;
                  return `
                    <div class="p-3.5 rounded-xl bg-beige/70 border border-gold/25 flex items-center justify-between gap-3">
                      <div>
                        <div class="text-sm font-bold text-ink">${q.title}</div>
                        <div class="text-xs text-charcoal/70 mt-0.5">進度：${q.progress} / ${q.target} ・ 獎勵 +${q.reward} 修為</div>
                      </div>
                      ${q.claimed
                        ? `<span class="px-3 py-1 rounded-lg bg-jade text-bamboo text-xs font-bold">已領取</span>`
                        : done
                          ? `<button onclick="claimQuest('${q.id}', ${q.reward})" class="px-3 py-1.5 rounded-lg bg-gold text-ink-deep text-xs font-bold hover:bg-gold-light transition">領取修為</button>`
                          : `<span class="px-3 py-1 rounded-lg bg-cream text-charcoal/50 text-xs border border-gold/20">修煉中</span>`
                      }
                    </div>
                  `;
                }).join("")}
              </div>
            </div>

            <!-- Recent Deck & Quick Portals -->
            <div class="lg:col-span-6 space-y-4">
              <div class="xianxia-card rounded-2xl p-5">
                <div class="flex items-center justify-between mb-2">
                  <h2 class="font-xianxia text-lg font-bold text-ink">📖 最近修煉卷軸</h2>
                  <span class="text-xs text-bamboo font-bold">已掌握 ${masteredCount} / ${TOEIC_WORDS.length} 字</span>
                </div>
                <div class="p-4 rounded-xl bg-jade/60 border border-bamboo/30 flex items-center justify-between gap-3">
                  <div>
                    <div class="text-sm font-bold text-ink">${escapeHtml(state.recentDeck.title)}</div>
                    <div class="text-xs text-charcoal/70 mt-0.5">繼續翻卡積累修為，早日成為被單宗宗主</div>
                  </div>
                  <button onclick="startStudyDeck('${state.recentDeck.type}', '${state.recentDeck.id}', '${escapeJs(state.recentDeck.title)}')" class="px-4 py-2 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition shrink-0">
                    繼續修煉
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <button onclick="navigate('library')" class="xianxia-card rounded-2xl p-4 text-left hover:border-bamboo transition group">
                  <div class="text-2xl mb-1">📚</div>
                  <div class="font-bold text-sm text-ink group-hover:text-bamboo">藏經閣題庫</div>
                  <div class="text-xs text-charcoal/65 mt-0.5">241 個多益職場單字</div>
                </button>
                <button onclick="navigate('trial')" class="xianxia-card rounded-2xl p-4 text-left hover:border-plum transition group">
                  <div class="text-2xl mb-1">⚔️</div>
                  <div class="font-bold text-sm text-ink group-hover:text-plum">心魔試煉 (${demonCount})</div>
                  <div class="text-xs text-charcoal/65 mt-0.5">挑戰忘字心魔 Boss</div>
                </button>
                <button onclick="navigate('custom')" class="xianxia-card rounded-2xl p-4 text-left hover:border-gold transition group">
                  <div class="text-2xl mb-1">✍️</div>
                  <div class="font-bold text-sm text-ink group-hover:text-bronze">自創功法</div>
                  <div class="text-xs text-charcoal/65 mt-0.5">建立個人單字秘笈</div>
                </button>
                <button onclick="navigate('cave')" class="xianxia-card rounded-2xl p-4 text-left hover:border-bamboo transition group">
                  <div class="text-2xl mb-1">🐢</div>
                  <div class="font-bold text-sm text-ink group-hover:text-bamboo">靈寵洞府</div>
                  <div class="text-xs text-charcoal/65 mt-0.5">${pet.name} 等著你</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 4. 藏經閣
    function renderLibrary() {
      const topics = getTopicsSummary();
      const q = state.libraryFilter.search.trim().toLowerCase();
      const lv = state.libraryFilter.level;

      const filteredTopics = topics.filter(t => {
        if (lv !== "all" && !t.level.includes(lv)) return false;
        if (!q) return true;
        if (t.name.toLowerCase().includes(q)) return true;
        return t.words.some(w => w.word.toLowerCase().includes(q) || w.zh.includes(q));
      });

      const levels = [
        { key: "all", label: "全部秘笈 (256字)" },
        { key: "600分", label: "600分・煉氣入門" },
        { key: "800分", label: "800分・築基金丹" },
        { key: "900分", label: "900分・進階宗師" },
        { key: "片語秘笈", label: "📘 片語秘笈 (15片語)" }
      ];

      return `
        <div class="space-y-5">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 class="font-xianxia text-2xl md:text-3xl font-bold text-ink">藏經閣・多益《萬語天書》</h1>
              <p class="text-sm text-charcoal/70 mt-1">收錄 19 大職場主題、共 241 個精選多益單字（含詞性、美式音標與雙語例句）。</p>
            </div>
            <div class="relative w-full md:w-72">
              <i data-lucide="search" class="w-4 h-4 text-charcoal/50 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input type="text" value="${escapeHtml(state.libraryFilter.search)}" oninput="setLibrarySearch(this.value)" placeholder="搜尋單字、中文或主題..." class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cream border border-bamboo/30 focus:outline-none focus:border-gold text-sm" />
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            ${levels.map(l => `
              <button onclick="setLibraryLevel('${l.key}')" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition ${lv === l.key ? "bg-ink text-cream shadow" : "bg-beige text-ink hover:bg-parchment"}">${l.label}</button>
            `).join("")}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${filteredTopics.map(t => {
              const mastered = t.words.filter(w => state.mastery[w.id] === "familiar").length;
              const pct = Math.round((mastered / t.words.length) * 100);
              const isExp = state.libraryFilter.expandedTopicId === t.id;
              const matchingWords = q ? t.words.filter(w => w.word.toLowerCase().includes(q) || w.zh.includes(q) || t.name.includes(q)) : t.words;

              return `
                <div class="xianxia-card rounded-2xl p-5 flex flex-col justify-between ${isExp ? "md:col-span-2 ring-2 ring-bamboo/30" : ""}">
                  <div>
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-jade text-ink">${t.level}</span>
                        <h3 class="font-xianxia text-lg font-bold text-ink mt-1.5">${t.id <= 15 ? `${t.id}. ` : ""}${t.name}</h3>
                      </div>
                      <span class="text-xs font-bold text-bamboo">${t.words.length} 字</span>
                    </div>

                    <div class="mt-3">
                      <div class="flex justify-between text-[11px] text-charcoal/70 mb-1">
                        <span>修煉進度</span>
                        <span>${mastered} / ${t.words.length} (${pct}%)</span>
                      </div>
                      <div class="h-2 rounded-full bg-beige overflow-hidden">
                        <div class="h-full bg-bamboo transition-all" style="width:${pct}%"></div>
                      </div>
                    </div>
                  </div>

                  <div class="mt-4 flex gap-2">
                    <button onclick="startStudyDeck('topic', ${t.id}, '${escapeJs(t.name)}')" class="flex-1 py-2 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition">開始修煉</button>
                    <button onclick="toggleExpandTopic(${t.id})" class="px-3.5 py-2 rounded-xl bg-beige text-ink text-xs font-bold hover:bg-parchment transition">
                      ${isExp ? "收合單字" : "查看單字"}
                    </button>
                  </div>

                  ${isExp ? `
                    <div class="mt-4 pt-4 border-t border-gold/25 max-h-80 overflow-y-auto space-y-2">
                      ${matchingWords.map(w => `
                        <div class="p-3 rounded-xl bg-cream border border-gold/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div class="flex items-center gap-2 flex-wrap">
                              <span class="font-bold text-ink text-base">${escapeHtml(w.word)}</span>
                              <span class="text-xs text-bamboo font-medium">${escapeHtml(w.pos)}</span>
                              <span class="text-xs text-charcoal/60">${escapeHtml(w.ipa)}</span>
                              <button onclick="speakText('${escapeJs(w.word)}')" class="p-1 rounded-full bg-jade/60 hover:bg-jade text-ink" title="發音">
                                <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
                              </button>
                            </div>
                            <div class="text-xs text-charcoal/85 mt-0.5">${escapeHtml(w.zh)}</div>
                          </div>
                          <div class="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                            <button onclick="setLibraryWordStatus('${w.id}', 'familiar')" title="會（熟悉）" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${state.mastery[w.id] === "familiar" ? "bg-bamboo text-cream border-ink shadow-sm" : "bg-cream text-bamboo border-bamboo/30 hover:bg-jade"}">✓ 會</button>
                            <button onclick="setLibraryWordStatus('${w.id}', 'unfamiliar')" title="還不太熟" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${state.mastery[w.id] === "unfamiliar" ? "bg-bronze text-cream border-bronze shadow-sm" : "bg-cream text-bronze border-bronze/35 hover:bg-beige"}">△ 不太熟</button>
                            <button onclick="setLibraryWordStatus('${w.id}', 'unknown')" title="不會" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${state.mastery[w.id] === "unknown" ? "bg-plum text-cream border-plum shadow-sm" : "bg-cream text-plum border-plum/30 hover:bg-plum/10"}">✕ 不會</button>
                          </div>
                        </div>
                      `).join("")}
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // 5. 自創功法（含公開／不公開設定與邀請碼分享／匯入）
    function renderCustom() {
      const books = state.customBooks;
      const activeBook = books.find(b => b.id === state.selectedCustomBookId) || books[0];
      const editingWord = activeBook ? activeBook.words.find(w => w.id === state.editingWordId) : null;

      return `
        <div class="space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="font-xianxia text-2xl md:text-3xl font-bold text-ink">自創功法・個人單字秘笈</h1>
              <p class="text-sm text-charcoal/70 mt-1">設定功法為「公開」或「不公開」，產生邀請碼分享給道友，或輸入別人的邀請碼直接修煉！<span class="block text-xs text-bronze font-bold mt-1">💡 貼心小提醒：有更改功法內容的話，記得要重新產生並傳送邀請碼給好道友喔！</span></p>
            </div>
            <div class="flex flex-wrap gap-2 self-start">
              <button onclick="promptImportSheet()" class="px-4 py-2.5 rounded-xl bg-jade/80 text-ink border border-bamboo/35 text-xs font-bold hover:bg-jade transition flex items-center gap-1.5">
                <i data-lucide="table" class="w-4 h-4 text-bamboo"></i> 匯入試算表/Excel
              </button>
              <button onclick="promptImportCode()" class="px-4 py-2.5 rounded-xl bg-beige text-ink border border-gold/40 text-xs font-bold hover:bg-parchment transition flex items-center gap-1.5">
                <i data-lucide="download" class="w-4 h-4 text-bamboo"></i> 輸入邀請碼匯入
              </button>
              <button onclick="promptNewBook()" class="px-4 py-2.5 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition shadow flex items-center gap-1.5">
                <i data-lucide="plus" class="w-4 h-4"></i> 創立新功法
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- Left: Books List -->
            <div class="lg:col-span-4 space-y-3">
              ${books.map(b => {
                const isSel = activeBook && b.id === activeBook.id;
                const isPub = b.isPublic !== false;
                return `
                  <div onclick="selectCustomBook('${b.id}')" class="cursor-pointer p-4 rounded-2xl border transition ${isSel ? "xianxia-card gold-border-glow ring-2 ring-bamboo/30" : "bg-beige/70 border-gold/20 hover:bg-beige"}">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-xianxia font-bold text-base text-ink truncate">${escapeHtml(b.name)}</span>
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isPub ? "bg-jade text-ink" : "bg-parchment text-bronze"}">${isPub ? "🌐 公開" : "🔒 不公開"}</span>
                        </div>
                        <div class="text-xs text-charcoal/70 mt-0.5 truncate">${escapeHtml(b.desc || "個人修煉功法")}</div>
                      </div>
                      <span class="px-2 py-0.5 rounded-full bg-jade text-ink text-xs font-bold shrink-0">${b.words.length} 字</span>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            <!-- Right: Selected Book Manager -->
            <div class="lg:col-span-8 xianxia-card rounded-2xl p-5 space-y-5">
              ${activeBook ? `
                <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gold/25">
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <h2 class="font-xianxia text-xl font-bold text-ink">${escapeHtml(activeBook.name)}</h2>
                      <button onclick="toggleBookVisibility('${activeBook.id}')" class="px-2.5 py-1 rounded-full text-xs font-bold border transition ${activeBook.isPublic !== false ? "bg-jade text-ink border-bamboo/40" : "bg-beige text-bronze border-gold/40"}" title="點擊切換公開或私密">
                        ${activeBook.isPublic !== false ? "🌐 公開（點擊改為不公開）" : "🔒 不公開（點擊改為公開）"}
                      </button>
                    </div>
                    <p class="text-xs text-charcoal/65 mt-1">${activeBook.words.length} 個收錄單字${activeBook.author ? ` ・ 創始人：${escapeHtml(activeBook.author)}` : ""}</p>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button onclick="startStudyDeck('custom', '${activeBook.id}', '${escapeJs(activeBook.name)}')" class="px-3.5 py-2 rounded-xl bg-bamboo text-cream text-xs font-bold hover:bg-ink transition">▶ 修煉此功法</button>
                    <button onclick="shareBookCode('${activeBook.id}')" class="px-3 py-2 rounded-xl bg-gold/20 text-ink border border-gold/40 text-xs font-bold hover:bg-gold/35 transition">🔗 產生邀請碼</button>
                    <button onclick="promptRenameBook('${activeBook.id}')" class="px-3 py-2 rounded-xl bg-beige text-ink text-xs font-bold hover:bg-parchment transition">重新命名</button>
                    ${books.length > 1 ? `<button onclick="deleteCustomBook('${activeBook.id}')" class="px-3 py-2 rounded-xl bg-plum/15 text-plum text-xs font-bold hover:bg-plum hover:text-cream transition">刪除</button>` : ""}
                  </div>
                </div>

                <!-- Add / Edit Word Form -->
                <form onsubmit="handleSaveCustomWord(event, '${activeBook.id}')" class="p-4 rounded-xl bg-beige/70 border border-gold/25 space-y-3">
                  <div class="text-xs font-bold text-ink">${editingWord ? "✏️ 編輯單字" : "➕ 新增單字到「" + escapeHtml(activeBook.name) + "」"}</div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input id="cwWord" type="text" required placeholder="英文單字 (如 resilient)" value="${editingWord ? escapeHtml(editingWord.word) : ""}" class="px-3 py-2 rounded-lg bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
                    <input id="cwPos" type="text" placeholder="詞性 (如 adj.)" value="${editingWord ? escapeHtml(editingWord.pos) : "n."}" class="px-3 py-2 rounded-lg bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
                    <input id="cwZh" type="text" required placeholder="中文解釋" value="${editingWord ? escapeHtml(editingWord.zh) : ""}" class="px-3 py-2 rounded-lg bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input id="cwExEn" type="text" placeholder="英文例句（選填）" value="${editingWord ? escapeHtml(editingWord.exEn || "") : ""}" class="px-3 py-2 rounded-lg bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
                    <input id="cwExZh" type="text" placeholder="例句翻譯（選填）" value="${editingWord ? escapeHtml(editingWord.exZh || "") : ""}" class="px-3 py-2 rounded-lg bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
                  </div>
                  <div class="flex gap-2">
                    <button type="submit" class="px-4 py-2 rounded-lg bg-ink text-cream text-xs font-bold hover:bg-bamboo transition">${editingWord ? "儲存修改" : "收入功法 (+10 修為)"}</button>
                    ${editingWord ? `<button type="button" onclick="cancelEditWord()" class="px-4 py-2 rounded-lg bg-cream text-ink text-xs font-bold border border-gold/30">取消編輯</button>` : ""}
                  </div>
                </form>

                <!-- Words List -->
                <div class="space-y-2">
                  ${activeBook.words.length === 0 ? `<div class="text-center py-8 text-sm text-charcoal/60">此功法尚無單字，請在上方新增第一個單字吧！</div>` : ""}
                  ${activeBook.words.map(w => `
                    <div class="p-3.5 rounded-xl bg-cream border border-gold/20 flex items-center justify-between gap-3">
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="font-bold text-ink">${escapeHtml(w.word)}</span>
                          <span class="text-xs text-bamboo">${escapeHtml(w.pos)}</span>
                          <button onclick="speakText('${escapeJs(w.word)}')" class="p-1 rounded-full bg-jade/60 hover:bg-jade text-ink"><i data-lucide="volume-2" class="w-3.5 h-3.5"></i></button>
                        </div>
                        <div class="text-xs text-charcoal/80 mt-0.5">${escapeHtml(w.zh)}</div>
                      </div>
                      <div class="flex gap-1.5 shrink-0">
                        <button onclick="editCustomWord('${w.id}')" class="px-2.5 py-1 rounded-lg bg-beige text-ink text-xs font-bold hover:bg-parchment">編輯</button>
                        <button onclick="deleteCustomWord('${activeBook.id}', '${w.id}')" class="px-2.5 py-1 rounded-lg bg-plum/15 text-plum text-xs font-bold hover:bg-plum hover:text-cream">刪除</button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              ` : ""}
            </div>
          </div>
        </div>
      `;
    }

    // 6. 單字修煉頁面（翻卡、拼單字、配對、聽力四模式）
    function renderStudy() {
      const s = state.studySession;
      const words = getDeckWords(s.deckType, s.deckId);
      const curr = words[s.index] || words[0];
      const topics = getTopicsSummary();
      const mode = s.mode || "flashcard";

      if (!curr) {
        return `<div class="xianxia-card rounded-2xl p-8 text-center">此卷軸暫無單字，請前往藏經閣或自創功法挑選。</div>`;
      }

      const pct = Math.round(((s.index + 1) / words.length) * 100);
      const currStatus = state.mastery[curr.id];
      const modes = [
        { id: "flashcard", label: "🃏 翻卡模式" },
        { id: "spelling", label: "⌨️ 拼單字模式" },
        { id: "matching", label: "🧩 配對模式" },
        { id: "listening", label: "🎧 聽力模式" }
      ];

      let modeBody = "";
      if (mode === "flashcard") {
        modeBody = `
          <div class="perspective-1000">
            <div onclick="flipStudyCard()" class="flip-inner cursor-pointer ${s.flipped ? "is-flipped" : ""}">
              <div class="flip-face xianxia-card gold-border-glow rounded-3xl p-8 flex flex-col items-center justify-center text-center">
                <div class="flex items-center gap-2 mb-4">
                  <span class="px-3 py-1 rounded-full bg-jade text-ink text-xs font-bold">${escapeHtml(curr.pos)}</span>
                  ${currStatus ? `<span class="px-3 py-1 rounded-full bg-beige text-bronze text-xs font-bold">${currStatus === "familiar" ? "✓ 會" : currStatus === "unfamiliar" ? "△ 還不太熟" : "✕ 不會"}</span>` : ""}
                </div>
                <div class="text-4xl md:text-5xl font-bold text-ink tracking-tight mb-3">${escapeHtml(curr.word)}</div>
                <div class="text-base text-charcoal/65 font-mono mb-6">${escapeHtml(curr.ipa || "")}</div>
                <button type="button" onclick="event.stopPropagation(); speakText('${escapeJs(curr.word)}')" class="px-5 py-2.5 rounded-full bg-beige hover:bg-jade text-ink text-xs font-bold border border-bamboo/30 flex items-center gap-2 transition">
                  <i data-lucide="volume-2" class="w-4 h-4 text-bamboo"></i> 聆聽發音
                </button>
                <div class="mt-6 text-xs text-charcoal/45">👆 點擊卡片任意處翻面</div>
              </div>

              <div class="flip-face flip-back xianxia-card gold-border-glow rounded-3xl p-8 flex flex-col justify-between">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span class="text-xs font-bold text-bamboo">${escapeHtml(curr.word)} (${escapeHtml(curr.pos)})</span>
                    <h2 class="font-xianxia text-2xl md:text-3xl font-bold text-ink mt-1">${escapeHtml(curr.zh)}</h2>
                  </div>
                  <button type="button" onclick="event.stopPropagation(); speakText('${escapeJs(curr.word)}')" class="p-2.5 rounded-full bg-beige hover:bg-jade text-ink shrink-0">
                    <i data-lucide="volume-2" class="w-4 h-4"></i>
                  </button>
                </div>
                <div class="my-4 p-4 rounded-2xl bg-beige/70 border border-gold/25 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-bold text-bronze">職場例句</span>
                    ${curr.exEn ? `<button type="button" onclick="event.stopPropagation(); speakText('${escapeJs(curr.exEn)}')" class="text-[11px] font-bold text-bamboo hover:underline flex items-center gap-1"><i data-lucide="volume-2" class="w-3 h-3"></i> 唸例句</button>` : ""}
                  </div>
                  <p class="text-sm md:text-base text-ink font-medium leading-relaxed">${escapeHtml(curr.exEn || "（此為自創功法單字，尚無例句）")}</p>
                  <p class="text-xs text-charcoal/75">${escapeHtml(curr.exZh || "")}</p>
                </div>
                <div class="text-center text-xs text-charcoal/45">👆 點擊卡片可翻回正面</div>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <button onclick="markStudyWord('${curr.id}', 'familiar')" class="py-3.5 px-3 rounded-2xl bg-bamboo text-cream font-bold text-sm hover:bg-ink transition shadow flex flex-col items-center">
              <span>✓ 會（熟悉）</span>
              <span class="text-[11px] opacity-85 font-normal">+15 修為</span>
            </button>
            <button onclick="markStudyWord('${curr.id}', 'unfamiliar')" class="py-3.5 px-3 rounded-2xl bg-bronze text-cream font-bold text-sm hover:opacity-90 transition shadow flex flex-col items-center">
              <span>△ 還不太熟</span>
              <span class="text-[11px] opacity-85 font-normal">+8 修為・入心魔</span>
            </button>
            <button onclick="markStudyWord('${curr.id}', 'unknown')" class="py-3.5 px-3 rounded-2xl bg-plum text-cream font-bold text-sm hover:opacity-90 transition shadow flex flex-col items-center">
              <span>✕ 不會</span>
              <span class="text-[11px] opacity-85 font-normal">+5 修為・入心魔</span>
            </button>
          </div>
        `;
      } else if (mode === "spelling") {
        const maskedEx = curr.exEn ? curr.exEn.split(curr.word).join("______").split(curr.word.charAt(0).toUpperCase() + curr.word.slice(1)).join("______") : "";
        const firstLetterHint = curr.word.slice(0, 1) + " " + "_ ".repeat(Math.max(1, curr.word.length - 1));
        modeBody = `
          <div class="xianxia-card gold-border-glow rounded-3xl p-6 md:p-8 text-center space-y-5">
            <div class="flex items-center justify-center gap-2">
              <span class="px-3 py-1 rounded-full bg-jade text-ink text-xs font-bold">${escapeHtml(curr.pos)}</span>
              <span class="text-xs text-charcoal/60">請拼出對應的英文單字（共 ${curr.word.length} 字母）</span>
            </div>
            <h2 class="font-xianxia text-2xl md:text-3xl font-bold text-ink">${escapeHtml(curr.zh)}</h2>
        const maskedEx = curr.exEn ? curr.exEn.split(curr.word).join("______").split(curr.word.charAt(0).toUpperCase() + curr.word.slice(1)).join("______") : "";

            <div class="flex items-center justify-center gap-2">
              <button type="button" onclick="speakText('${escapeJs(curr.word)}')" class="px-4 py-2 rounded-full bg-beige hover:bg-jade text-ink text-xs font-bold border border-bamboo/30 flex items-center gap-1.5">
                <i data-lucide="volume-2" class="w-4 h-4 text-bamboo"></i> 聽發音提示
              </button>
              <button type="button" onclick="toggleSpellHint()" class="px-4 py-2 rounded-full bg-beige hover:bg-parchment text-ink text-xs font-bold border border-gold/30">
                💡 顯示字首提示
              </button>
            </div>
            ${s.spellHint ? `<div class="font-mono text-sm font-bold text-bamboo tracking-widest">${escapeHtml(firstLetterHint)}</div>` : ""}

            <form onsubmit="submitSpelling(event)" class="max-w-md mx-auto space-y-3">
              <input id="spellInputBox" type="text" autocomplete="off" ${s.spellResult ? "disabled" : ""} value="${escapeHtml(s.spellInput || "")}" oninput="updateSpellInput(this.value)" placeholder="在此輸入英文單字..." class="w-full px-4 py-3 rounded-2xl bg-cream border-2 border-bamboo/40 focus:outline-none focus:border-gold text-center text-lg font-bold tracking-wide text-ink" />
              ${!s.spellResult ? `
                <button type="submit" class="w-full py-3 rounded-2xl bg-ink text-cream font-bold text-sm hover:bg-bamboo transition shadow">送出檢驗</button>
              ` : `
                <div class="p-3.5 rounded-2xl text-sm font-bold ${s.spellResult === "correct" ? "bg-jade text-ink" : "bg-plum/15 text-plum"}">
                  ${s.spellResult === "correct" ? `✨ 拼寫完全正確！「${escapeHtml(curr.word)}」(+15 修為)` : `😵 差一點！正確拼法是「${escapeHtml(curr.word)}」（已收入心魔名單）`}
                </div>
                <button type="button" onclick="nextStudyWord()" class="w-full py-3 rounded-2xl bg-ink text-cream font-bold text-sm hover:bg-bamboo transition">下一個單字 →</button>
              `}
            </form>
          </div>
        `;
      } else if (mode === "matching") {
        if (!s.matchBatch) initMatchBatch();
        const mb = s.matchBatch;
        const allDone = mb.matchedIds.length === mb.pairs.length;
        modeBody = `
          <div class="xianxia-card gold-border-glow rounded-3xl p-6 space-y-4">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 class="font-xianxia text-lg font-bold text-ink">🧩 靈犀連連看：左右點擊配對</h2>
                <p class="text-xs text-charcoal/70">已配對 ${mb.matchedIds.length} / ${mb.pairs.length} 組 ・ 全部配對完成 +30 修為！</p>
              </div>
              <button onclick="resetMatchBatch()" class="px-3.5 py-1.5 rounded-xl bg-beige text-ink text-xs font-bold hover:bg-parchment">🔄 換一組單字</button>
            </div>

            <div class="grid grid-cols-2 gap-3 sm:gap-4">
              <!-- Left: English -->
              <div class="space-y-2.5">
                ${mb.leftOrder.map(item => {
                  const isMatched = mb.matchedIds.includes(String(item.id));
                  const isSel = String(mb.selLeft) === String(item.id);
                  return `
                    <button onclick="pickMatchSide('left', '${item.id}')" ${isMatched ? "disabled" : ""} class="w-full p-3.5 rounded-2xl border text-sm font-bold text-left transition ${isMatched ? "bg-jade/70 border-bamboo text-bamboo opacity-65" : isSel ? "bg-ink text-cream border-gold shadow-md" : "bg-cream border-gold/30 text-ink hover:bg-beige"}">
                      ${escapeHtml(item.word)} <span class="text-[11px] font-normal opacity-70">${escapeHtml(item.pos)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
              <!-- Right: Chinese -->
              <div class="space-y-2.5">
                ${mb.rightOrder.map(item => {
                  const isMatched = mb.matchedIds.includes(String(item.id));
                  const isSel = String(mb.selRight) === String(item.id);
                  return `
                    <button onclick="pickMatchSide('right', '${item.id}')" ${isMatched ? "disabled" : ""} class="w-full p-3.5 rounded-2xl border text-xs sm:text-sm font-medium text-left transition ${isMatched ? "bg-jade/70 border-bamboo text-bamboo opacity-65" : isSel ? "bg-ink text-cream border-gold shadow-md" : "bg-cream border-gold/30 text-ink hover:bg-beige"}">
                      ${escapeHtml(item.zh)}
                    </button>
                  `;
                }).join("")}
              </div>
            </div>

            ${allDone ? `
              <div class="pt-3 text-center">
                <button onclick="resetMatchBatch()" class="px-6 py-2.5 rounded-xl bg-bamboo text-cream text-xs font-bold hover:bg-ink transition shadow">✨ 太厲害了！再來下一組</button>
              </div>
            ` : ""}
          </div>
        `;
      } else if (mode === "listening") {
        if (!s.listenOptions) initListenOptions();
        const opts = s.listenOptions;
        modeBody = `
          <div class="xianxia-card gold-border-glow rounded-3xl p-6 md:p-8 text-center space-y-5">
            <div class="text-xs font-bold text-bamboo">🎧 聽音辨字修煉（聆聽發音並選出正確的中文含義）</div>
            <div class="py-4">
              <button type="button" onclick="speakText('${escapeJs(curr.word)}')" class="mx-auto w-24 h-24 rounded-full bg-gradient-to-br from-bamboo to-ink text-cream shadow-xl border-4 border-gold/70 hover:scale-105 transition flex flex-col items-center justify-center gap-1">
                <i data-lucide="volume-2" class="w-8 h-8 text-gold-light"></i>
                <span class="text-[11px] font-bold">點擊播放</span>
              </button>
              <div class="text-xs text-charcoal/60 mt-2.5">詞性提示：${escapeHtml(curr.pos)} ${s.listenAnswered !== null ? `・ 正解單字：${escapeHtml(curr.word)} ${escapeHtml(curr.ipa || "")}` : ""}</div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              ${opts.map((opt, idx) => {
                let cls = "bg-cream border-gold/30 hover:bg-beige text-ink";
                if (s.listenAnswered !== null) {
                  if (opt === curr.zh) cls = "bg-bamboo text-cream border-ink font-bold";
                  else if (idx === s.listenAnswered) cls = "bg-plum text-cream border-plum";
                  else cls = "bg-cream/50 text-charcoal/45 border-gold/10";
                }
                return `
                  <button onclick="answerListen(${idx})" ${s.listenAnswered !== null ? "disabled" : ""} class="p-4 rounded-2xl border text-sm font-medium transition ${cls}">
                    ${escapeHtml(opt)}
                  </button>
                `;
              }).join("")}
            </div>

            ${s.listenAnswered !== null ? `
              <div class="pt-2">
                <button onclick="nextStudyWord()" class="px-6 py-2.5 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition">下一個單字 →</button>
              </div>
            ` : ""}
          </div>
        `;
      }

      return `
        <div class="max-w-3xl mx-auto space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="font-xianxia text-2xl font-bold text-ink">單字修煉・自由切換修煉法</h1>
              <p class="text-xs text-charcoal/70 mt-0.5">支援翻卡、拼字、配對、聽力四種模式，怎麼背都不膩！</p>
            </div>
            <select onchange="handleSwitchStudyDeck(this.value)" class="px-3.5 py-2 rounded-xl bg-cream border border-bamboo/35 text-xs font-bold text-ink focus:outline-none focus:border-gold">
              <optgroup label="藏經閣（多益主題）">
                ${topics.map(t => `<option value="topic:${t.id}" ${s.deckType === "topic" && Number(s.deckId) === t.id ? "selected" : ""}>${t.name} (${t.words.length}字)</option>`).join("")}
              </optgroup>
              <optgroup label="自創功法">
                ${state.customBooks.map(b => `<option value="custom:${b.id}" ${s.deckType === "custom" && s.deckId === b.id ? "selected" : ""}>${escapeHtml(b.name)} (${b.words.length}字)</option>`).join("")}
              </optgroup>
            </select>
          </div>

          <!-- Mode Tabs -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${modes.map(m => `
              <button onclick="switchStudyMode('${m.id}')" class="py-2.5 px-3 rounded-xl text-xs font-bold border transition ${mode === m.id ? "bg-ink text-cream border-gold shadow" : "bg-cream text-ink border-gold/30 hover:bg-beige"}">
                ${m.label}
              </button>
            `).join("")}
          </div>

          <!-- Progress Bar -->
          <div class="xianxia-card rounded-2xl p-4">
            <div class="flex items-center justify-between text-xs font-bold text-ink mb-2">
              <span>當前卷軸：${escapeHtml(s.deckTitle)}</span>
              <span>第 ${s.index + 1} / ${words.length} 字 ・ 本次已獲 +${s.sessionXp} 修為</span>
            </div>
            <div class="h-2.5 rounded-full bg-beige overflow-hidden">
              <div class="h-full bg-bamboo transition-all duration-300" style="width:${pct}%"></div>
            </div>
          </div>

          ${modeBody}
        </div>
      `;
    }

    // 7. 心魔試煉（PVE 秘境小怪與 Boss PK 系統）
    function renderTrial() {
      const demons = getHeartDemonWords();
      const t = state.trial;
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const currBreed = getBreed(u.charId, u.breedId);

      if (!t.active) {
        return `
          <div class="max-w-5xl mx-auto space-y-6">
            <div class="xianxia-card gold-border-glow rounded-2xl p-6">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span class="px-3 py-1 rounded-full bg-plum/15 text-plum text-xs font-bold">心魔試煉秘境・PVE 闖關</span>
                  <h1 class="font-xianxia text-2xl md:text-3xl font-bold text-ink mt-2">被單宗降魔錄：小怪 PK 戰</h1>
                  <p class="text-sm text-charcoal/75 mt-1">優先抽取你的「不熟悉／不會」心魔單字出題！答對由你的角色發動攻擊，答錯則會被小怪反擊扣血（共 3 顆心）。擊敗關卡怪物即可解鎖下一位 Boss！</p>
                </div>
                <div class="px-4 py-2.5 rounded-xl bg-beige border border-gold/30 text-xs font-bold text-ink shrink-0">
                  目前待淨化心魔字：${demons.length} 個
                </div>
              </div>
            </div>

            <!-- 4 Stages Monster Progression -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${MONSTERS.map((m) => {
                const unlocked = m.stage <= (t.unlockedStage || 0);
                const cleared = m.stage < (t.unlockedStage || 0);
                return `
                  <div class="xianxia-card rounded-2xl p-5 flex flex-col justify-between ${unlocked ? "border-gold/50" : "opacity-60"}">
                    <div class="flex items-start gap-4">
                      <img src="${m.img}" alt="${m.name}" class="w-24 h-24 rounded-2xl object-cover border-2 border-gold/50 bg-beige shrink-0" />
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${m.tier === "秘境 Boss" ? "bg-plum text-cream" : m.tier === "精英怪" ? "bg-bronze text-cream" : "bg-jade text-ink"}">${m.tier}</span>
                          ${cleared ? `<span class="text-[11px] font-bold text-bamboo">✅ 已擊敗</span>` : ""}
                        </div>
                        <h3 class="font-xianxia text-xl font-bold text-ink mt-1">第 ${m.stage + 1} 關：${m.name}</h3>
                        <p class="text-xs text-charcoal/75 mt-1 leading-relaxed">${m.lore}</p>
                        <div class="text-[11px] text-bronze font-bold mt-1.5">絕招：${m.skill} ・ 勝利獎勵：+${m.rewardXp} 修為</div>
                      </div>
                    </div>
                    <div class="mt-4 pt-3 border-t border-gold/20 flex justify-end">
                      ${unlocked
                        ? `<button onclick="startTrialBattle('${m.id}')" class="px-5 py-2 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition shadow">⚔️ 挑戰 ${m.name}</button>`
                        : `<span class="px-4 py-2 rounded-xl bg-beige text-charcoal/55 text-xs font-bold">🔒 擊敗前一關後解鎖</span>`
                      }
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            <!-- Heart Demon Word List -->
            <div class="xianxia-card rounded-2xl p-5">
              <h2 class="font-xianxia text-lg font-bold text-ink mb-3">當前心魔單字名單 (${demons.length})</h2>
              ${demons.length === 0 ? `
                <div class="text-center py-6 text-sm text-bamboo font-medium">✨ 目前沒有標記為不熟悉的單字！開戰時系統將從《萬語天書》隨機派題讓你練功。</div>
              ` : `
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  ${demons.map(w => `
                    <div class="p-3 rounded-xl bg-beige/70 border border-plum/25 flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <div class="font-bold text-ink text-sm truncate">${escapeHtml(w.word)}</div>
                        <div class="text-xs text-charcoal/75 truncate">${escapeHtml(w.zh)}</div>
                      </div>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${w.status === "unknown" ? "bg-plum text-cream" : "bg-bronze/20 text-bronze"}">${w.status === "unknown" ? "不會" : "不熟悉"}</span>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          </div>
        `;
      }

      // Active Side-by-Side PK Arena
      const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
      const qItem = t.queue[t.qIndex];
      const bossPct = Math.max(0, Math.round((t.bossHp / t.bossMaxHp) * 100));
      const heartsHtml = Array.from({ length: t.playerMaxHp }, (_, idx) =>
        `<span class="text-lg ${idx < t.playerHp ? "" : "opacity-25 grayscale"}">❤️</span>`
      ).join("");

      return `
        <div class="max-w-4xl mx-auto space-y-5">
          <!-- Top Arena Header -->
          <div class="flex items-center justify-between">
            <div class="text-xs font-bold text-plum px-3 py-1 rounded-full bg-plum/15">${monster.tier}・第 ${monster.stage + 1} 關對決（第 ${t.qIndex + 1} / ${t.queue.length} 回合）</div>
            <button onclick="exitTrial()" class="text-xs font-bold text-charcoal/65 hover:text-ink underline">撤退回秘境</button>
          </div>

          <!-- Side-by-Side PK Stage -->
          <div class="xianxia-card gold-border-glow rounded-3xl p-5 md:p-6">
            <div class="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
              <!-- Left: Player Character -->
              <div class="md:col-span-5 p-4 rounded-2xl bg-jade/45 border border-bamboo/30 flex items-center gap-4 ${t.lastResult === "hit" ? "animate-strike" : t.lastResult === "hurt" ? "animate-shake" : ""}">
                ${renderCharacterAvatar(u.charId, u.breedId, "w-20 h-20 md:w-24 md:h-24", "rounded-2xl")}
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-bamboo">${char.name}・${currBreed.name}</div>
                  <div class="font-xianxia text-lg font-bold text-ink truncate">${escapeHtml(u.daoTitle)}</div>
                  <div class="mt-1.5 flex items-center gap-1">${heartsHtml}</div>
                  <div class="text-[11px] text-charcoal/65 mt-1">宗主生命值：${t.playerHp} / ${t.playerMaxHp}</div>
                </div>
              </div>

              <!-- Center: VS -->
              <div class="md:col-span-1 flex flex-col items-center justify-center">
                <div class="w-11 h-11 rounded-full bg-ink text-gold-light font-xianxia font-black text-sm flex items-center justify-center shadow border-2 border-gold">VS</div>
              </div>

              <!-- Right: Monster / Boss -->
              <div id="bossCard" class="md:col-span-5 p-4 rounded-2xl bg-beige/85 border border-plum/30 flex items-center gap-4 ${t.lastResult === "hit" ? "animate-shake" : t.lastResult === "hurt" ? "animate-strike" : ""}">
                <img src="${monster.img}" alt="${monster.name}" class="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover border-2 border-plum/40 bg-cream shrink-0" />
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-plum">${monster.tier}</div>
                  <div class="font-xianxia text-lg font-bold text-ink truncate">${monster.name}</div>
                  <div class="mt-2 h-2.5 rounded-full bg-cream overflow-hidden border border-plum/25">
                    <div class="h-full bg-plum transition-all duration-300" style="width:${bossPct}%"></div>
                  </div>
                  <div class="text-[11px] text-plum font-bold mt-1">HP：${t.bossHp} / ${t.bossMaxHp}</div>
                </div>
              </div>
            </div>

            ${t.lastEvent ? `
              <div class="mt-4 px-4 py-2 rounded-xl text-center text-xs font-bold ${t.lastResult === "hit" ? "bg-jade text-ink" : "bg-plum/15 text-plum"}">
                ${escapeHtml(t.lastEvent)}
              </div>
            ` : ""}
          </div>

          <!-- Boss Question Card -->
          <div class="xianxia-card rounded-2xl p-6 text-center">
            <div class="text-xs font-bold text-plum mb-2">👾 ${monster.name} 使出「${monster.skill}」出題挑戰！</div>
            <div class="text-3xl md:text-4xl font-bold text-ink mb-1.5">${escapeHtml(qItem.word.word)}</div>
            <div class="text-xs text-charcoal/60 mb-5">${escapeHtml(qItem.word.pos)} ${escapeHtml(qItem.word.ipa || "")}</div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              ${qItem.options.map((opt, idx) => {
                let btnCls = "bg-cream border-gold/30 hover:bg-beige text-ink";
                if (t.answered !== null) {
                  if (opt === qItem.word.zh) btnCls = "bg-bamboo text-cream border-ink font-bold";
                  else if (idx === t.answered) btnCls = "bg-plum text-cream border-plum";
                  else btnCls = "bg-cream/50 text-charcoal/40 border-gold/10";
                }
                return `
                  <button onclick="answerTrial(${idx})" ${t.answered !== null ? "disabled" : ""} class="p-4 rounded-xl border text-sm font-medium transition ${btnCls}">
                    ${escapeHtml(opt)}
                  </button>
                `;
              }).join("")}
            </div>

            ${t.answered !== null ? `
              <div class="mt-5 pt-4 border-t border-gold/25 flex items-center justify-between gap-3">
                <span class="text-xs font-bold ${qItem.options[t.answered] === qItem.word.zh ? "text-bamboo" : "text-plum"}">
                  ${qItem.options[t.answered] === qItem.word.zh ? "⚔️ 回答正確！發動宗門絕學命中對手 (+20 修為)" : `💥 答錯被反擊！正解是「${escapeHtml(qItem.word.zh)}」`}
                </span>
                <button onclick="nextTrialQuestion()" class="px-5 py-2.5 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition shrink-0">
                  ${t.bossHp <= 0 || t.playerHp <= 0 || t.qIndex + 1 >= t.queue.length ? "結算勝負" : "下一回合 →"}
                </button>
              </div>
            ` : ""}
          </div>
        </div>
      `;
    }

    // 8. 個人洞府
    function renderCave() {
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const currBreed = getBreed(u.charId, u.breedId);
      const realm = getCurrentRealm();
      const pet = PETS.find(p => p.id === u.petId) || PETS[0];
      const mastered = Object.values(state.mastery).filter(v => v === "familiar").length;
      const demons = getHeartDemonWords().length;

      const achievements = [
        { name: "初入被單宗", desc: "成功創建修仙角色", unlocked: true, icon: "🛏️" },
        { name: "煉氣入門", desc: "累積修為達 100 點", unlocked: u.xp >= 100, icon: "🍃" },
        { name: "字海初探", desc: "熟悉超過 5 個單字", unlocked: mastered >= 5, icon: "📖" },
        { name: "心魔剋星", desc: "擊敗過心魔 Boss", unlocked: state.quests.trialWins >= 1, icon: "⚔️" },
        { name: "開宗立派", desc: "建立自創功法單字", unlocked: state.quests.customAdded >= 1 || state.customBooks.length > 1, icon: "📜" }
      ];

      return `
        <div class="space-y-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <!-- Character Profile -->
            <div class="lg:col-span-5 xianxia-card gold-border-glow rounded-2xl p-6 flex flex-col items-center text-center">
              <div class="mb-3">${renderCharacterAvatar(u.charId, u.breedId, "w-32 h-32", "rounded-3xl")}</div>
              <div class="text-xs font-bold text-bamboo">${realm.badge} ${realm.name}・${realm.title}</div>
              <h1 class="font-xianxia text-2xl font-bold text-ink mt-1">${escapeHtml(u.daoTitle)}（${escapeHtml(u.charName)}）</h1>
              <p class="text-xs text-charcoal/70 mt-1">流派：${char.name}・品種：${currBreed.name}</p>
              <div class="mt-4 w-full grid grid-cols-3 gap-2 text-center">
                <div class="p-2.5 rounded-xl bg-beige"><div class="text-lg font-bold text-ink">${u.xp}</div><div class="text-[11px] text-charcoal/70">總修為</div></div>
                <div class="p-2.5 rounded-xl bg-jade"><div class="text-lg font-bold text-ink">${mastered}</div><div class="text-[11px] text-charcoal/70">已熟單字</div></div>
                <div class="p-2.5 rounded-xl bg-beige"><div class="text-lg font-bold text-ink">${u.streakDays} 天</div><div class="text-[11px] text-charcoal/70">連續閉關</div></div>
              </div>
            </div>

            <!-- Spiritual Pet Care -->
            <div class="lg:col-span-7 xianxia-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <h2 class="font-xianxia text-xl font-bold text-ink">🐾 洞府靈寵夥伴</h2>
                  <span class="text-xs font-bold text-bamboo">親密度 Lv.${Math.floor(u.petAffection / 25) + 1} (${u.petAffection} 點)</span>
                </div>
                <div class="p-4 rounded-2xl bg-beige/70 border border-gold/25 flex flex-col sm:flex-row items-center gap-4">
                  <div class="animate-float shrink-0">${pet.svg}</div>
                  <div class="flex-1 text-center sm:text-left">
                    <div class="font-bold text-base text-ink">${pet.name}</div>
                    <div class="text-xs text-charcoal/75 mt-1">${pet.trait}</div>
                    <div class="mt-3 h-2 rounded-full bg-cream overflow-hidden border border-bamboo/20">
                      <div class="h-full bg-gold transition-all" style="width:${Math.min(100, u.petAffection)}%"></div>
                    </div>
                  </div>
                  <button onclick="feedPet()" class="px-4 py-2.5 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition shrink-0">
                    🌿 餵食靈草 (+10親密)
                  </button>
                </div>
              </div>

              <div class="mt-4 pt-4 border-t border-gold/20">
                <div class="text-xs font-bold text-ink mb-2">切換洞府夥伴：</div>
                <div class="flex flex-wrap gap-2">
                  ${PETS.map(p => `
                    <button onclick="switchCavePet('${p.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold border transition ${u.petId === p.id ? "bg-jade border-bamboo text-ink" : "bg-cream border-gold/25 text-charcoal/75 hover:bg-beige"}">${p.species}</button>
                  `).join("")}
                </div>
              </div>
            </div>
          </div>

          <!-- Achievements & Activity Logs -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div class="lg:col-span-7 xianxia-card rounded-2xl p-5">
              <h2 class="font-xianxia text-lg font-bold text-ink mb-3">🏆 宗門修仙成就</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${achievements.map(a => `
                  <div class="p-3 rounded-xl border flex items-center gap-3 ${a.unlocked ? "bg-jade/60 border-bamboo/35" : "bg-beige/40 border-gold/15 opacity-55"}">
                    <div class="text-2xl">${a.icon}</div>
                    <div>
                      <div class="text-xs font-bold text-ink">${a.name}</div>
                      <div class="text-[11px] text-charcoal/70">${a.desc}</div>
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>

            <div class="lg:col-span-5 xianxia-card rounded-2xl p-5">
              <h2 class="font-xianxia text-lg font-bold text-ink mb-3">📜 近期修仙日誌</h2>
              <div class="space-y-2 max-h-56 overflow-y-auto">
                ${state.logs.map(l => `
                  <div class="text-xs text-charcoal/80 p-2.5 rounded-lg bg-beige/60 border border-gold/15">${escapeHtml(l)}</div>
                `).join("")}
              </div>
              <div class="mt-3 text-right text-[11px] text-charcoal/55">目前剩餘心魔單字：${demons} 個</div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 6. INTERACTION HANDLERS
    // =========================================================================
    function coverMeow() {
      SoundEngine.meow();
      const lines = ["👑 喵喵大王：「喵～本座的被單已經鋪好了，快進來背單字！」", "👑 喵喵大王：「喵嗚！想成為被單宗宗主，先把多益單字交出來！」", "👑 喵喵大王：「哼，後面的蛛蛛俠跟飛天小蟑交給你了喵～」"];
      state.coverBubble.last = lines[Math.floor(Math.random() * lines.length)];
      try { confetti({ particleCount: 18, spread: 45, origin: { x: 0.42, y: 0.45 }, colors: ["#C6993A", "#FAF6EE"] }); } catch (e) {}
      render();
    }
    function coverBark() {
      SoundEngine.bark();
      const lines = ["🎋 熱血小汪：「汪！宗主大人！熱血小汪已就位，準備衝破多益！」", "🎋 熱血小汪：「汪嗚！修仙不修英文，怎麼飛升上天！」", "🎋 熱血小汪：「汪汪！連飛天小蟑都在偷背單字了，我們不能輸！」"];
      state.coverBubble.last = lines[Math.floor(Math.random() * lines.length)];
      try { confetti({ particleCount: 18, spread: 45, origin: { x: 0.58, y: 0.45 }, colors: ["#4F7D5A", "#E2BE6B"] }); } catch (e) {}
      render();
    }
    function enterGameFromCover(mode = "start") {
      SoundEngine.breakthrough();
      try { confetti({ particleCount: 45, spread: 65, origin: { y: 0.7 }, colors: ["#4F7D5A", "#C6993A", "#FAF6EE"] }); } catch (e) {}
      state.page = "auth";
      if (mode === "login") state.authTab = "login";
      saveState();
      render();
    }
    function switchAuthTab(tab) { SoundEngine.click(); state.authTab = tab; render(); }
    function handleAuthSubmit(e) {
      e.preventDefault();
      SoundEngine.xp();
      const acc = document.getElementById("authAccount").value.trim() || "bedsheet@xianxia.tw";
      state.user.account = acc;
      state.user.loggedIn = true;
      state.page = "create";
      saveState();
      showToast("山門驗證通過！請選擇角色與道號後正式進入仙界");
      render();
    }
    function quickDemoEnter() {
      SoundEngine.xp();
      state.user.loggedIn = true;
      state.page = "create";
      saveState();
      render();
    }
    function logout() {
      SoundEngine.click();
      state.user.loggedIn = false;
      state.page = "auth";
      saveState();
      render();
    }
    function toggleMute() {
      state.muted = !state.muted;
      saveState();
      if (!state.muted) SoundEngine.click();
      render();
    }

    // Character Creation
    function selectChar(id) {
      SoundEngine.click();
      state.user.charId = id;
      state.user.breedId = (BREEDS[id] && BREEDS[id][0].id) || "orange";
      saveState();
      render();
    }
    function selectBreed(id) { SoundEngine.click(); state.user.breedId = id; saveState(); render(); }
    function selectPet(id) { SoundEngine.click(); state.user.petId = id; saveState(); render(); }
    function updateUserField(k, v) { state.user[k] = v; saveState(); }
    function randomizeDaoTitle() {
      SoundEngine.click();
      const pick = RANDOM_DAO_TITLES[Math.floor(Math.random() * RANDOM_DAO_TITLES.length)];
      state.user.daoTitle = pick;
      saveState();
      render();
    }
    function confirmCharacter() {
      if (!state.user.charName.trim()) state.user.charName = "小糰子";
      if (!state.user.daoTitle.trim()) state.user.daoTitle = "被單真君";
      SoundEngine.breakthrough();
      state.user.loggedIn = true;
      state.page = "hall";
      state.logs.unshift(`以「${state.user.daoTitle}」之名正式拜入被單宗！`);
      saveState();
      showToast(`歡迎 ${state.user.daoTitle} 駕臨仙界大殿！`, "gold");
      render();
    }

    // Hall
    function pokeMascot() {
      if (state.user.charId === "cat") SoundEngine.meow();
      else SoundEngine.bark();
      const char = CHARACTERS[state.user.charId] || CHARACTERS.cat;
      state.mascotReply = char.quotes[Math.floor(Math.random() * char.quotes.length)];
      render();
    }
    function claimQuest(qId, reward) {
      if (qId === "study" && !state.quests.studyClaimed) state.quests.studyClaimed = true;
      else if (qId === "trial" && !state.quests.trialClaimed) state.quests.trialClaimed = true;
      else if (qId === "custom" && !state.quests.customClaimed) state.quests.customClaimed = true;
      else return;
      addXp(reward, "完成今日修煉任務");
      render();
    }

    // Library
    function setLibrarySearch(val) { state.libraryFilter.search = val; render(); }
    function setLibraryLevel(lv) { SoundEngine.click(); state.libraryFilter.level = lv; render(); }
    function setLibraryWordStatus(wordId, status) {
      const prev = state.mastery[wordId];
      state.mastery[wordId] = status;
      if (!prev) {
        addXp(status === "familiar" ? 5 : 2);
      } else {
        SoundEngine.click();
      }
      saveState();
      render();
    }
    function toggleExpandTopic(tid) {
      SoundEngine.click();
      state.libraryFilter.expandedTopicId = state.libraryFilter.expandedTopicId === tid ? null : tid;
      render();
    }

    // Custom Books
    function selectCustomBook(id) { SoundEngine.click(); state.selectedCustomBookId = id; state.editingWordId = null; render(); }
    function toggleBookVisibility(bookId) {
      SoundEngine.click();
      const book = state.customBooks.find(b => b.id === bookId);
      if (!book) return;
      book.isPublic = book.isPublic === false ? true : false;
      saveState();
      showToast(book.isPublic ? "已設為「公開」功法" : "已設為「不公開」私密功法");
      render();
    }
    function encodeGongfaCode(book) {
      const payload = {
        n: book.name,
        d: book.desc || "",
        a: book.author || state.user.daoTitle || "無名宗主",
        w: book.words.map(x => [x.word, x.pos, x.zh, x.exEn || "", x.exZh || ""])
      };
      const json = JSON.stringify(payload);
      const bytes = new TextEncoder().encode(json);
      let bin = "";
      bytes.forEach(b => { bin += String.fromCharCode(b); });
      return "BSD-" + btoa(bin);
    }
    function decodeGongfaCode(codeStr) {
      const raw = codeStr.trim().replace(/^BSD-/, "");
      const bin = atob(raw);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      if (!payload || !payload.n || !Array.isArray(payload.w)) throw new Error("Invalid");
      return {
        id: "book_imp_" + Date.now(),
        name: payload.n,
        desc: payload.d || ("來自道友「" + (payload.a || "神秘修士") + "」的傳承功法"),
        isPublic: false,
        author: payload.a || "神秘道友",
        words: payload.w.map((arr, idx) => ({
          id: "imp_" + Date.now() + "_" + idx,
          word: arr[0] || "",
          pos: arr[1] || "n.",
          ipa: "",
          zh: arr[2] || "",
          exEn: arr[3] || "",
          exZh: arr[4] || ""
        }))
      };
    }
    function shareBookCode(bookId) {
      SoundEngine.click();
      const book = state.customBooks.find(b => b.id === bookId);
      if (!book) return;
      const code = encodeGongfaCode(book);
      openModal(`
        <h3 class="font-xianxia text-xl font-bold text-ink mb-2">🔗 功法邀請碼已生成</h3>
        <p class="text-xs text-charcoal/75 mb-3">免資料庫純前端方案：把這串邀請碼傳給朋友，對方在「自創功法 → 輸入邀請碼匯入」貼上即可修煉此秘笈！<span class="block mt-1.5 text-bronze font-bold">💡 貼心小提醒：如果之後有更改功法內容，要記得重新產生並傳送新的邀請碼給好道友喔！</span></p>
        <textarea id="shareCodeBox" readonly rows="4" class="w-full p-3 rounded-xl bg-beige border border-gold/40 text-[11px] font-mono text-ink select-all focus:outline-none">${escapeHtml(code)}</textarea>
        <div class="flex gap-2 justify-end mt-4">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">關閉</button>
          <button type="button" onclick="copyShareCode()" class="px-4 py-2 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo">📋 複製邀請碼</button>
        </div>
      `);
    }
    function copyShareCode() {
      const el = document.getElementById("shareCodeBox");
      if (!el) return;
      el.select();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.value);
        else document.execCommand("copy");
      } catch (e) {
        try { document.execCommand("copy"); } catch (err) {}
      }
      SoundEngine.xp();
      showToast("已複製功法邀請碼！快傳給朋友吧");
    }
    function promptImportSheet() {
      SoundEngine.click();
      openModal(`
        <h3 class="font-xianxia text-xl font-bold text-ink mb-2">📊 匯入 Google 試算表 / Excel 單字</h3>
        <p class="text-xs text-charcoal/75 mb-3 text-left leading-relaxed">
          支援兩種欄位格式：<br/>
          • <b>自動分冊格式（5欄）</b>：<code>分類 | 英文 | 中文 | 詞性 | 例句</code>（會依第一欄自動拆成多本功法！）<br/>
          • <b>單本格式（4欄）</b>：<code>英文 | 中文 | 詞性 | 例句</code><br/>
          可貼上公開的 Google 試算表連結，或直接從 Excel 複製多列貼上！
        </p>
        <form onsubmit="handleImportSheet(event)" class="space-y-3 text-left">
          <input id="sheetBookName" type="text" required value="我的試算表單字秘笈" placeholder="匯入後的功法名稱" class="w-full px-3 py-2 rounded-xl bg-cream border border-bamboo/30 text-xs focus:outline-none focus:border-gold" />
          <input id="sheetUrlInput" type="url" placeholder="貼上公開的 Google 試算表連結（選填）" class="w-full px-3 py-2 rounded-xl bg-cream border border-bamboo/30 text-xs focus:outline-none focus:border-gold" />
          <textarea id="sheetPasteInput" rows="4" placeholder="或直接貼上從 Excel 複製的單字列（例：Abandon	放棄	V.	We had to abandon the Topic.）" class="w-full p-3 rounded-xl bg-cream border border-bamboo/30 text-xs font-mono focus:outline-none focus:border-gold"></textarea>
          <div class="flex gap-2 justify-end">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">取消</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo">開始匯入</button>
          </div>
        </form>
      `);
    }
    function parseCsvRows(text) {
      return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
        if (line.includes("\t")) return line.split("\t").map(c => c.trim());
        return line.split(",").map(c => c.replace(/^"|"$/g, "").trim());
      });
    }
    async function handleImportSheet(e) {
      e.preventDefault();
      const name = document.getElementById("sheetBookName").value.trim() || "匯入單字秘笈";
      const urlVal = document.getElementById("sheetUrlInput").value.trim();
      let rawText = document.getElementById("sheetPasteInput").value.trim();

      if (urlVal && !rawText) {
        const m = urlVal.match(/\/d\/([a-zA-Z0-9_-]+)/);
        if (!m) {
          showToast("試算表連結格式不正確", "plum");
          return;
        }
        const csvUrl = "https://docs.google.com/spreadsheets/d/" + m[1] + "/gviz/tq?tqx=out:csv";
        try {
          const resp = await fetch(csvUrl);
          if (!resp.ok) throw new Error("fetch failed");
          rawText = await resp.text();
        } catch (err) {
          showToast("無法讀取連結（請確認已設為公開，或改用下方複製貼上）", "plum");
          return;
        }
      }

      if (!rawText) {
        showToast("請貼上試算表連結或複製的單字內容", "plum");
        return;
      }

      const rows = parseCsvRows(rawText);
      if (!rows.length) {
        showToast("沒有解析到有效資料", "plum");
        return;
      }
      const header0 = (rows[0][0] || "").trim();
      const header1 = (rows[0][1] || "").trim();
      const hasCategoryCol = header0 === "分類" || header0.toLowerCase() === "category" || (rows[0].length >= 5 && header1 === "英文");

      const grouped = new Map();
      rows.forEach((cols, idx) => {
        if (!cols[0]) return;
        if (idx === 0 && (cols[0] === "英文" || cols[0] === "分類" || cols[0].toLowerCase() === "word" || cols[0].toLowerCase() === "category")) return;
        const cat = hasCategoryCol ? (cols[0] || name) : name;
        const word = hasCategoryCol ? (cols[1] || "") : (cols[0] || "");
        const zh = hasCategoryCol ? (cols[2] || "") : (cols[1] || "");
        const pos = hasCategoryCol ? (cols[3] || "n.") : (cols[2] || "n.");
        const exEn = hasCategoryCol ? (cols[4] || "") : (cols[3] || "");
        if (!word) return;
        if (!grouped.has(cat)) grouped.set(cat, []);
        grouped.get(cat).push({
          id: "sh_" + Date.now() + "_" + idx,
          word, zh, pos, ipa: "", exEn, exZh: ""
        });
      });

      if (grouped.size === 0) {
        showToast("沒有解析到有效單字，請檢查欄位順序", "plum");
        return;
      }

      let lastId = null;
      let totalImported = 0;
      for (const [catName, wList] of grouped.entries()) {
        const bId = "book_sh_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
        state.customBooks.unshift({
          id: bId,
          name: catName,
          desc: "從試算表自動分冊匯入（" + wList.length + " 字）",
          isPublic: true,
          author: state.user.daoTitle || "被單真君",
          words: wList
        });
        lastId = bId;
        totalImported += wList.length;
      }
      state.selectedCustomBookId = lastId;
      closeModal();
      addXp(20, "從試算表匯入 " + grouped.size + " 本功法（共 " + totalImported + " 字）");
      render();
    }
    function promptImportCode() {
      SoundEngine.click();
      openModal(`
        <h3 class="font-xianxia text-xl font-bold text-ink mb-2">📥 輸入功法邀請碼</h3>
        <p class="text-xs text-charcoal/75 mb-3">貼上朋友傳給你的「BSD-...」邀請碼，即可把對方的秘笈收入你的洞府！</p>
        <form onsubmit="handleImportCode(event)" class="space-y-3 text-left">
          <textarea id="importCodeInput" required rows="4" placeholder="貼上 BSD-... 邀請碼" class="w-full p-3 rounded-xl bg-cream border border-bamboo/35 text-xs font-mono focus:outline-none focus:border-gold"></textarea>
          <div class="flex gap-2 justify-end">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">取消</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo">匯入秘笈</button>
          </div>
        </form>
      `);
    }
    function handleImportCode(e) {
      e.preventDefault();
      const val = document.getElementById("importCodeInput").value;
      try {
        const imported = decodeGongfaCode(val);
        state.customBooks.unshift(imported);
        state.selectedCustomBookId = imported.id;
        closeModal();
        addXp(15, `習得道友傳承功法「${imported.name}」`);
        render();
      } catch (err) {
        showToast("邀請碼格式不正確，請確認是否複製完整", "plum");
      }
    }
    function promptNewBook() {
      SoundEngine.click();
      openModal(`
        <h3 class="font-xianxia text-xl font-bold text-ink mb-3">📜 創立新功法單字本</h3>
        <form onsubmit="createCustomBook(event)" class="space-y-3 text-left">
          <input id="newBookName" type="text" required placeholder="功法名稱（例：多益聽力殺手鐧）" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
          <input id="newBookDesc" type="text" placeholder="簡介（選填）" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
          <label class="flex items-center gap-2 text-xs font-bold text-ink pt-1 cursor-pointer">
            <input id="newBookPublic" type="checkbox" checked class="accent-bamboo w-4 h-4" />
            <span>設為公開功法（讓持有連結的道友也能看到）</span>
          </label>
          <div class="flex gap-2 justify-end pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">取消</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-ink text-cream text-xs font-bold">創立功法</button>
          </div>
        </form>
      `);
    }
    function createCustomBook(e) {
      e.preventDefault();
      const name = document.getElementById("newBookName").value.trim();
      const desc = document.getElementById("newBookDesc").value.trim();
      if (!name) return;
      const id = "book_" + Date.now();
      const isPublic = document.getElementById("newBookPublic")?.checked !== false;
      state.customBooks.push({ id, name, desc, isPublic, author: state.user.daoTitle || "被單真君", words: [] });
      state.selectedCustomBookId = id;
      closeModal();
      addXp(15, `創立自創功法「${name}」`);
      render();
    }
    function promptRenameBook(bookId) {
      const book = state.customBooks.find(b => b.id === bookId);
      if (!book) return;
      openModal(`
        <h3 class="font-xianxia text-xl font-bold text-ink mb-3">重新命名功法</h3>
        <form onsubmit="renameCustomBook(event, '${bookId}')" class="space-y-3 text-left">
          <input id="renameBookInput" type="text" required value="${escapeHtml(book.name)}" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/30 text-sm focus:outline-none focus:border-gold" />
          <div class="flex gap-2 justify-end pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-beige text-ink text-xs font-bold">取消</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-ink text-cream text-xs font-bold">確認修改</button>
          </div>
        </form>
      `);
    }
    function renameCustomBook(e, bookId) {
      e.preventDefault();
      const book = state.customBooks.find(b => b.id === bookId);
      const val = document.getElementById("renameBookInput").value.trim();
      if (book && val) book.name = val;
      closeModal();
      saveState();
      render();
    }
    function deleteCustomBook(bookId) {
      SoundEngine.click();
      state.customBooks = state.customBooks.filter(b => b.id !== bookId);
      state.selectedCustomBookId = state.customBooks[0]?.id || null;
      saveState();
      showToast("已刪除該本功法");
      render();
    }
    function editCustomWord(wordId) { SoundEngine.click(); state.editingWordId = wordId; render(); }
    function cancelEditWord() { SoundEngine.click(); state.editingWordId = null; render(); }
    function deleteCustomWord(bookId, wordId) {
      SoundEngine.click();
      const book = state.customBooks.find(b => b.id === bookId);
      if (book) book.words = book.words.filter(w => w.id !== wordId);
      saveState();
      render();
    }
    function handleSaveCustomWord(e, bookId) {
      e.preventDefault();
      const book = state.customBooks.find(b => b.id === bookId);
      if (!book) return;
      const word = document.getElementById("cwWord").value.trim();
      const pos = document.getElementById("cwPos").value.trim() || "n.";
      const zh = document.getElementById("cwZh").value.trim();
      const exEn = document.getElementById("cwExEn").value.trim();
      const exZh = document.getElementById("cwExZh").value.trim();
      if (!word || !zh) return;

      if (state.editingWordId) {
        const target = book.words.find(w => w.id === state.editingWordId);
        if (target) Object.assign(target, { word, pos, zh, exEn, exZh });
        state.editingWordId = null;
        SoundEngine.click();
        showToast("已更新單字內容");
      } else {
        book.words.unshift({ id: "cw_" + Date.now(), word, pos, ipa: "", zh, exEn, exZh });
        state.quests.customAdded += 1;
        addXp(10, `自創單字「${word}」`);
      }
      saveState();
      render();
    }

    // Study Flashcard
    function handleSwitchStudyDeck(val) {
      const [type, id] = val.split(":");
      if (type === "topic") {
        const t = getTopicsSummary().find(x => x.id === Number(id));
        if (t) startStudyDeck("topic", t.id, t.name);
      } else {
        const b = state.customBooks.find(x => x.id === id);
        if (b) startStudyDeck("custom", b.id, b.name);
      }
    }
    function flipStudyCard() {
      SoundEngine.flip();
      state.studySession.flipped = !state.studySession.flipped;
      render();
    }
    function markStudyWord(wordId, status) {
      state.mastery[wordId] = status;
      state.user.totalReviews += 1;
      state.quests.studyCount += 1;
      const xpMap = { familiar: 15, unfamiliar: 8, unknown: 5 };
      const gain = xpMap[status] || 5;
      state.studySession.sessionXp += gain;
      addXp(gain);

      const words = getDeckWords(state.studySession.deckType, state.studySession.deckId);
      if (state.studySession.index + 1 < words.length) {
        state.studySession.index += 1;
        state.studySession.flipped = false;
      } else {
        state.studySession.index = 0;
        state.studySession.flipped = false;
        showToast("🎉 本輪卷軸修煉完成！已從頭開始複習", "gold");
      }
      saveState();
      render();
    }

    function switchStudyMode(mode) {
      SoundEngine.click();
      state.studySession.mode = mode;
      state.studySession.spellInput = "";
      state.studySession.spellHint = false;
      state.studySession.spellResult = null;
      state.studySession.listenOptions = null;
      state.studySession.listenAnswered = null;
      if (mode === "matching") initMatchBatch();
      if (mode === "listening") initListenOptions();
      saveState();
      render();
    }
    function nextStudyWord() {
      const words = getDeckWords(state.studySession.deckType, state.studySession.deckId);
      if (state.studySession.index + 1 < words.length) state.studySession.index += 1;
      else {
        state.studySession.index = 0;
        showToast("🎉 本輪卷軸修煉完成！已從頭開始複習", "gold");
      }
      state.studySession.flipped = false;
      state.studySession.spellInput = "";
      state.studySession.spellHint = false;
      state.studySession.spellResult = null;
      state.studySession.listenOptions = null;
      state.studySession.listenAnswered = null;
      if (state.studySession.mode === "listening") initListenOptions();
      saveState();
      render();
    }
    function updateSpellInput(val) { state.studySession.spellInput = val; }
    function toggleSpellHint() { SoundEngine.click(); state.studySession.spellHint = !state.studySession.spellHint; render(); }
    function submitSpelling(e) {
      e.preventDefault();
      const s = state.studySession;
      const words = getDeckWords(s.deckType, s.deckId);
      const curr = words[s.index] || words[0];
      if (!curr || s.spellResult) return;
      const ans = (s.spellInput || "").trim().toLowerCase();
      const target = curr.word.trim().toLowerCase();
      if (ans === target) {
        s.spellResult = "correct";
        state.mastery[curr.id] = "familiar";
        state.user.totalReviews += 1;
        state.quests.studyCount += 1;
        s.sessionXp += 15;
        addXp(15);
      } else {
        s.spellResult = "wrong";
        state.mastery[curr.id] = "unfamiliar";
        SoundEngine.click();
      }
      saveState();
      render();
    }
    function initMatchBatch() {
      const s = state.studySession;
      const words = getDeckWords(s.deckType, s.deckId);
      const sample = [...words].sort(() => 0.5 - Math.random()).slice(0, Math.min(4, words.length));
      s.matchBatch = {
        pairs: sample,
        leftOrder: [...sample].sort(() => 0.5 - Math.random()),
        rightOrder: [...sample].sort(() => 0.5 - Math.random()),
        selLeft: null,
        selRight: null,
        matchedIds: []
      };
    }
    function resetMatchBatch() { SoundEngine.click(); initMatchBatch(); render(); }
    function pickMatchSide(side, id) {
      const mb = state.studySession.matchBatch;
      if (!mb) return;
      SoundEngine.click();
      if (side === "left") mb.selLeft = id;
      else mb.selRight = id;

      if (mb.selLeft !== null && mb.selRight !== null) {
        if (String(mb.selLeft) === String(mb.selRight)) {
          mb.matchedIds.push(String(mb.selLeft));
          state.mastery[mb.selLeft] = "familiar";
          SoundEngine.xp();
          if (mb.matchedIds.length === mb.pairs.length) {
            state.studySession.sessionXp += 30;
            state.quests.studyCount += mb.pairs.length;
            addXp(30, "完成單字配對連連看");
          }
        } else {
          showToast("配對不正確，再試一次！", "plum");
        }
        mb.selLeft = null;
        mb.selRight = null;
      }
      saveState();
      render();
    }
    function initListenOptions() {
      const s = state.studySession;
      const words = getDeckWords(s.deckType, s.deckId);
      const curr = words[s.index] || words[0];
      if (!curr) return;
      const distractors = TOEIC_WORDS.filter(x => x.zh !== curr.zh).sort(() => 0.5 - Math.random()).slice(0, 3).map(x => x.zh);
      s.listenOptions = [curr.zh, ...distractors].sort(() => 0.5 - Math.random());
      s.listenAnswered = null;
    }
    function answerListen(idx) {
      const s = state.studySession;
      const words = getDeckWords(s.deckType, s.deckId);
      const curr = words[s.index] || words[0];
      if (!curr || s.listenAnswered !== null) return;
      s.listenAnswered = idx;
      if (s.listenOptions[idx] === curr.zh) {
        state.mastery[curr.id] = "familiar";
        state.user.totalReviews += 1;
        state.quests.studyCount += 1;
        s.sessionXp += 15;
        addXp(15);
      } else {
        state.mastery[curr.id] = "unfamiliar";
        SoundEngine.click();
      }
      saveState();
      render();
    }

    // Heart Demon Trial (PVE PK)
    function startTrialBattle(monsterId = "spider") {
      const monster = MONSTERS.find(m => m.id === monsterId) || MONSTERS[0];
      SoundEngine.hit();
      const demons = getHeartDemonWords();
      const pool = [...demons];
      if (pool.length < 5) {
        const extras = TOEIC_WORDS.filter(w => !pool.some(p => p.id === w.id)).sort(() => 0.5 - Math.random()).slice(0, 5 - pool.length);
        pool.push(...extras);
      }
      const selected = pool.slice(0, 5);
      const queue = selected.map(w => {
        const distractors = TOEIC_WORDS.filter(x => x.zh !== w.zh).sort(() => 0.5 - Math.random()).slice(0, 3).map(x => x.zh);
        const options = [w.zh, ...distractors].sort(() => 0.5 - Math.random());
        return { word: w, options };
      });
      state.trial = {
        ...state.trial,
        active: true,
        monsterId: monster.id,
        bossHp: monster.maxHp,
        bossMaxHp: monster.maxHp,
        playerHp: 3,
        playerMaxHp: 3,
        lastEvent: `${monster.name} 跳出來攔路：「想要成為被單宗宗主，先接我一招！」`,
        lastResult: null,
        queue,
        qIndex: 0,
        answered: null,
        correctCount: 0
      };
      saveState();
      render();
    }
    function answerTrial(optIdx) {
      const t = state.trial;
      const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
      const qItem = t.queue[t.qIndex];
      t.answered = optIdx;
      if (qItem.options[optIdx] === qItem.word.zh) {
        t.bossHp = Math.max(0, t.bossHp - 20);
        t.correctCount += 1;
        t.lastResult = "hit";
        t.lastEvent = `✨ 你的角色施展「萬語破魔斬」，對 ${monster.name} 造成 20 點傷害！`;
        state.mastery[qItem.word.id] = "familiar";
        SoundEngine.hit();
        addXp(20, `在與 ${monster.name} 對決中答對「${qItem.word.word}」`);
      } else {
        t.playerHp = Math.max(0, t.playerHp - 1);
        t.lastResult = "hurt";
        t.lastEvent = `💥 ${monster.name} 使出「${monster.skill}」反擊！你損失了 1 顆生命值！`;
        state.mastery[qItem.word.id] = "unfamiliar";
        SoundEngine.click();
      }
      saveState();
      render();
    }
    function nextTrialQuestion() {
      const t = state.trial;
      const monster = MONSTERS.find(m => m.id === t.monsterId) || MONSTERS[0];
      if (t.playerHp > 0 && t.bossHp > 0 && t.qIndex + 1 < t.queue.length) {
        t.qIndex += 1;
        t.answered = null;
        t.lastResult = null;
        render();
      } else {
        const won = t.playerHp > 0 && (t.bossHp === 0 || t.correctCount >= 3);
        t.active = false;
        if (won) {
          state.quests.trialWins += 1;
          if (monster.stage >= (t.unlockedStage || 0) && monster.stage < MONSTERS.length - 1) {
            t.unlockedStage = monster.stage + 1;
          }
          addXp(monster.rewardXp, `擊敗秘境對手「${monster.name}」`);
          SoundEngine.breakthrough();
          try { confetti({ particleCount: 60, spread: 65, origin: { y: 0.6 }, colors: ["#4F7D5A", "#C6993A", "#FAF6EE"] }); } catch (e) {}
        }
        openModal(`
          <img src="${monster.img}" class="w-24 h-24 rounded-2xl object-cover mx-auto mb-3 border-2 border-gold/50 bg-beige" />
          <h2 class="font-xianxia text-2xl font-bold text-ink mb-2">${won ? `成功擊敗「${monster.name}」！` : `惜敗於「${monster.name}」`}</h2>
          <p class="text-sm text-charcoal/80 mb-5">${won ? `答對 ${t.correctCount} 題，獲得勝利獎勵 +${monster.rewardXp} 修為！` : "生命值耗盡或未達勝利條件，重整旗鼓再戰一回吧！"}</p>
          <button onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-ink text-cream font-bold text-sm">返回秘境關卡</button>
        `);
        saveState();
        render();
      }
    }
    function exitTrial() { SoundEngine.click(); state.trial.active = false; render(); }

    // Cave
    function feedPet() {
      state.user.petAffection += 10;
      addXp(10, "餵食洞府靈寵");
      render();
    }
    function switchCavePet(id) {
      SoundEngine.click();
      state.user.petId = id;
      saveState();
      render();
    }

    function escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }
    function escapeJs(str) {
      return String(str ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    }

    // =========================================================================
    // 7. MAIN RENDER & AMBIENT PARTICLES
    // =========================================================================
    function render() {
      const root = document.getElementById("appRoot");
      if (state.page === "cover") {
        root.innerHTML = renderCover();
      } else if (state.page === "auth") {
        root.innerHTML = renderAuth();
      } else if (state.page === "create") {
        root.innerHTML = renderCreate();
      } else {
        let content = "";
        if (state.page === "hall") content = renderHall();
        else if (state.page === "library") content = renderLibrary();
        else if (state.page === "custom") content = renderCustom();
        else if (state.page === "study") content = renderStudy();
        else if (state.page === "trial") content = renderTrial();
        else if (state.page === "cave") content = renderCave();

        root.innerHTML = `
          ${renderSidebar()}
          <main class="lg:pl-64 pb-20 lg:pb-10">
            <div class="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8">
              ${content}
            </div>
          </main>
        `;
      }
      if (window.lucide) lucide.createIcons();
    }

    function initAmbientCanvas() {
      const canvas = document.getElementById("ambientCanvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      let w = canvas.width = window.innerWidth;
      let h = canvas.height = window.innerHeight;
      window.addEventListener("resize", () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      });
      const motes = Array.from({ length: 24 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 2.5,
        vy: -0.25 - Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.3,
        gold: Math.random() > 0.55
      }));
      function loop() {
        ctx.clearRect(0, 0, w, h);
        for (const m of motes) {
          m.y += m.vy;
          m.x += m.vx;
          if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = m.gold ? "rgba(198, 153, 58, 0.28)" : "rgba(79, 125, 90, 0.22)";
          ctx.fill();
        }
        requestAnimationFrame(loop);
      }
      loop();
    }

    window.addEventListener("load", () => {
      initAmbientCanvas();
      render();
    });
