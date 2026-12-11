const STORAGE_KEY = "bedsheet_sect_xianxia_v2";

    function createDefaultState() {
      return {
        page: "cover", // cover, auth, create, hall, library, custom, study, trial, cave
        authTab: "login",
        muted: false,
        user: {
          loggedIn: false,
          hasCreatedChar: false,
          account: "bedsheet_master@xianxia.tw",
          charId: "cat",
          breedId: "orange",
          charName: "糰子",
          daoTitle: "被單真君",
          petId: "turtle",
          petAffection: 35,
          xp: 65,
          sectStability: 82,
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
          combo: 0,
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
          expandedTopicId: null,
          previewLimit: 100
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
        uiMode: "rpg",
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
          const mergedUser = { ...def.user, ...(parsed.user || {}) };
          const isReturning = Boolean(
            parsed.user && (
              parsed.user.hasCreatedChar ||
              parsed.user.loggedIn ||
              (parsed.user.xp || 0) > 65 ||
              (parsed.user.totalReviews || 0) > 12 ||
              (parsed.rpg && Array.isArray(parsed.rpg.visitedMaps) && parsed.rpg.visitedMaps.length > 0)
            )
          );
          if (isReturning) {
            mergedUser.hasCreatedChar = true;
            mergedUser.loggedIn = false;
          }
          return {
            ...def,
            ...parsed,
            page: isReturning ? "auth" : "cover",
            authTab: isReturning ? "login" : (parsed.authTab || "login"),
            user: mergedUser,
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
      state.user.sectStability = Math.min(100, (state.user.sectStability ?? 82) + Math.max(1, Math.round(amount / 10)));
      SoundEngine.xp();
      showFloatingXp(`+${amount} 修為`);
      if (reason) {
        state.logs.unshift(`${reason}（+${amount} 修為）`);
        state.logs = state.logs.slice(0, 12);
      }
      saveState();
    }

    function openSectStoryModal() {
      SoundEngine.click();
      const u = state.user;
      const stab = u.sectStability ?? 82;
      const sects = [
        { name: "鐵鍋宗", desc: "擅長火系功法，煉丹房常常爆炸" },
        { name: "摸魚宗", desc: "弟子修煉速度極慢，宗主也不太管事" },
        { name: "錢來宗", desc: "非常有錢，什麼都能用靈石解決" },
        { name: "飛天宗", desc: "擅長飛行術，但弟子常常迷路" }
      ];
      openModal(`
        <div class="text-left space-y-4 max-h-[78vh] overflow-y-auto pr-1">
          <div class="text-center border-b border-gold/30 pb-3">
            <div class="inline-block px-3 py-0.5 rounded-full bg-ink text-gold-light text-[11px] font-bold mb-1">多乨宗宗門體系・被單宗危機</div>
            <div class="flex items-center justify-center gap-3 mb-1">
              <img src="${ASSETS.sectToken}" alt="被單宗宗主令牌" class="w-14 h-14 rounded-2xl object-cover border-2 border-gold shadow-lg" />
              <div class="text-left">
                <h2 class="font-xianxia text-2xl font-black text-ink">宗門人物誌與守護實錄</h2>
                <div class="text-[11px] font-bold text-bamboo">宗主信物：翡翠金紋・被單宗宗主令牌</div>
              </div>
            </div>
            <p class="text-xs text-charcoal/75 mt-1">宗門穩定度：<b class="${stab >= 70 ? "text-bamboo" : "text-plum"}">${stab} / 100</b>（每日背單字與擊退妖獸可提升穩定度）</p>
          </div>
          <div class="p-3 rounded-xl bg-beige/85 border border-gold/35 text-xs text-ink leading-relaxed">
            <b>📜 多乨宗宗規：</b>多乨宗乃修仙界最大宗門培育中心。弟子達到門檻即可分封一座小宗門。若宗主怠慢修煉，不僅「林傲天」等弟子會前來挑戰，附近的「蛛蛛俠」與「飛天小蟑」也會趁虛而入！
          </div>
          <div>
            <div class="text-xs font-bold text-ink mb-2">🎭 宗門人物誌</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${NPCS.map(n => `
                <div class="p-2.5 rounded-2xl bg-cream border border-gold/30 flex items-center gap-3 shadow-sm">
                  <img src="${n.img}" alt="${n.name}" class="w-14 h-14 rounded-2xl object-cover border-2 border-gold/55 bg-beige shrink-0" />
                  <div class="min-w-0">
                    <div class="font-bold text-xs text-ink flex items-center gap-1.5 flex-wrap">
                      <span>${n.name}</span>
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-jade text-bamboo">${n.tag}</span>
                    </div>
                    <div class="text-[11px] text-charcoal/75 mt-1 leading-snug">${n.desc}</div>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
          <div>
            <div class="text-xs font-bold text-ink mb-2">🚩 多乨宗旗下友鄰宗門</div>
            <div class="grid grid-cols-2 gap-2">
              ${sects.map(s => `
                <div class="p-2 rounded-xl bg-beige/70 border border-gold/20 text-[11px]">
                  <b class="text-ink">${s.name}：</b><span class="text-charcoal/75">${s.desc}</span>
                </div>
              `).join("")}
            </div>
          </div>
          <div class="flex items-center justify-center gap-3 pt-1">
            <button onclick="closeModal(); startIntroStory();" class="px-4 py-2 rounded-xl jade-plaque-gold text-xs font-bold">🎬 進入宗門劇場 (5集)</button>
            <button onclick="closeModal()" class="px-5 py-2 rounded-xl jade-plaque-btn text-xs font-bold">收起卷軸</button>
          </div>
        </div>
      `);
    }
    function triggerBreakthrough() {
      if (!canBreakthrough()) return;
      state.user.realmIndex += 1;
      const newRealm = getCurrentRealm();
      SoundEngine.breakthrough();
      state.logs.unshift(`突破境界！晉升為【${newRealm.name}・${newRealm.title}】！`);
      saveState();
      try {
        confetti({ particleCount: 110, spread: 95, origin: { y: 0.55 }, colors: ["#C6993A", "#E8C670", "#4F7D5A", "#FAF6EE"] });
        setTimeout(() => confetti({ particleCount: 65, angle: 60, spread: 60, origin: { x: 0.15, y: 0.65 }, colors: ["#C6993A", "#FAF6EE"] }), 200);
        setTimeout(() => confetti({ particleCount: 65, angle: 120, spread: 60, origin: { x: 0.85, y: 0.65 }, colors: ["#C6993A", "#FAF6EE"] }), 350);
      } catch (e) {}
      openModal(`
        <div class="relative py-2">
          <div class="w-24 h-24 rounded-full bg-gold/20 blur-md mx-auto absolute left-1/2 -translate-x-1/2 -top-2"></div>
          <div class="relative text-6xl mb-3 animate-bounce">${newRealm.badge}</div>
          <div class="inline-block px-3 py-0.5 rounded-full bg-gold/20 border border-gold text-[11px] tracking-widest text-bronze font-black mb-2">✨ 靈氣聚頂・境界突破成功 ✨</div>
          <h2 class="font-xianxia text-3xl font-black text-ink mb-1">晉升「${newRealm.name}」</h2>
          <p class="text-sm font-bold text-bamboo mb-3">${newRealm.title}</p>
          <p class="text-sm text-charcoal/80 mb-5 leading-relaxed bg-beige/70 p-3 rounded-xl border border-gold/30">${newRealm.desc}</p>
          <button onclick="closeModal()" class="px-7 py-2.5 rounded-xl jade-plaque-gold font-xianxia font-bold tracking-wider">領旨謝恩</button>
        </div>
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

    function openModal(html, opts = {}) {
      const ov = document.getElementById("modalOverlay");
      const card = document.getElementById("modalCard");
      card.className = `pavilion-scroll-shell rounded-xl ${opts.wide ? "max-w-5xl" : "max-w-lg"} w-full my-auto text-center relative`;
      const titleHeader = opts.title ? `
        <div class="relative flex items-center justify-center pt-2.5 pb-1 px-12 border-b border-[#C6993A]/30 bg-gradient-to-b from-[#FAF0D7]/80 to-transparent">
          <div class="pavilion-jade-cartouche text-xs sm:text-sm whitespace-nowrap">${escapeHtml(opts.title)}</div>
          <button type="button" onclick="closeModal()" aria-label="關閉視窗" class="absolute right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full rpg-top-icon-btn text-[#4A2E0B] font-black text-sm flex items-center justify-center z-20">✕</button>
        </div>
      ` : `
        <button type="button" onclick="closeModal()" aria-label="關閉視窗" class="absolute top-6 right-3.5 w-8 h-8 rounded-full rpg-top-icon-btn text-[#4A2E0B] font-black text-sm flex items-center justify-center z-20">✕</button>
      `;
      card.innerHTML = `
        <div class="pavilion-bamboo-rod"></div>
        <div class="pavilion-tassel pavilion-tassel-l hidden sm:flex"></div>
        <div class="pavilion-tassel pavilion-tassel-r hidden sm:flex"></div>
        ${titleHeader}
        <div class="px-4 sm:px-6 ${opts.title ? "pt-3.5" : "pt-5"} pb-5 max-h-[76vh] overflow-y-auto">${html}</div>
        <div class="pavilion-bamboo-rod"></div>
      `;
      ov.classList.remove("hidden");
      ov.classList.add("flex");
      if (window.lucide) lucide.createIcons();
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

    function setUiMode(mode) {
      SoundEngine.click();
      if (typeof stopRpgLoop === "function") stopRpgLoop();
      state.uiMode = mode === "simple" ? "simple" : "rpg";
      state.page = "hall";
      saveState();
      showToast(
        state.uiMode === "simple"
          ? "已離開 2D 小世界，切換為「簡潔介面模式」！"
          : "歡迎回到 2D 仙俠小世界！",
        state.uiMode === "simple" ? "bamboo" : "gold"
      );
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openLibrarySmart() {
      SoundEngine.click();
      const rpg = ensureRpgState();
      if (state.uiMode !== "simple" && !(state.page === "hall" && rpg.mapId === "library_indoor")) {
        state.page = "hall";
        rpgTeleport("library_indoor");
        showToast("已步入【藏經閣室內】，點擊發光典籍即可開始背單字！", "bamboo");
        return;
      }
      navigate("library");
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
        { id: "hall", label: state.uiMode === "simple" ? "宗門總覽" : "宗門主城", icon: "landmark" },
        { id: "library", label: "萬語天書", icon: "book-open" },
        { id: "custom", label: "功法殿", icon: "scroll-text" },
        { id: "study", label: "靜心修煉", icon: "sparkles" },
        { id: "trial", label: "秘境試煉", icon: "swords", badge: demonCount },
        { id: "cave", label: "專屬洞府", icon: "home" }
      ];

      return `
        <!-- Desktop Fixed Left Sidebar (Carved Jade-Lacquer Xianxia Frame) -->
        <aside class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 rpg-sidebar-lacquer text-cream z-30">
          <div class="p-5 border-b border-gold/25">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-xl rpg-avatar-ring overflow-hidden shrink-0">
                <img src="${ASSETS.sectToken}" alt="被單宗宗主令牌" class="w-full h-full object-cover" />
              </div>
              <div>
                <div class="font-xianxia font-bold text-base tracking-wide text-[#F6DE99] leading-tight">我要變成被單宗宗主</div>
                <div class="text-[11px] text-jade/80 mt-0.5">喵汪修仙錄・英文修煉界</div>
              </div>
            </div>
          </div>

          <!-- Mini Profile Parchment Crest -->
          <div class="p-3 mx-3 mt-4 rounded-2xl rpg-hud-plate flex items-center gap-3">
            <div class="w-12 h-12 rounded-full rpg-avatar-ring overflow-hidden shrink-0">
              ${renderCharacterAvatar(u.charId, u.breedId, "w-full h-full", "rounded-full")}
            </div>
            <div class="min-w-0">
              <div class="text-sm font-black truncate text-[#2B1B0A]">${escapeHtml(u.daoTitle)}</div>
              <div class="text-[11px] font-bold text-bamboo flex items-center gap-1">${realm.badge} ${realm.name}</div>
            </div>
          </div>

          <nav class="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
            ${navItems.map(item => {
              const active = state.page === item.id;
              return `
                <button onclick="navigate('${item.id}')" class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${active ? "jade-plaque-gold text-[#2B1A06] shadow-md" : "text-jade/85 hover:bg-white/10 hover:text-[#FFF8E4] border border-transparent hover:border-gold/25"}">
                  <span class="flex items-center gap-3">
                    <i data-lucide="${item.icon}" class="w-4 h-4 ${active ? "text-[#4A2E0B]" : "text-gold-light/85"}"></i>
                    ${item.label}
                  </span>
                  ${item.badge ? `<span class="px-2 py-0.5 text-[11px] rounded-full ${active ? "bg-[#6E2626] text-cream" : "bg-plum text-cream"} font-bold shadow-sm">${item.badge}</span>` : ""}
                </button>
              `;
            }).join("")}
          </nav>

          <div class="p-4 border-t border-gold/25 space-y-2">
            <button onclick="setUiMode('${state.uiMode === "simple" ? "rpg" : "simple"}')" class="w-full flex items-center justify-between px-3 py-2 rounded-xl ${state.uiMode === "simple" ? "jade-plaque-gold text-[#2B1A06] font-black shadow" : "bg-[#112A1E]/85 hover:bg-[#1B3F2D] border border-gold/40 text-jade/95 font-bold"} text-xs transition">
              <span class="flex items-center gap-2"><span>${state.uiMode === "simple" ? "🗺️" : "📋"}</span> ${state.uiMode === "simple" ? "進入 2D 小世界" : "切換簡潔介面"}</span>
              <span class="text-[10px] opacity-80">${state.uiMode === "simple" ? "RPG" : "簡潔"}</span>
            </button>
            <button onclick="toggleMute()" class="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#112A1E]/85 hover:bg-[#1B3F2D] border border-gold/40 text-xs text-jade/95 transition">
              <span class="flex items-center gap-2"><i data-lucide="${state.muted ? "volume-x" : "volume-2"}" class="w-4 h-4 text-gold-light"></i> 仙界音效</span>
              <span class="font-bold ${state.muted ? "text-cream/60" : "text-gold-light"}">${state.muted ? "已靜音" : "開啟中"}</span>
            </button>
            <div class="flex gap-2">
              <button onclick="navigate('create')" class="flex-1 px-2.5 py-1.5 rounded-xl border border-gold/35 bg-white/5 text-xs text-[#F6DE99] hover:bg-white/10 transition font-bold">重塑法相</button>
              <button onclick="logout()" class="flex-1 px-2.5 py-1.5 rounded-xl border border-jade/25 bg-white/5 text-xs text-jade/80 hover:bg-white/10 transition">登出</button>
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
            <button onclick="setUiMode('${state.uiMode === "simple" ? "rpg" : "simple"}')" class="text-[11px] font-bold px-2.5 py-1 rounded-lg ${state.uiMode === "simple" ? "jade-plaque-gold text-[#2B1A06]" : "border border-gold/40 text-gold-light"}">${state.uiMode === "simple" ? "🗺️ 2D世界" : "📋 簡潔"}</button>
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
        <div
          role="button"
          tabindex="0"
          aria-label="點擊畫面開啟遊戲"
          onclick="SoundEngine.ensure(); SoundEngine.playBgm('cover'); enterGameFromCover();"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();SoundEngine.ensure();SoundEngine.playBgm('cover');enterGameFromCover();}"
          class="relative min-h-[100dvh] w-full flex flex-col items-center justify-between overflow-x-hidden bg-cream select-none cursor-pointer page-enter group"
        >
          <!-- High-Res Unified Cover anchored to bottom so Cat King & Shiba feet are 100% visible -->
          <img src="${ASSETS.coverKeyVisual}" alt="我要變成被單宗宗主 遊戲主視覺" class="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none" />

          <!-- Subtle Ethereal Mist Glow in Upper Sky -->
          <div class="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#FAF6EE]/45 via-[#EBF5EE]/15 to-transparent pointer-events-none"></div>

          <!-- Custom Cute-Ethereal Xianxia SVG Title Logo tucked compactly in upper sky (clear of heroes) -->
          <div class="relative z-10 w-full max-w-xl mx-auto px-3 pt-1 sm:pt-2 flex flex-col items-center text-center animate-cloud-float pointer-events-none">
            <div class="relative w-full max-w-[295px] sm:max-w-[355px] flex flex-col items-center">
              <svg viewBox="0 0 600 185" class="w-full h-auto drop-shadow-[0_10px_22px_rgba(28,59,43,0.18)] overflow-visible" aria-label="我要變成被單宗宗主">
                <defs>
                  <linearGradient id="cloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.94" />
                    <stop offset="100%" stop-color="#F2EAD5" stop-opacity="0.88" />
                  </linearGradient>
                  <linearGradient id="goldRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#E8C670" stop-opacity="0.1" />
                    <stop offset="25%" stop-color="#E8C670" stop-opacity="0.9" />
                    <stop offset="50%" stop-color="#FFF5D6" stop-opacity="1" />
                    <stop offset="75%" stop-color="#C6993A" stop-opacity="0.9" />
                    <stop offset="100%" stop-color="#C6993A" stop-opacity="0.1" />
                  </linearGradient>
                  <linearGradient id="titleInk" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#2E5E42" />
                    <stop offset="55%" stop-color="#1C3B2B" />
                    <stop offset="100%" stop-color="#4A3419" />
                  </linearGradient>
                  <linearGradient id="crownGold" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#FFF0A8" />
                    <stop offset="50%" stop-color="#E5B94C" />
                    <stop offset="100%" stop-color="#B07B1E" />
                  </linearGradient>
                </defs>

                <!-- Ethereal Jade-Gold Swirling Qi Ribbon -->
                <path d="M40,122 Q150,165 300,138 T560,115" fill="none" stroke="url(#goldRibbon)" stroke-width="5" stroke-linecap="round" opacity="0.85" />
                <path d="M75,45 Q200,14 330,36 T525,48" fill="none" stroke="url(#goldRibbon)" stroke-width="3" stroke-linecap="round" opacity="0.7" />

                <!-- Fluffy Layered Auspicious Cloud Plaque -->
                <path d="M128,136 C90,136 68,116 74,94 C78,76 98,66 116,70 C124,44 156,30 188,40 C208,22 252,18 286,32 C314,16 364,18 392,38 C424,28 462,40 472,66 C496,62 522,76 524,98 C526,120 502,136 470,136 Z"
                  fill="url(#cloudGrad)" stroke="#D4AA4E" stroke-width="2.5" />

                <!-- Cute Hand-Drawn Golden Crown on Top-Right -->
                <g transform="translate(456, 16) rotate(14)">
                  <path d="M4,34 L0,10 L16,22 L28,2 L40,22 L56,10 L52,34 Z" fill="url(#crownGold)" stroke="#5C3D12" stroke-width="2.4" stroke-linejoin="round" />
                  <circle cx="28" cy="24" r="4.5" fill="#4F7D5A" stroke="#FFFDF6" stroke-width="1.4" />
                  <circle cx="14" cy="26" r="2.5" fill="#FFFDF6" />
                  <circle cx="42" cy="26" r="2.5" fill="#FFFDF6" />
                </g>

                <!-- Cute Hand-Drawn Bamboo Scroll Accent on Left -->
                <g transform="translate(76, 48) rotate(-14)">
                  <rect x="6" y="4" width="18" height="62" rx="6" fill="#F5E5C0" stroke="#7A5422" stroke-width="2.4" />
                  <rect x="3" y="0" width="24" height="8" rx="3" fill="#C6993A" stroke="#5C3D12" stroke-width="2" />
                  <rect x="3" y="62" width="24" height="8" rx="3" fill="#C6993A" stroke="#5C3D12" stroke-width="2" />
                  <line x1="15" y1="14" x2="15" y2="54" stroke="#8C6429" stroke-width="1.8" stroke-dasharray="4 4" />
                </g>

                <!-- Cute Hand-Drawn Cat Paw Seal on Bottom-Right -->
                <g transform="translate(476, 98) rotate(10)">
                  <circle cx="20" cy="22" r="10" fill="#F2B6B6" stroke="#7A4848" stroke-width="2" />
                  <circle cx="9" cy="11" r="4.2" fill="#F2B6B6" stroke="#7A4848" stroke-width="1.8" />
                  <circle cx="19" cy="7" r="4.5" fill="#F2B6B6" stroke="#7A4848" stroke-width="1.8" />
                  <circle cx="30" cy="10" r="4.2" fill="#F2B6B6" stroke="#7A4848" stroke-width="1.8" />
                </g>

                <!-- Twinkling 4-Point Celestial Sparkles -->
                <path d="M138,32 L141,40 L149,43 L141,46 L138,54 L135,46 L127,43 L135,40 Z" fill="#F5D77F" />
                <path d="M432,126 L434,132 L440,134 L434,136 L432,142 L430,136 L424,134 L430,132 Z" fill="#82C99B" />
                <circle cx="516" cy="56" r="3.5" fill="#F5D77F" />
                <circle cx="98" cy="128" r="3" fill="#82C99B" />

                <!-- Unified Traditional Chinese Title Text -->
                <text x="300" y="62" text-anchor="middle" class="font-xianxia-cute" font-size="25" font-weight="700" fill="#6E4E24" stroke="#FFFDF6" stroke-width="5" paint-order="stroke fill" letter-spacing="8">我要變成</text>
                <text x="300" y="118" text-anchor="middle" class="font-xianxia-brush" font-size="62" font-weight="700" fill="url(#titleInk)" stroke="#FFFDF6" stroke-width="9" paint-order="stroke fill" letter-spacing="6">被單宗宗主</text>

                <!-- Subtitle Jade-Gold Ribbon -->
                <rect x="155" y="138" width="290" height="30" rx="15" fill="#FFFDF6" fill-opacity="0.93" stroke="#C6993A" stroke-width="2" />
                <text x="300" y="158" text-anchor="middle" class="font-xianxia-cute" font-size="15" font-weight="700" fill="#2A4D38" letter-spacing="1.5">修仙不修英文，怎麼飛升上天？</text>
              </svg>
            </div>
          </div>

          <!-- Clean understated prompt at bottom edge below characters' feet (zero overlap!) -->
          <div class="relative z-10 w-full flex justify-center pb-4 sm:pb-6 pointer-events-none">
            <p class="animate-soft-blink font-xianxia text-sm sm:text-base font-bold tracking-[0.28em] text-[#1C3B2B] [text-shadow:0_0_8px_rgba(255,253,246,0.98),0_0_16px_rgba(255,253,246,0.95),0_1px_2px_rgba(255,255,255,1)]">
              點擊畫面 開啟遊戲
            </p>
          </div>
        </div>
      `;
    }

    // 1. 登入／註冊頁面（網站封面首頁）
    function renderAuth() {
      const isLogin = state.authTab === "login";

      return `
        <div class="min-h-screen relative flex flex-col justify-center py-8 px-4 overflow-hidden bg-ink-deep page-enter">
          <img src="${ASSETS.heroBg}" alt="被單宗山門" class="absolute inset-0 w-full h-full object-cover opacity-45" />
          <div class="absolute inset-0 bg-gradient-to-b from-ink-deep/80 via-ink/55 to-ink-deep/90"></div>

          <div class="relative z-10 max-w-4xl w-full mx-auto space-y-6">
            <div class="text-center flex flex-col items-center">
              <div class="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-ink/85 border border-gold/50 text-gold-light text-xs font-bold tracking-widest mb-2 shadow">
                <span>⛰️ 仙界山門開啟</span>
                <span>•</span>
                <span>喵汪修仙錄</span>
              </div>
              <h1 class="font-xianxia text-3xl md:text-4xl font-black text-cream tracking-wider drop-shadow">
                被單宗・山門入門處
              </h1>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div class="hidden md:flex md:col-span-3 flex-col items-center animate-float">
                <div class="relative flex flex-col items-center">
                  <div class="w-32 h-8 rounded-full bg-black/35 blur-md absolute -bottom-1"></div>
                  <img src="${(ASSETS.cutouts && ASSETS.cutouts.cat_orange) || ASSETS.catImg}" alt="喵喵大王" class="w-40 h-40 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] relative z-10" />
                </div>
                <span class="mt-2 px-3.5 py-1 rounded-full rpg-hud-plate text-[#3A240E] text-xs font-black">👑 喵喵大王鎮守</span>
              </div>

              <div class="md:col-span-6 xianxia-scroll-card rounded-2xl p-6 md:p-7 relative">
                <div class="sect-seal px-2 py-0.5 text-[11px] rounded absolute top-4 right-4">被單宗印</div>
                <div class="text-center mb-4">
                  <div class="text-xs font-bold text-bamboo tracking-widest">《宗門入門文書》</div>
                  <h2 class="font-xianxia text-xl font-bold text-ink mt-0.5">${state.user.hasCreatedChar && isLogin ? `歡迎歸來・${escapeHtml(state.user.daoTitle)}` : "驗證道號・領取仙籍"}</h2>
                  ${state.user.hasCreatedChar && isLogin ? `<p class="text-[11px] text-bamboo font-bold mt-1">已偵測到宗門仙籍，登入後將直接進入宗門系統</p>` : ""}
                </div>

                <div class="grid grid-cols-2 gap-2 p-1 bg-beige rounded-xl mb-5 border border-gold/30">
                  <button onclick="switchAuthTab('login')" class="py-2 rounded-lg text-sm font-bold transition ${isLogin ? "bg-ink text-gold-light shadow" : "text-ink/70 hover:text-ink"}">踏入仙門</button>
                  <button onclick="switchAuthTab('register')" class="py-2 rounded-lg text-sm font-bold transition ${!isLogin ? "bg-ink text-gold-light shadow" : "text-ink/70 hover:text-ink"}">拜入宗門</button>
                </div>

                <form onsubmit="handleAuthSubmit(event)" class="space-y-4">
                  <div>
                    <label class="block text-xs font-bold text-ink mb-1">宗門信箱 / 帳號</label>
                    <input id="authAccount" type="text" required value="${escapeHtml(state.user.account)}" placeholder="例：cat_master@xianxia.tw" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/35 focus:outline-none focus:border-gold text-sm" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-ink mb-1">山門暗號（密碼）</label>
                    <input id="authPass" type="password" required value="bedsheet888" placeholder="輸入山門暗號" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/35 focus:outline-none focus:border-gold text-sm" />
                  </div>
                  ${!isLogin ? `
                    <div>
                      <label class="block text-xs font-bold text-ink mb-1">立下入宗誓言（選填）</label>
                      <input id="authMotto" type="text" placeholder="我願天天背單字，早日成為被單宗宗主！" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/35 focus:outline-none focus:border-gold text-sm" />
                    </div>
                  ` : ""}
                  <button type="submit" class="w-full py-3 rounded-xl ${isLogin ? "jade-plaque-btn" : "jade-plaque-gold"} font-xianxia font-bold text-base tracking-wider">
                    ${isLogin ? (state.user.hasCreatedChar ? "✨ 登入直接進入宗門" : "✨ 踏入仙門") : "📜 拜入宗門（前往擇法相）"}
                  </button>
                  <button type="button" onclick="quickDemoEnter()" class="w-full py-2.5 rounded-xl bg-beige text-ink border border-gold/45 text-xs font-bold hover:bg-parchment transition">${state.user.hasCreatedChar ? "⚡ 免輸入直接回到宗門系統" : "⚡ 宗主快速試玩（免輸入直接進入）"}</button>
                </form>

                <div class="mt-4 text-center">
                  <button type="button" onclick="state.page='cover'; render();" class="text-xs text-charcoal/60 hover:text-ink underline">← 返回封面</button>
                </div>
              </div>

              <div class="hidden md:flex md:col-span-3 flex-col items-center animate-float" style="animation-delay:0.8s;">
                <div class="relative flex flex-col items-center">
                  <div class="w-32 h-8 rounded-full bg-black/35 blur-md absolute -bottom-1"></div>
                  <img src="${(ASSETS.cutouts && ASSETS.cutouts.dog_shiba) || ASSETS.dogImg}" alt="熱血小汪" class="w-40 h-40 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] relative z-10" />
                </div>
                <span class="mt-2 px-3.5 py-1 rounded-full rpg-hud-plate text-[#3A240E] text-xs font-black">⚔️ 熱血小汪護法</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function renderCreate() {
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const breeds = BREEDS[u.charId] || BREEDS.cat;
      const currBreed = getBreed(u.charId, u.breedId);
      const gear = UNIFIED_GEAR[u.charId] || UNIFIED_GEAR.cat;

      return `
        <div class="min-h-screen relative py-7 px-4 md:px-8 overflow-hidden bg-ink-deep page-enter">
          <img src="${ASSETS.heroBg}" alt="仙山展示台" class="absolute inset-0 w-full h-full object-cover opacity-25" />
          <div class="absolute inset-0 bg-gradient-to-b from-ink-deep/75 via-ink/55 to-ink-deep/85"></div>

          <div class="relative z-10 max-w-5xl mx-auto space-y-6">
            <div class="text-center">
              <span class="inline-block px-3.5 py-1 rounded-full bg-ink/85 border border-gold/50 text-xs font-bold tracking-widest text-gold-light">Step 1・仙山重塑仙骨</span>
              <h1 class="font-xianxia text-3xl md:text-4xl font-bold text-cream mt-2 drop-shadow">選擇你的本命法相</h1>
              <p class="text-sm text-jade/85 mt-1">挑選「喵喵大王」或「熱血小汪」流派與品種，率領靈寵踏上被單宗修仙之路！</p>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <!-- Left: Immortal Mountain Pedestal + Aura Ring -->
              <div class="lg:col-span-5 xianxia-card gold-border-glow rounded-3xl p-6 flex flex-col items-center text-center justify-center relative overflow-hidden">
                <div class="relative flex items-center justify-center mb-4">
                  <div class="w-52 h-52 rounded-full border-2 border-dashed border-gold/60 aura-ring absolute"></div>
                  <div class="w-44 h-44 rounded-full bg-gold/15 blur-xl absolute"></div>
                  <div class="relative animate-float z-10">
                    ${renderCharacterAvatar(u.charId, currBreed.id, "w-44 h-44", "rounded-3xl")}
                  </div>
                </div>
                <div class="px-5 py-1 rounded-full bg-ink text-gold-light text-xs font-bold border border-gold/50 mb-2">✨ 仙山法相展示台</div>
                <h2 class="font-xianxia text-2xl font-bold text-ink">${escapeHtml(u.daoTitle || "被單真君")}</h2>
                <div class="text-xs font-bold text-bamboo mt-0.5">${char.name}（${currBreed.name}）・${escapeHtml(u.charName || "糰子")}</div>
                <div class="mt-3 p-3 rounded-xl bg-beige/85 border border-gold/25 text-xs text-charcoal/80 leading-relaxed w-full">
                  ${char.slogan}
                </div>
                <div class="mt-3 px-3 py-2 rounded-xl bg-jade/60 border border-bamboo/30 text-xs text-ink font-medium w-full">
                  <div>統一宗門配件：${gear.icon} <b>${gear.name}</b></div>
                  <div class="text-[11px] text-charcoal/70 mt-0.5">${gear.desc}</div>
                </div>
              </div>

              <!-- Right: Class, Title & Pet Controls -->
              <div class="lg:col-span-7 xianxia-scroll-card rounded-3xl p-6 space-y-5">
                <div>
                  <label class="block text-xs font-bold text-ink mb-2">1. 選擇兩大流派主角</label>
                  <div class="grid grid-cols-2 gap-3">
                    ${Object.values(CHARACTERS).map(c => {
                      const active = u.charId === c.id;
                      const previewImg = BREEDS[c.id][0].img;
                      return `
                        <button type="button" onclick="selectChar('${c.id}')" class="p-3.5 rounded-2xl border-2 text-left transition flex items-center gap-3 ${active ? "border-gold bg-cream shadow-md ring-2 ring-bamboo/30" : "border-gold/25 bg-beige/70 hover:bg-cream"}">
                          <img src="${previewImg}" alt="${c.name}" class="w-14 h-14 rounded-xl object-cover border border-gold/40 bg-cream shrink-0" />
                          <div class="min-w-0">
                            <div class="font-xianxia font-bold text-ink">${c.name}</div>
                            <div class="text-[11px] text-bamboo font-medium">${c.role}</div>
                            <div class="text-[10px] text-charcoal/65 truncate mt-0.5">${c.personality}</div>
                          </div>
                        </button>
                      `;
                    }).join("")}
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-bold text-ink mb-1">2. 主角小名</label>
                    <input id="inputCharName" type="text" value="${escapeHtml(u.charName)}" oninput="updateUserField('charName', this.value)" placeholder="例如：橘丸、阿柴" class="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/35 focus:outline-none focus:border-gold text-sm" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-ink mb-1">3. 宗門道號</label>
                    <div class="flex gap-2">
                      <input id="inputDaoTitle" type="text" value="${escapeHtml(u.daoTitle)}" oninput="updateUserField('daoTitle', this.value)" placeholder="例如：被單真君" class="flex-1 px-3.5 py-2.5 rounded-xl bg-cream border border-bamboo/35 focus:outline-none focus:border-gold text-sm" />
                      <button type="button" onclick="randomizeDaoTitle()" class="px-3 py-2 rounded-xl bg-beige border border-gold/45 text-xs font-bold text-ink hover:bg-parchment shrink-0">🎲 隨機</button>
                    </div>
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-bold text-ink mb-2">4. 挑選同行靈寵</label>
                  <div class="grid grid-cols-3 gap-2.5">
                    ${PETS.map(p => {
                      const active = u.petId === p.id;
                      return `
                        <button type="button" onclick="selectPet('${p.id}')" class="p-2.5 rounded-xl border text-center transition ${active ? "border-gold bg-cream shadow ring-2 ring-bamboo/30" : "border-gold/20 bg-beige/65 hover:bg-cream"}">
                          <img src="${p.img}" alt="${p.name}" class="w-12 h-12 rounded-xl object-cover mx-auto mb-1.5 border border-gold/40 bg-cream" />
                          <div class="text-xs font-bold text-ink truncate">${p.name.split("「")[0]}</div>
                          <div class="text-[10px] text-charcoal/65 truncate">${p.species}</div>
                        </button>
                      `;
                    }).join("")}
                  </div>
                </div>

                <button type="button" onclick="confirmCharacter()" class="w-full py-3.5 rounded-2xl jade-plaque-btn font-xianxia text-lg font-bold tracking-wider">
                  🏯 拜入山門・開啟修仙人生
                </button>
              </div>
            </div>

            <!-- Bottom: 6 Breed Choices for Selected Class -->
            <div class="xianxia-card rounded-3xl p-5">
              <div class="flex items-center justify-between mb-3">
                <h3 class="font-xianxia text-lg font-bold text-ink">5. 挑選「${char.name}」外觀品種（全流派共 12 種造型）</h3>
                <span class="text-xs text-bamboo font-bold">目前選擇：${currBreed.name}</span>
              </div>
              <div class="grid grid-cols-3 sm:grid-cols-6 gap-3">
                ${breeds.map(b => {
                  const active = currBreed.id === b.id;
                  return `
                    <button type="button" onclick="selectBreed('${b.id}')" class="p-2.5 rounded-2xl border-2 text-center transition ${active ? "border-gold bg-cream shadow-md ring-2 ring-bamboo/30 scale-[1.03]" : "border-gold/20 bg-beige/70 hover:bg-cream"}">
                      <img src="${b.img}" alt="${b.name}" class="w-16 h-16 rounded-xl object-cover mx-auto border border-gold/40 bg-cream" />
                      <div class="text-xs font-bold text-ink mt-1.5">${b.name}</div>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function clearIntroTimers() {
      if (window._introTypeTimer) { clearInterval(window._introTypeTimer); window._introTypeTimer = null; }
      if (window._introAutoTimer) { clearTimeout(window._introAutoTimer); window._introAutoTimer = null; }
      if (window._cutsceneRaf) { cancelAnimationFrame(window._cutsceneRaf); window._cutsceneRaf = null; }
    }

    function getDramaEpisodes(u, char, npcMap) {
      const pet = PETS.find(p => p.id === u.petId) || PETS[0];
      const spider = MONSTERS.find(m => m.id === "spider") || MONSTERS[0];
      const roach = MONSTERS.find(m => m.id === "roach") || MONSTERS[1];
      const heroCut = (typeof CUTOUT_ASSETS !== "undefined" && CUTOUT_ASSETS[`${u.charId === "dog" ? "dog" : "cat"}_${u.breedId || (u.charId === "dog" ? "shiba" : "orange")}`]);
      const playerImg = heroCut || getBreed(u.charId, u.breedId).img;
      const cut = (k, fb) => (typeof CUTOUT_ASSETS !== "undefined" && CUTOUT_ASSETS[k]) ? CUTOUT_ASSETS[k] : fb;
      const npcCut = (id) => cut(`npc_${id}`, npcMap[id]?.img || "");
      const petImg = cut(`pet_${pet.id}`, pet.img);
      const spiderImg = cut("mon_spider", spider.img);
      const roachImg = cut("mon_roach", roach.img);
      return [
        {
          id: 1,
          title: "開場動畫：踏入多乨宗・被單宗開宗",
          subtitle: "五幕 RPG 過場動畫",
          reqRealm: 0,
          scenes: [
            {
              act: "第一幕：抵達多乨宗",
              videoSrc: "assets/videos/act1.mp4",
              bg: ASSETS.mapDuoshi,
              cam: "cam-push",
              fxMode: "leaves",
              banner: "第一幕・抵達多乨宗山門",
              actors: [
                { id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-walk-left", speaking: true }
              ],
              speaker: "旁白 / " + escapeHtml(u.daoTitle),
              tag: "初入仙途",
              text: `雲海翻騰、仙山聳立——${escapeHtml(u.daoTitle)} 終於來到修仙界最大的培育宗門「多乨宗」山門前！`
            },
            {
              act: "第二、三幕：拜見宗主與領取令牌",
              videoSrc: "assets/videos/act2_3.mp4",
              videoJumpStep: 3,
              bg: ASSETS.mapHallIndoor,
              cam: "cam-pan",
              fxMode: "qi",
              banner: "第二幕・拜見多乨宗宗主",
              actors: [
                { id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-walk-left", speaking: false },
                { id: "master", name: "多乨宗宗主", img: npcCut("duoshi_master"), enter: "actor-breath", speaking: true }
              ],
              speaker: "多乨宗宗主",
              tag: "多乨宗掌門",
              text: "歡迎來到多乨宗！本宗規定：凡修為達到門檻的弟子，皆可獲賜一座專屬小宗門。但若怠慢修煉，所有權隨時會被挑戰奪走！"
            },
            {
              act: "第三幕：獲得宗門",
              bg: ASSETS.mapHallIndoor,
              cam: "cam-zoom",
              fxMode: "sparks",
              showToken: true,
              titleOverlay: "被單宗",
              banner: "第三幕・賜予宗主令牌",
              actors: [
                { id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-breath", speaking: false },
                { id: "master", name: "多乨宗宗主", img: npcCut("duoshi_master"), enter: "actor-breath", speaking: true }
              ],
              speaker: "多乨宗宗主",
              tag: "分封儀式",
              text: "你已符合最低資格！這枚發光的【被單宗令牌】便交予你——從今日起，「被單宗」就正式由你掌管！"
            },
            {
              act: "第四幕：危機提醒",
              videoSrc: "assets/videos/act4.mp4",
              bg: ASSETS.mapCave,
              cam: "cam-zoom",
              fxMode: "danger",
              sting: true,
              banner: "第四幕・宗門危機四伏",
              actors: [
                { id: "rival", name: "林傲天", img: npcCut("lin_aotian"), enter: "actor-walk-left", speaking: true },
                { id: "spider", name: spider.name, img: spiderImg, enter: "monster-skitter", speaking: true },
                { id: "roach", name: roach.name, img: roachImg, enter: "monster-skitter", speaking: false }
              ],
              speaker: "林傲天 & 秘境妖獸",
              tag: "競爭與妖獸威脅",
              text: "若敢偷懶不背英文單字，不僅林傲天等弟子會前來踢館奪宗，蛛蛛俠與飛天小蟑更會趁虛而入、佔據你的山門！"
            },
            {
              act: "第五幕：正式成為宗主",
              videoSrc: "assets/videos/act5.mp4",
              bg: ASSETS.mapBedsheetLv1,
              cam: "cam-push",
              fxMode: "sparks",
              titleOverlay: "被單宗，正式開宗！",
              banner: "第五幕・被單宗，正式開宗！",
              actors: [
                { id: "wang", name: "王小胖", img: npcCut("wang_xiaopang"), enter: "actor-walk-left", speaking: false },
                { id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-breath", speaking: true },
                { id: "yao", name: "蘇小藥", img: npcCut("su_xiaoyao"), enter: "actor-walk-right", speaking: false }
              ],
              speaker: `${char.name}・${escapeHtml(u.daoTitle)}`,
              tag: "新任被單宗宗主",
              text: "雖然建築舊了些，但我們有一條祖傳被單與滿腔熱血！弟子們，隨我一起背單字、護宗門，向修仙界巔峰前進！"
            }
          ]
        },
        {
          id: 2,
          title: "第 2 集：被單宗開宗・炸爐風波",
          subtitle: "修繕宗門・天外靈文煉丹",
          reqRealm: 0,
          scenes: [
            { act: "初抵宗門", bg: ASSETS.mapBedsheetLv1, cam: "cam-pan", fxMode: "leaves", actors: [{ id: "wang", name: "王小胖", img: npcCut("wang_xiaopang"), enter: "actor-walk-left", speaking: true }], speaker: "王小胖", tag: "被單宗弟子", text: "宗主大人！宗門屋頂還漏風，不過我已經把祖傳被單鋪好，還蒸了熱包子等您！" },
            { act: "煉丹炸爐", bg: ASSETS.mapHallIndoor, cam: "cam-zoom", fxMode: "danger", sting: true, actors: [{ id: "yao", name: "蘇小藥", img: npcCut("su_xiaoyao"), enter: "monster-skitter", speaking: true }, { id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-breath", speaking: false }], speaker: "蘇小藥", tag: "被單宗丹師", text: "哇啊啊又炸爐了！我把藥方上的『explore（探索）』看成『explode（爆炸）』啦！" },
            { act: "神祕商隊", bg: ASSETS.mapLibraryIndoor, cam: "cam-push", fxMode: "sparks", showToken: true, actors: [{ id: "baibao", name: "百寶道人", img: npcCut("baibao_daoist"), enter: "actor-walk-right", speaking: true }], speaker: "百寶道人", tag: "雲遊商人", text: "嘿嘿，多背《萬語天書》就能提升宗門穩定度，連「功法殿」都能自創秘笈喔！" }
          ]
        },
        {
          id: 3,
          title: "第 3 集：妖獸來襲・被單保衛戰",
          subtitle: "蛛蛛俠與飛天小蟑出沒",
          reqRealm: 0,
          scenes: [
            { act: "妖獸挑釁", bg: ASSETS.mapCave, cam: "cam-zoom", fxMode: "danger", sting: true, actors: [{ id: "spider", name: spider.name, img: spiderImg, enter: "monster-skitter", speaking: true }, { id: "roach", name: roach.name, img: roachImg, enter: "monster-skitter", speaking: false }], speaker: spider.name, tag: "秘境妖獸", text: "嘶嘶～答不出英文單字的人類，全部給我乖乖被文法絲線綁起來當點心吧！" },
            { act: "靈寵護主", bg: ASSETS.mapCave, cam: "cam-push", fxMode: "sparks", actors: [{ id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-breath", speaking: false }, { id: "pet", name: pet.name, img: petImg, enter: "actor-walk-right", speaking: true }], speaker: pet.name, tag: "同行靈寵", text: pet.id === "alpaca" ? "呸呸！區區小蜘蛛也敢撒野？看本神獸用神聖口水淨化你！" : "嗚嗷！有本靈寵和宗主大人並肩作戰，再多心魔單字都不怕！" }
          ]
        },
        {
          id: 4,
          title: "第 4 集：宗門大比・林傲天踢館",
          subtitle: "多乨宗弟子排名爭奪戰",
          reqRealm: 1,
          scenes: [
            { act: "戰書送達", bg: ASSETS.mapBedsheetLv1, cam: "cam-pan", fxMode: "danger", sting: true, actors: [{ id: "rival", name: "林傲天", img: npcCut("lin_aotian"), enter: "actor-walk-left", speaking: true }, { id: "qing", name: "蘇清寒", img: npcCut("su_qinghan"), enter: "actor-breath", speaking: false }], speaker: "林傲天", tag: "多乨宗天驕", text: `好你個 ${escapeHtml(u.daoTitle)}！聽說被單宗最近靈氣大漲？今日我帶着鐵鍋宗、摸魚宗道友來見識見識！` },
            { act: "單字交鋒", bg: ASSETS.mapBedsheetLv1, cam: "cam-zoom", fxMode: "sparks", titleOverlay: "被單宗連擊破敵！", actors: [{ id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-breath", speaking: true }, { id: "rival", name: "林傲天", img: npcCut("lin_aotian"), enter: "actor-breath", speaking: false }], speaker: `${char.name}・${escapeHtml(u.daoTitle)}`, tag: "被單宗宗主", text: "多背的每一個單字都是我的修為，這座被單宗誰也搶不走！" }
          ]
        },
        {
          id: 5,
          title: "第 5 集：被單宗崛起・名震仙界",
          subtitle: "最終章・萬語飛升之路",
          reqRealm: 2,
          scenes: [
            { act: "名震仙界", bg: ASSETS.mapBedsheetLv1, cam: "cam-push", fxMode: "sparks", showToken: true, titleOverlay: "被單宗・名震仙界！", actors: [{ id: "master", name: "多乨宗宗主", img: npcCut("duoshi_master"), enter: "actor-breath", speaking: true }, { id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-walk-left", speaking: false }], speaker: "多乨宗宗主", tag: "多乨宗掌門", text: `精彩！${escapeHtml(u.daoTitle)}竟能將小小被單宗經營得萬象更新，連飛天宗與錢來宗都前來取經！` },
            { act: "共赴飛升", bg: ASSETS.caveBg, cam: "cam-pan", fxMode: "sparks", actors: [{ id: "player", name: escapeHtml(u.daoTitle), img: playerImg, enter: "actor-breath", speaking: true }, { id: "yao", name: "蘇小藥", img: npcCut("su_xiaoyao"), enter: "actor-breath", speaking: false }, { id: "wang", name: "王小胖", img: npcCut("wang_xiaopang"), enter: "actor-breath", speaking: false }], speaker: `${char.name}・${escapeHtml(u.daoTitle)}`, tag: "被單宗宗主", text: "謝謝大家！只要每天在《萬語天書》修煉幾個單字，我們終將一起飛升成仙！" }
          ]
        }
      ];
    }

    function renderIntro() {
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const npcMap = Object.fromEntries(NPCS.map(n => [n.id, n]));
      const episodes = getDramaEpisodes(u, char, npcMap);
      const epId = state.introEp || 1;
      const ep = episodes.find(e => e.id === epId) || episodes[0];
      const script = ep.scenes;
      const step = Math.min(state.introStep || 0, script.length - 1);
      const autoPlay = state.introAuto !== false;
      const cur = script[step];
      const maxPlayStep = (typeof state.introEndStep === 'number') ? Math.min(script.length - 1, state.introEndStep) : (script.length - 1);
      const isLast = step >= maxPlayStep;

      setTimeout(() => runIntroEffects(cur, isLast, autoPlay, ep), 25);

      return `
        <div class="min-h-screen relative flex flex-col justify-between overflow-hidden bg-[#07100B] page-enter">
          <!-- Top Cinema Controls & Episode Strip -->
          <div class="relative z-30 bg-[#153123]/95 border-b-2 border-gold/55 px-3 md:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
            <div class="flex items-center gap-2 min-w-0">
              <img src="${ASSETS.sectToken}" alt="令牌" class="w-7 h-7 rounded-lg object-cover border border-gold/65 shrink-0" />
              <span class="font-xianxia text-gold-light text-xs md:text-sm font-bold truncate">${ep.title}</span>
            </div>
            <div class="flex items-center gap-1.5 overflow-x-auto">
              ${episodes.map(e => `
                <button onclick="selectDramaEpisode(${e.id})" class="px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${e.id === ep.id ? "jade-plaque-gold text-ink-deep" : "bg-cream/10 text-cream/80 hover:bg-cream/20 border border-gold/25"}">
                  ${e.id === 1 ? "開場動畫" : `第${e.id}集`}
                </button>
              `).join("")}
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button onclick="toggleIntroAuto()" class="px-2.5 py-1 rounded-full bg-cream/15 hover:bg-cream/25 border border-gold/45 text-gold-light text-xs font-bold transition">
                ${autoPlay ? "⏸ 暫停" : "▶ 自動"}
              </button>
              <button onclick="skipIntroStory()" class="px-2.5 py-1 rounded-full bg-cream/15 hover:bg-cream/25 border border-gold/45 text-cream text-xs font-bold transition">
                ⏭️ 跳過動畫
              </button>
            </div>
          </div>

          <!-- LAYER 1: Centered Xianxia Cinema Frame (max-w-980px 16:9, crisp ~1:1 native playback!) -->
          <div class="relative flex-1 flex flex-col items-center justify-center overflow-hidden px-3 py-4 sm:px-6 sm:py-6 bg-[radial-gradient(ellipse_at_center,_#183124_0%,_#09140E_72%,_#050A07_100%)]">
            <!-- Ornate Xianxia Dark-Gold Cinema Viewport -->
            <div class="relative w-full max-w-[980px] aspect-video rounded-2xl overflow-hidden border-2 border-gold/75 shadow-[0_0_50px_rgba(0,0,0,0.85),0_0_24px_rgba(232,198,112,0.22)] ring-1 ring-gold-light/30 bg-black flex flex-col items-center justify-center">
              <!-- Subtle Golden Corner Accents -->
              <span class="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-gold-light/80 rounded-tl z-40"></span>
              <span class="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-gold-light/80 rounded-tr z-40"></span>
              <span class="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-gold-light/80 rounded-bl z-40"></span>
              <span class="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-gold-light/80 rounded-br z-40"></span>
            ${cur.videoSrc ? `
              <video id="cutsceneVideo" src="${cur.videoSrc}" autoplay muted playsinline preload="auto"
                onloadeddata="onCutsceneVideoLoaded()"
                oncanplay="onCutsceneVideoLoaded()"
                onended="onCutsceneVideoEnded(${cur.videoJumpStep || 'null'})"
                onerror="onCutsceneVideoError()"
                class="absolute inset-0 w-full h-full object-contain z-30 opacity-0 transition-opacity duration-300 bg-black"></video>
            ` : ""}
            <div id="cutsceneFallbackLayer" class="absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-500">
            <img key="${ep.id}-${step}" src="${cur.bg}" alt="過場場景" class="absolute inset-0 w-full h-full object-cover opacity-75 ${cur.cam || 'cam-push'}" />
            <div class="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 pointer-events-none"></div>
            <div class="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-cream/15 via-jade/10 to-transparent blur-xl mist-drift pointer-events-none"></div>

            <!-- LAYER 3A: Cutscene Particle FX Canvas (Mist / Leaves / Token Sparks) -->
            <canvas id="cutsceneFxCanvas" class="absolute inset-0 w-full h-full pointer-events-none z-10"></canvas>

            <!-- Top Act Banner -->
            ${cur.banner ? `
              <div class="relative z-20 mb-3 px-6 py-1 rounded-md scroll-rod-banner font-xianxia font-bold text-xs md:text-sm tracking-widest">
                ${cur.banner}
              </div>
            ` : ""}

            <!-- LAYER 2: Multi-Actor Animated Stage + Floating Token -->
            <div class="relative z-20 w-full max-w-4xl px-4 flex flex-col items-center justify-center">
              ${cur.showToken ? `
                <div class="mb-3 flex flex-col items-center token-levitate">
                  <div class="p-1.5 rounded-3xl bg-gradient-to-br from-gold-light via-gold to-bronze shadow-[0_0_36px_rgba(232,198,112,0.9)]">
                    <img src="${ASSETS.sectToken}" alt="被單宗宗主令牌" class="w-24 h-24 md:w-28 md:h-28 rounded-2xl object-cover" />
                  </div>
                </div>
              ` : ""}

              ${cur.titleOverlay ? `
                <div class="mb-3 px-7 py-2 rounded-2xl bg-[#163425]/92 border-2 border-gold/85 shadow-[0_0_30px_rgba(232,198,112,0.5)] title-stamp">
                  <div class="font-xianxia text-2xl md:text-4xl font-black text-gold-light tracking-widest">${cur.titleOverlay}</div>
                </div>
              ` : ""}

              <div class="flex items-end justify-center gap-4 sm:gap-8 md:gap-12 flex-wrap">
                ${(cur.actors || []).map(a => `
                  <div class="flex flex-col items-center ${a.enter || 'actor-breath'} ${a.speaking ? 'actor-speaking' : 'actor-listening'}">
                    <div class="relative">
                      <img src="${a.img}" alt="${a.name}" class="h-36 sm:h-44 md:h-52 w-auto max-w-[190px] object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)] ${a.speaking ? 'scale-105 brightness-105' : 'opacity-85 scale-95'} transition-all duration-300 actor-breath" />
                    </div>
                    <span class="mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${a.speaking ? 'bg-gold text-ink-deep shadow' : 'bg-[#173626]/90 text-cream border border-gold/45'}">${a.name}</span>
                  </div>
                `).join("")}
              </div>
            </div>
            </div>
            </div>
          </div>

          <!-- LAYER 3B: Ancient Tome Parchment Subtitle Scroll -->
          <div class="relative z-30 tome-subtitle-scroll px-4 py-3.5 md:py-4">
            <div class="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 mb-1">
                  <span class="px-3 py-0.5 rounded-lg bg-[#1D4430] border border-gold/75 text-[#F8DF95] font-xianxia font-black text-xs shadow-sm">${cur.speaker}</span>
                  <span class="text-[11px] font-bold text-[#6E461B]">${cur.act || cur.tag}</span>
                  <span class="text-[11px] font-bold text-[#4F7D5A] ml-auto sm:ml-2">卷 ${step + 1} / ${script.length}</span>
                </div>
                <p id="introSubtitleText" class="text-sm md:text-base font-bold text-[#24190C] leading-relaxed"></p>
              </div>
              <button onclick="nextIntroLine()" class="px-5 py-2.5 rounded-xl ${isLast ? "jade-plaque-gold font-black" : "jade-plaque-btn font-bold"} text-xs md:text-sm tracking-wider shrink-0 self-end sm:self-center">
                ${isLast ? "🏯 進入宗門主城！" : "展開下卷 ▶"}
              </button>
            </div>
          </div>
        </div>
      `;
    }
    function toggleRpgMapPopover() {
      SoundEngine.click();
      const el = document.getElementById("rpgMapPopover");
      if (el) el.classList.toggle("hidden");
    }

    function toggleRpgPadDrawer() {
      SoundEngine.click();
      const el = document.getElementById("rpgPadDrawer");
      if (el) el.classList.toggle("hidden");
    }

    // Bespoke Hand-Painted Studio RPG SVG Icons (Reference-Matched)
    const RPG_SVG_ICONS = {
      crystal: `<svg viewBox="0 0 32 32" class="w-5 h-5 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" aria-hidden="true">
        <defs>
          <linearGradient id="gemA" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#C8F4FF"/><stop offset="45%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#0369A1"/></linearGradient>
          <linearGradient id="gemB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="100%" stop-color="#38BDF8" stop-opacity="0.1"/></linearGradient>
        </defs>
        <polygon points="16,2 27,11 23,29 9,29 5,11" fill="url(#gemA)" stroke="#0C4A6E" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="16,2 22,11 16,29 10,11" fill="#7DD3FC" opacity="0.55"/>
        <polygon points="16,2 22,11 16,13 10,11" fill="url(#gemB)"/>
        <path d="M5,11 L27,11" stroke="#E0F2FE" stroke-width="1" opacity="0.8"/>
      </svg>`,
      coin: `<svg viewBox="0 0 32 32" class="w-5 h-5 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" aria-hidden="true">
        <defs>
          <radialGradient id="coinG" cx="35%" cy="28%" r="70%"><stop offset="0%" stop-color="#FFF7C2"/><stop offset="52%" stop-color="#F2B830"/><stop offset="100%" stop-color="#B4690E"/></radialGradient>
        </defs>
        <circle cx="16" cy="16" r="13" fill="url(#coinG)" stroke="#6B3D08" stroke-width="2"/>
        <circle cx="16" cy="16" r="9.4" fill="none" stroke="#FFF2B2" stroke-width="1.2" opacity="0.85"/>
        <polygon points="16,9 18.1,13.3 22.8,14 19.4,17.2 20.2,21.8 16,19.6 11.8,21.8 12.6,17.2 9.2,14 13.9,13.3" fill="#FFF7D6" stroke="#8C4F08" stroke-width="1" stroke-linejoin="round"/>
      </svg>`,
      bag: `<svg viewBox="0 0 40 40" class="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_2px_2px_rgba(48,26,6,0.38)]" aria-hidden="true">
        <defs>
          <linearGradient id="bagBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#DE9E54"/><stop offset="100%" stop-color="#9A5C22"/></linearGradient>
          <linearGradient id="bagFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F2BF74"/><stop offset="100%" stop-color="#B9732C"/></linearGradient>
        </defs>
        <path d="M14,10 C14,6 26,6 26,10" fill="none" stroke="#5C3410" stroke-width="3" stroke-linecap="round"/>
        <rect x="8" y="12" width="24" height="21" rx="6" fill="url(#bagBody)" stroke="#542E0E" stroke-width="2.2"/>
        <path d="M8,16 C8,12 32,12 32,16 L30,22 C24,25 16,25 10,22 Z" fill="url(#bagFlap)" stroke="#542E0E" stroke-width="2" stroke-linejoin="round"/>
        <rect x="13" y="19" width="3.5" height="9" rx="1.5" fill="#F6D57A" stroke="#542E0E" stroke-width="1.3"/>
        <rect x="23.5" y="19" width="3.5" height="9" rx="1.5" fill="#F6D57A" stroke="#542E0E" stroke-width="1.3"/>
        <circle cx="20" cy="23.5" r="2.2" fill="#FFF2B8" stroke="#542E0E" stroke-width="1.2"/>
      </svg>`,
      quest: `<svg viewBox="0 0 40 40" class="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_2px_2px_rgba(48,26,6,0.38)]" aria-hidden="true">
        <defs>
          <linearGradient id="scrP" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFFDF5"/><stop offset="100%" stop-color="#E7CE98"/></linearGradient>
        </defs>
        <rect x="10" y="7" width="22" height="5" rx="2.5" fill="#B57A34" stroke="#542E0E" stroke-width="1.8"/>
        <path d="M12,11 L29,11 L27,31 L10,31 Z" fill="url(#scrP)" stroke="#542E0E" stroke-width="2" stroke-linejoin="round"/>
        <rect x="7" y="29" width="22" height="5" rx="2.5" fill="#C98D3E" stroke="#542E0E" stroke-width="1.8"/>
        <line x1="15" y1="16" x2="25" y2="16" stroke="#7A5224" stroke-width="2" stroke-linecap="round"/>
        <line x1="14.5" y1="21" x2="24" y2="21" stroke="#7A5224" stroke-width="2" stroke-linecap="round"/>
        <line x1="14" y1="26" x2="20" y2="26" stroke="#7A5224" stroke-width="2" stroke-linecap="round"/>
        <circle cx="24" cy="26" r="3" fill="#C63B2F" stroke="#6B1D16" stroke-width="1.2"/>
      </svg>`,
      library: `<svg viewBox="0 0 40 40" class="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_2px_2px_rgba(48,26,6,0.38)]" aria-hidden="true">
        <defs>
          <linearGradient id="cupG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFF2A6"/><stop offset="55%" stop-color="#EAB338"/><stop offset="100%" stop-color="#A86B14"/></linearGradient>
        </defs>
        <path d="M10,12 C6,12 6,20 12,21" fill="none" stroke="#6B3F0C" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M30,12 C34,12 34,20 28,21" fill="none" stroke="#6B3F0C" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M11,9 L29,9 L27,21 C26,26 14,26 13,21 Z" fill="url(#cupG)" stroke="#5C340A" stroke-width="2" stroke-linejoin="round"/>
        <rect x="17.5" y="24.5" width="5" height="5" fill="#D99A26" stroke="#5C340A" stroke-width="1.6"/>
        <rect x="12.5" y="29" width="15" height="4.5" rx="2" fill="url(#cupG)" stroke="#5C340A" stroke-width="1.8"/>
        <polygon points="20,12.5 21.5,15.5 24.8,16 22.4,18.2 23,21.5 20,19.9 17,21.5 17.6,18.2 15.2,16 18.5,15.5" fill="#FFFBEB" stroke="#8C520C" stroke-width="0.9"/>
      </svg>`,
      trial: `<svg viewBox="0 0 40 40" class="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_2px_2px_rgba(48,26,6,0.38)]" aria-hidden="true">
        <defs>
          <linearGradient id="swG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF9D6"/><stop offset="50%" stop-color="#8FE3A8"/><stop offset="100%" stop-color="#2E7D52"/></linearGradient>
        </defs>
        <path d="M9,9 L27,27 L24,30 L6,12 Z" fill="url(#swG)" stroke="#234A34" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M31,9 L13,27 L16,30 L34,12 Z" fill="url(#swG)" stroke="#234A34" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="22" y1="29" x2="31" y2="20" stroke="#EAB338" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="18" y1="29" x2="9" y2="20" stroke="#EAB338" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="29.5" cy="29.5" r="2.6" fill="#F6D57A" stroke="#5C340A" stroke-width="1.4"/>
        <circle cx="10.5" cy="29.5" r="2.6" fill="#F6D57A" stroke="#5C340A" stroke-width="1.4"/>
      </svg>`,
      settings: `<svg viewBox="0 0 40 40" class="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_2px_2px_rgba(48,26,6,0.38)]" aria-hidden="true">
        <defs>
          <radialGradient id="gearG" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FFFDF5"/><stop offset="60%" stop-color="#E7CE98"/><stop offset="100%" stop-color="#A87432"/></radialGradient>
        </defs>
        <path d="M17,5 L23,5 L24,9.5 L28,11.2 L32,8.8 L35.5,12.5 L33,16.5 L34.5,20.5 L38,22 L38,26 L34,27.5 L32.2,31.2 L34.5,35 L31,37.8 L27,35.2 L23,36.8 L21.8,39 L18.2,39 L17,36.8 L13,35.2 L9,37.8 L5.5,35 L7.8,31.2 L6,27.5 L2,26 L2,22 L5.5,20.5 L7,16.5 L4.5,12.5 L8,8.8 L12,11.2 L16,9.5 Z" transform="translate(0,-1.5) scale(0.96) translate(0.8,0.8)" fill="url(#gearG)" stroke="#542E0E" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="20" cy="20" r="6.2" fill="#FFFDF5" stroke="#542E0E" stroke-width="2.2"/>
        <circle cx="20" cy="20" r="2.6" fill="#C99232"/>
      </svg>`,
      drama: `<svg viewBox="0 0 32 32" class="w-5 h-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]" aria-hidden="true">
        <rect x="4" y="7" width="24" height="19" rx="4" fill="#C9453B" stroke="#59221A" stroke-width="1.8"/>
        <path d="M4,12 L28,12" stroke="#F6D57A" stroke-width="2"/>
        <polygon points="13.5,15.5 21.5,19.5 13.5,23.5" fill="#FFF7D6" stroke="#59221A" stroke-width="1.3" stroke-linejoin="round"/>
      </svg>`,
      roster: `<svg viewBox="0 0 32 32" class="w-5 h-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]" aria-hidden="true">
        <rect x="6" y="4" width="20" height="24" rx="4" fill="#FFF8E2" stroke="#6B4216" stroke-width="1.8"/>
        <circle cx="16" cy="13" r="4" fill="#E89B4C" stroke="#5C340E" stroke-width="1.5"/>
        <path d="M10,23 C10,19 22,19 22,23" fill="#4F8F69" stroke="#264D36" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`,
      compass: `<svg viewBox="0 0 32 32" class="w-5 h-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]" aria-hidden="true">
        <circle cx="16" cy="16" r="11" fill="#E9F7EE" stroke="#36664B" stroke-width="2"/>
        <polygon points="16,7 19.5,16 16,25 12.5,16" fill="#DC4C3E" stroke="#59221A" stroke-width="1.2" stroke-linejoin="round"/>
        <polygon points="16,16 19.5,16 16,25 12.5,16" fill="#F2C864" stroke="#59221A" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="16" cy="16" r="2" fill="#FFFDF5"/>
      </svg>`,
      soundOn: `<svg viewBox="0 0 32 32" class="w-5 h-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]" aria-hidden="true">
        <path d="M6,12 L12,12 L19,7 L19,25 L12,20 L6,20 Z" fill="#EAB338" stroke="#5C340A" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M22.5,12 C24.8,14 24.8,18 22.5,20" fill="none" stroke="#2D6E4B" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M25.5,9 C29,12.5 29,19.5 25.5,23" fill="none" stroke="#2D6E4B" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
      soundOff: `<svg viewBox="0 0 32 32" class="w-5 h-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]" aria-hidden="true">
        <path d="M6,12 L12,12 L19,7 L19,25 L12,20 L6,20 Z" fill="#B8A992" stroke="#5C4C3A" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M22,12 L28,20 M28,12 L22,20" stroke="#B93B2F" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,
      simpleUi: `<svg viewBox="0 0 32 32" class="w-5 h-5 drop-shadow">
        <rect x="6" y="5" width="20" height="22" rx="3.5" fill="#FBF2DA" stroke="#6B4212" stroke-width="1.8"/>
        <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="#4F8A61" stroke="#2D573A" stroke-width="1.2"/>
        <path d="M17 11.2 L23 11.2 M17 13.8 L21.5 13.8" stroke="#6B4212" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="9.5" y="17.5" width="5" height="5" rx="1" fill="#F0B84C" stroke="#7A4C0E" stroke-width="1.2"/>
        <path d="M17 19.2 L23 19.2 M17 21.8 L21.5 21.8" stroke="#6B4212" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`,
    };

    function renderSimpleHall() {
      const u = state.user;
      const realm = getCurrentRealm();
      const nextRealm = REALMS[u.realmIndex + 1];
      const pct = nextRealm ? Math.min(100, Math.round(((u.xp - realm.minXp) / (realm.maxXp - realm.minXp)) * 100)) : 100;
      const readyBreak = canBreakthrough();
      const rpg = ensureRpgState();
      const sectLv = Math.max(1, Math.min(4, rpg.sectLevel || 1));
      const totalWordsCount = TOEIC_WORDS.length;
      const masteredCount = Object.values(state.mastery || {}).filter(v => v === "familiar").length;
      const demonCount = getHeartDemonWords().length;
      const recent = state.recentDeck;

      const cards = [
        {
          fn: "navigate('library')",
          icon: "📖",
          badge: `${totalWordsCount.toLocaleString()} 字`,
          title: "藏經閣・萬語天書",
          desc: "完整收錄國中小、英檢、高中與多益分級主題單字，一鍵開啟修煉。",
          accent: "from-[#E6F4EA] to-[#F7FBF8] border-[#4F7D5A]/35"
        },
        {
          fn: "navigate('custom')",
          icon: "📜",
          badge: `${(state.customBooks || []).length} 本秘笈`,
          title: "功法殿・自創單字本",
          desc: "自訂專屬單字庫、匯入 Excel／試算表，並支援邀請碼與同門分享。",
          accent: "from-[#FFF6E5] to-[#FFFCF5] border-[#C6993A]/40"
        },
        {
          fn: "navigate('study')",
          icon: "✨",
          badge: "4 種模式",
          title: "靜心修煉台",
          desc: "翻卡記憶、聽音辨字、拼字鍛造、連線配對，紮實累積修為。",
          accent: "from-[#EEF3FF] to-[#F9FBFF] border-[#4A6FA5]/35"
        },
        {
          fn: "navigate('trial')",
          icon: "⚔️",
          badge: demonCount ? `${demonCount} 心魔` : "實戰試煉",
          title: "秘境試煉場",
          desc: "迎戰蛛蛛俠與飛天小蟑，專攻易錯心魔詞並贏取靈石獎勵。",
          accent: "from-[#FDECEC] to-[#FFF9F9] border-[#B44A4A]/35"
        },
        {
          fn: "navigate('cave')",
          icon: "🐾",
          badge: `已精通 ${masteredCount}`,
          title: "專屬洞府・靈獸園",
          desc: "檢視個人修煉紀錄、靈寵陪伴與宗門成長里程碑。",
          accent: "from-[#F4EFE6] to-[#FCF9F2] border-[#8A5E2B]/35"
        },
        {
          fn: "startIntroStory()",
          icon: "🎬",
          badge: "5 集短劇",
          title: "宗門小劇場",
          desc: "重溫初入多乨宗、接過被單宗宗主令與開山立宗的精彩劇情。",
          accent: "from-[#F6EEFF] to-[#FBF8FF] border-[#7B5EA7]/35"
        }
      ];

      return `
        <div class="space-y-6">
          <!-- Hero Parchment Status Card -->
          <section class="relative overflow-hidden rounded-3xl rpg-hud-plate p-5 sm:p-7 shadow-xl border-2 border-[#B88B44]/60">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div class="flex items-center gap-4 min-w-0">
                <button onclick="navigate('cave')" class="relative shrink-0 group" title="前往專屬洞府">
                  <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-full rpg-avatar-ring overflow-hidden flex items-center justify-center group-hover:scale-105 transition">
                    ${renderCharacterAvatar(u.charId, u.breedId, "w-full h-full", "rounded-full")}
                  </div>
                  <span class="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full rpg-lv-badge text-[11px] font-black whitespace-nowrap">Lv.${u.realmIndex + 1}</span>
                </button>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h1 class="font-xianxia text-2xl sm:text-3xl font-black text-[#2B1A06] truncate">${escapeHtml(u.daoTitle)}</h1>
                    <span class="px-2.5 py-0.5 rounded-full bg-[#244A34] text-[#F6DE99] text-xs font-bold">${realm.badge} ${realm.name}</span>
                    ${readyBreak ? `<button onclick="triggerBreakthrough()" class="px-3 py-1 rounded-full jade-plaque-gold text-xs font-black animate-pulse shadow">⚡ 立即突破</button>` : ""}
                  </div>
                  <p class="text-xs sm:text-sm text-[#5C4426] mt-1 font-medium">簡潔修煉介面模式・專注背單字與宗門管理，隨時可切換回 2D 仙俠小世界。</p>
                  <div class="mt-3 max-w-md">
                    <div class="flex justify-between text-xs font-bold text-[#5C4426] mb-1">
                      <span>修為進度（${realm.title}）</span>
                      <span>${u.xp}${nextRealm ? ` / ${realm.maxXp}` : " MAX"}</span>
                    </div>
                    <div class="h-3 rounded-full rpg-xp-track overflow-hidden">
                      <div class="h-full rpg-xp-fill rounded-full transition-all duration-500" style="width:${pct}%"></div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2.5 shrink-0">
                <button onclick="setUiMode('rpg')" class="px-5 py-3 rounded-2xl jade-plaque-gold text-[#2B1A06] text-sm font-black shadow-lg hover:brightness-105 active:scale-[0.98] transition flex items-center justify-center gap-2">
                  <span>🗺️</span>
                  <span>進入 2D 仙俠小世界</span>
                </button>
                <div class="flex flex-wrap items-center justify-center md:justify-end gap-2 text-xs font-bold">
                  <button onclick="openRpgShopModal()" class="px-3 py-1.5 rounded-xl bg-[#20392B] text-[#FFF8E4] border border-[#C6993A]/50 hover:brightness-110 transition">💎 靈石 ${rpg.spiritStones || 0}</button>
                  <button onclick="openSectBuildModal()" class="px-3 py-1.5 rounded-xl bg-[#20392B] text-[#FFF8E4] border border-[#C6993A]/50 hover:brightness-110 transition">🪵 靈木 ${rpg.wood ?? 12}</button>
                  <button onclick="openSectBuildModal()" class="px-3 py-1.5 rounded-xl bg-[#20392B] text-[#F6DE99] border border-[#C6993A]/50 hover:brightness-110 transition">🏯 被單宗 Lv.${sectLv}</button>
                </div>
              </div>
            </div>
          </section>

          ${recent ? `
            <div class="rounded-2xl bg-[#1A3527] text-[#FFF8E4] px-5 py-3.5 border border-[#C6993A]/45 shadow flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="text-xl">🔥</span>
                <div class="min-w-0">
                  <div class="text-[11px] text-[#A8D5B5] font-bold">接續上次修煉</div>
                  <div class="text-sm font-black truncate">${escapeHtml(recent.title)}</div>
                </div>
              </div>
              <button onclick="startStudyDeck('${escapeJs(recent.type)}','${escapeJs(recent.id)}','${escapeJs(recent.title)}')" class="px-4 py-2 rounded-xl jade-plaque-gold text-[#2B1A06] text-xs font-black shadow hover:brightness-105 transition">繼續背單字 →</button>
            </div>
          ` : ""}

          <!-- Core 6-Card Cultivation Grid -->
          <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            ${cards.map(c => `
              <button onclick="${c.fn}" class="text-left p-5 rounded-2xl bg-gradient-to-br ${c.accent} border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition group flex flex-col justify-between">
                <div>
                  <div class="flex items-center justify-between gap-2 mb-2.5">
                    <span class="w-11 h-11 rounded-2xl bg-white/85 border border-[#C6993A]/30 flex items-center justify-center text-2xl shadow-sm group-hover:scale-105 transition">${c.icon}</span>
                    <span class="px-2.5 py-1 rounded-full bg-white/85 border border-[#8A5E2B]/20 text-[11px] font-black text-[#4A3214]">${c.badge}</span>
                  </div>
                  <h2 class="font-xianxia text-lg font-black text-[#2B1A06] group-hover:text-bamboo transition">${c.title}</h2>
                  <p class="text-xs text-[#5C4426]/90 mt-1.5 leading-relaxed">${c.desc}</p>
                </div>
                <div class="mt-4 text-xs font-black text-bamboo flex items-center gap-1">
                  <span>前往</span>
                  <span class="group-hover:translate-x-1 transition">→</span>
                </div>
              </button>
            `).join("")}
          </section>

          <!-- Compact Utility Action Bar -->
          <section class="rounded-2xl bg-[#FFFDF7] border border-[#C6993A]/35 p-4 shadow-sm">
            <div class="text-xs font-black text-[#5C4426] mb-3">宗門快捷工具</div>
            <div class="flex flex-wrap gap-2.5">
              <button onclick="openRpgBagModal()" class="px-3.5 py-2 rounded-xl bg-[#F8F1E1] hover:bg-[#F2E5C8] border border-[#B88B44]/40 text-xs font-bold text-[#3A240E] transition">🎒 宗門背包</button>
              <button onclick="openRpgQuestModal()" class="px-3.5 py-2 rounded-xl bg-[#F8F1E1] hover:bg-[#F2E5C8] border border-[#B88B44]/40 text-xs font-bold text-[#3A240E] transition">📋 宗門任務</button>
              <button onclick="openSectBuildModal()" class="px-3.5 py-2 rounded-xl bg-[#F8F1E1] hover:bg-[#F2E5C8] border border-[#B88B44]/40 text-xs font-bold text-[#3A240E] transition">🏯 宗門建設</button>
              <button onclick="openRpgShopModal()" class="px-3.5 py-2 rounded-xl bg-[#F8F1E1] hover:bg-[#F2E5C8] border border-[#B88B44]/40 text-xs font-bold text-[#3A240E] transition">🏪 百寶商店</button>
              <button onclick="openSectStoryModal()" class="px-3.5 py-2 rounded-xl bg-[#F8F1E1] hover:bg-[#F2E5C8] border border-[#B88B44]/40 text-xs font-bold text-[#3A240E] transition">📜 宗門人物誌</button>
              <button onclick="openAudioSettingsModal()" class="px-3.5 py-2 rounded-xl bg-[#F8F1E1] hover:bg-[#F2E5C8] border border-[#B88B44]/40 text-xs font-bold text-[#3A240E] transition">🔊 音效設定</button>
            </div>
          </section>
        </div>
      `;
    }


    function renderHall() {
      if (state.uiMode === "simple") {
        if (typeof stopRpgLoop === "function") stopRpgLoop();
        return renderSimpleHall();
      }
      const u = state.user;
      const realm = getCurrentRealm();
      const nextRealm = REALMS[u.realmIndex + 1];
      const pct = nextRealm ? Math.min(100, Math.round(((u.xp - realm.minXp) / (realm.maxXp - realm.minXp)) * 100)) : 100;
      const readyBreak = canBreakthrough();
      const rpg = ensureRpgState();
      const curMap = RPG_MAPS[rpg.mapId] || RPG_MAPS.duoshi_sect;
      const sectLv = Math.max(1, Math.min(4, rpg.sectLevel || 1));
      const curMapBg = curMap.id === "bedsheet_sect" ? ASSETS[`mapBedsheetLv${sectLv}`]
        : curMap.id === "sect_hall_indoor" ? ASSETS.mapHallIndoor
        : curMap.id === "library_indoor" ? ASSETS.mapLibraryIndoor
        : curMap.id === "adventure_forest" ? ASSETS.mapForest
        : curMap.id === "spider_cave" ? ASSETS.mapCave
        : curMap.id === "parallel_world" ? ASSETS.mapBedsheetLv2
        : ASSETS.mapDuoshi;
      const activeQ = RPG_QUEST_DEFS.find(q => (rpg.quests[q.id] || "available") !== "done") || RPG_QUEST_DEFS[0];
      const activeProg = activeQ ? getQuestProgress(activeQ) : 0;
      const hasQuestAlert = RPG_QUEST_DEFS.some(q => {
        const st = rpg.quests[q.id] || "available";
        return st === "available" || (st === "active" && getQuestProgress(q) >= q.target);
      });
      const shortMapName = curMap.name.replace("被單宗・", "被單宗·").replace("多乨宗・", "多乨宗·");

      setTimeout(() => startPhaserRpgWorld(), 30);

      return `
        <div class="relative w-full h-[calc(100vh-14px)] min-h-[540px] rounded-2xl overflow-hidden border-[3px] border-[#9E7030] shadow-[0_20px_54px_rgba(8,14,10,0.58)] bg-[#13281D] select-none">
          <!-- Full-Screen Crisp HiDPI 16:9 Hand-Painted RPG World Canvas -->
          <canvas id="rpgWorldCanvas" width="1376" height="768" class="w-full h-full object-cover cursor-grab active:cursor-grabbing block"></canvas>

          <!-- ===============================================================
               TOP-LEFT HUD: Reference-Matched Bronze Portrait + Gems + Dark Quest
               =============================================================== -->
          <div class="absolute top-3 left-3 z-30 flex flex-col gap-2.5 pointer-events-none max-w-[calc(100vw-130px)]">
            <div class="flex flex-wrap items-center gap-2.5 pointer-events-auto">
              <!-- Overlapping Bronze-Gold Portrait Ring + Curved Parchment Plaque -->
              <div class="flex items-center">
                <button onclick="navigate('cave')" class="relative z-10 shrink-0 group" title="前往個人洞府">
                  <div class="w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-full rpg-avatar-ring overflow-hidden flex items-center justify-center group-hover:scale-105 transition">
                    ${renderCharacterAvatar(u.charId, u.breedId, "w-full h-full", "rounded-full")}
                  </div>
                  <span class="absolute -bottom-1 left-0 px-2 py-0.5 rounded-full rpg-lv-badge text-[10px] font-black leading-none tracking-wide">Lv.${u.realmIndex + 1}</span>
                </button>
                <div class="-ml-5 pl-7 pr-4 py-1.5 rpg-hud-plate min-w-[172px] sm:min-w-[206px]">
                  <div class="flex items-center justify-between gap-2">
                    <div class="font-xianxia font-black text-[15px] sm:text-base text-[#2E1A07] leading-tight truncate">${escapeHtml(u.daoTitle)}</div>
                    ${readyBreak ? `<button onclick="triggerBreakthrough()" class="px-2 py-0.5 rounded-full jade-plaque-gold text-[10px] font-black animate-pulse shrink-0">⚡ 突破</button>` : ""}
                  </div>
                  <div class="text-[11px] font-bold text-[#614829] mt-0.5 leading-tight">${realm.name}・${realm.title.slice(0, 6)}</div>
                  <div class="mt-1.5 relative h-[15px] rounded-full rpg-xp-track overflow-hidden flex items-center">
                    <div class="h-full rpg-xp-fill rounded-full transition-all duration-500" style="width:${pct}%"></div>
                    <span class="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.88)]">
                      修為 ${u.xp}${nextRealm ? ` / ${realm.maxXp}` : " MAX"}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Translucent Dark-Slate Currency Pills with Bespoke SVG Gem & Coin -->
              <div class="flex items-center gap-2">
                <button onclick="openRpgShopModal()" class="rpg-currency-pill rounded-full pl-1.5 pr-1.5 py-1 flex items-center gap-1.5 text-[#FFFDF7] text-xs sm:text-[13px] font-black hover:brightness-110 transition" title="前往百寶商店">
                  ${RPG_SVG_ICONS.crystal}
                  <span class="min-w-[24px] text-center tracking-wide">${rpg.spiritStones || 0}</span>
                  <span class="w-4 h-4 rounded-full rpg-currency-plus flex items-center justify-center text-[11px] font-black leading-none">+</span>
                </button>
                <button onclick="openSectBuildModal()" class="rpg-currency-pill rounded-full pl-1.5 pr-1.5 py-1 flex items-center gap-1.5 text-[#FFFDF7] text-xs sm:text-[13px] font-black hover:brightness-110 transition" title="重建與升級被單宗（靈木）">
                  ${RPG_SVG_ICONS.coin}
                  <span class="min-w-[24px] text-center tracking-wide">${rpg.wood ?? 12}</span>
                  <span class="w-4 h-4 rounded-full rpg-currency-plus flex items-center justify-center text-[11px] font-black leading-none">+</span>
                </button>
                <button onclick="openSectBuildModal()" class="hidden sm:flex rpg-currency-pill rounded-full px-3 py-1 items-center gap-1.5 text-[#FBE39E] text-xs font-black hover:brightness-110 transition">
                  <span>🏯</span><span>被單宗 Lv.${sectLv}</span>
                </button>
              </div>
            </div>

            <!-- Translucent Dark-Ink Main Quest Banner (Reference Style) -->
            ${activeQ ? `
              <button onclick="openRpgQuestModal()" class="pointer-events-auto text-left px-3 py-2 rounded-r-xl rounded-l-md rpg-quest-banner max-w-[248px] hover:brightness-110 transition group">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5">
                    <span class="w-5 h-5 rounded-full bg-gradient-to-b from-[#FFE072] to-[#DA9822] border border-[#6E420E] text-[#361F05] text-xs font-black flex items-center justify-center shadow">!</span>
                    <span class="text-xs font-black text-[#FCE08B] tracking-wider [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]">主線任務</span>
                  </div>
                  <span class="w-4 h-4 rounded-full bg-white/15 text-[#FCE08B] text-[10px] font-black flex items-center justify-center group-hover:translate-x-0.5 transition">›</span>
                </div>
                <div class="text-xs font-bold text-[#FFFDF7] truncate mt-1 [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]">${activeQ.title}</div>
                <div class="text-[11px] font-bold text-[#A5E8B3] mt-0.5 [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]">修煉進度 (${activeProg}/${activeQ.target})</div>
              </button>
            ` : ""}
          </div>

          <!-- ===============================================================
               TOP-RIGHT HUD: Hand-Painted Medallions + Ornate Circular Minimap
               =============================================================== -->
          <div class="absolute top-3 right-3 z-30 flex flex-col items-end gap-2">
            <div class="flex items-start gap-2.5">
              <!-- Quick Circular Medallions with Bespoke Hand-Painted SVG Icons -->
              <div class="hidden sm:flex items-center gap-2 pt-1">
                ${[
                  { fn: "startIntroStory()", svg: RPG_SVG_ICONS.drama, label: "劇場", alert: true },
                  { fn: "openSectStoryModal()", svg: RPG_SVG_ICONS.roster, label: "人物", alert: false },
                  { fn: "toggleRpgMapPopover()", svg: RPG_SVG_ICONS.compass, label: "傳送", alert: false },
                  { fn: "toggleMute()", svg: state.muted ? RPG_SVG_ICONS.soundOff : RPG_SVG_ICONS.soundOn, label: state.muted ? "靜音" : "音效", alert: false },
                  { fn: "setUiMode('simple')", svg: RPG_SVG_ICONS.simpleUi, label: "簡潔", alert: false }
                ].map(item => `
                  <button onclick="${item.fn}" class="group relative flex flex-col items-center">
                    <div class="w-11 h-11 rounded-full rpg-top-icon-btn flex items-center justify-center">
                      ${item.svg}
                    </div>
                    ${item.alert ? `<span class="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#DC2626] border border-[#FFF8E6] text-white text-[8px] font-black flex items-center justify-center shadow">!</span>` : ""}
                    <span class="-mt-1 relative z-10 text-[10px] font-black rpg-hud-label tracking-wide">${item.label}</span>
                  </button>
                `).join("")}
              </div>

              <!-- Ornate Bronze-Gold Circular Compass Minimap Medallion -->
              <button onclick="toggleRpgMapPopover()" class="relative flex flex-col items-center group" title="點擊開啟全宗門地圖傳送">
                <div class="relative w-[84px] h-[84px] sm:w-[98px] sm:h-[98px] rounded-full rpg-minimap-ring overflow-hidden bg-ink flex items-center justify-center">
                  <img src="${curMapBg}" alt="小地圖" class="w-full h-full object-cover opacity-95 group-hover:scale-110 transition duration-300" />
                  <div class="absolute inset-0 bg-radial from-transparent via-transparent to-black/30 pointer-events-none"></div>
                  <!-- Live Moving Golden Diamond Player Marker -->
                  <span id="rpgMinimapDot" style="left:${Math.max(12, Math.min(88, Math.round((rpg.x / RPG_WORLD_W) * 100)))}%;top:${Math.max(14, Math.min(86, Math.round((rpg.y / RPG_WORLD_H) * 100)))}%;" class="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 bg-gradient-to-br from-[#FFF6BF] to-[#E59B24] border-2 border-[#5C3408] shadow-[0_0_10px_rgba(255,224,112,0.95)] transition-all duration-100 pointer-events-none"></span>
                </div>
                <!-- Top Compass N Cap -->
                <span class="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-4 rounded-full bg-[#3A2714] border border-[#EBC56B] text-[#FFF3CE] text-[9px] font-black flex items-center justify-center shadow">N</span>
                <!-- Bottom Curved Parchment Map Scroll Plaque -->
                <span id="rpgMapNameHeader" class="-mt-3.5 relative z-10 px-3 py-0.5 rounded-full rpg-minimap-banner text-[10px] sm:text-[11px] font-black max-w-[116px] truncate">${shortMapName}</span>
              </button>
            </div>

            <!-- Collapsible Parchment Map Teleport Drawer -->
            <div id="rpgMapPopover" class="hidden w-64 rounded-2xl rpg-hud-plate p-3 shadow-2xl text-left">
              <div class="flex items-center justify-between pb-1.5 mb-2 border-b border-[#8A5E2B]/25">
                <span class="text-xs font-black text-[#3A240E] flex items-center gap-1"><i data-lucide="map" class="w-3.5 h-3.5 text-bamboo"></i> 宗門傳送陣</span>
                <button onclick="toggleRpgMapPopover()" class="text-xs font-bold text-[#7A5224] hover:text-ink">✕</button>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                ${Object.values(RPG_MAPS).map(m => {
                  const isCur = m.id === curMap.id;
                  const locked = m.reqRealm && (u.realmIndex || 0) < m.reqRealm;
                  const lbl = m.name.replace("被單宗・", "").replace("多乨宗・", "").split("・")[0];
                  return `
                    <button onclick="rpgTeleport('${m.id}')" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-left truncate transition ${isCur ? "jade-plaque-gold text-[#2B1A06]" : "bg-[#FFFBF0]/85 hover:bg-[#FFFDF7] text-[#3A240E] border border-[#B88B44]/45"}">
                      ${locked ? "🔒 " : isCur ? "📍 " : ""}${lbl}
                    </button>
                  `;
                }).join("")}
              </div>
              <div class="sm:hidden flex items-center justify-between gap-1.5 mt-2.5 pt-2 border-t border-[#8A5E2B]/20">
                <button onclick="startIntroStory()" class="flex-1 py-1 rounded-lg jade-plaque-btn text-[10px] font-bold">🎬 劇場</button>
                <button onclick="openSectStoryModal()" class="flex-1 py-1 rounded-lg bg-[#FFFBF0] border border-[#B88B44]/50 text-[#3A240E] text-[10px] font-bold">📜 人物</button>
                <button onclick="toggleMute()" class="flex-1 py-1 rounded-lg bg-[#FFFBF0] border border-[#B88B44]/50 text-[#3A240E] text-[10px] font-bold">${state.muted ? "🔇 靜音" : "🔊 音效"}</button>
                <button onclick="setUiMode('simple')" class="flex-1 py-1 rounded-lg bg-[#FFFBF0] border border-[#B88B44]/50 text-[#3A240E] text-[10px] font-bold">📋 簡潔</button>
              </div>
            </div>
          </div>

          <!-- FLOATING INTERACT PROMPT (Center Top) -->
          <button id="rpgInteractPrompt" onclick="rpgInteract()" class="hidden absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full jade-plaque-gold text-xs md:text-sm font-black shadow-2xl z-30 animate-bounce"></button>

          <!-- ===============================================================
               BOTTOM-LEFT HUD: Translucent System Ticker + Toggleable D-Pad
               =============================================================== -->
          <div class="absolute bottom-3 left-3 z-30 flex flex-col items-start gap-2">
            <!-- Compact Parchment Touch D-Pad -->
            <div id="rpgPadDrawer" class="md:hidden grid grid-cols-3 gap-1 w-24 h-24 p-1.5 rounded-2xl rpg-dpad-scroll">
              <div></div>
              <button onmousedown="rpgPadMove(0,-1)" onmouseup="rpgPadMove(0,0)" onmouseleave="rpgPadMove(0,0)" ontouchstart="event.preventDefault();rpgPadMove(0,-1)" ontouchend="rpgPadMove(0,0)" class="rounded-lg rpg-dpad-btn text-xs font-bold flex items-center justify-center">▲</button>
              <div></div>
              <button onmousedown="rpgPadMove(-1,0)" onmouseup="rpgPadMove(0,0)" onmouseleave="rpgPadMove(0,0)" ontouchstart="event.preventDefault();rpgPadMove(-1,0)" ontouchend="rpgPadMove(0,0)" class="rounded-lg rpg-dpad-btn text-xs font-bold flex items-center justify-center">◀</button>
              <button onclick="rpgInteract()" class="rounded-lg jade-plaque-gold text-[#2B1A06] text-[10px] font-black flex items-center justify-center">互動</button>
              <button onmousedown="rpgPadMove(1,0)" onmouseup="rpgPadMove(0,0)" onmouseleave="rpgPadMove(0,0)" ontouchstart="event.preventDefault();rpgPadMove(1,0)" ontouchend="rpgPadMove(0,0)" class="rounded-lg rpg-dpad-btn text-xs font-bold flex items-center justify-center">▶</button>
              <div></div>
              <button onmousedown="rpgPadMove(0,1)" onmouseup="rpgPadMove(0,0)" onmouseleave="rpgPadMove(0,0)" ontouchstart="event.preventDefault();rpgPadMove(0,1)" ontouchend="rpgPadMove(0,0)" class="rounded-lg rpg-dpad-btn text-xs font-bold flex items-center justify-center">▼</button>
              <div></div>
            </div>

            <!-- Reference-Style Translucent Dark-Slate System Ticker Bar -->
            <div class="flex items-center gap-2">
              <div class="rpg-system-ticker rounded-full pl-2 pr-5 py-1.5 flex items-center gap-2 text-[#FFFDF7] text-xs shadow-lg max-w-[70vw] sm:max-w-md">
                <span class="w-5 h-5 rounded-full bg-gradient-to-b from-[#60C5FF] to-[#1D78D8] border border-[#D8F3FF] text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow">!</span>
                <span id="rpgSystemTickerText" class="truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.7)]">系統：歡迎來到【${curMap.name}】！WASD 移動・點擊建築或按 E 互動</span>
              </div>
              <button onclick="toggleRpgPadDrawer()" class="hidden md:flex rpg-currency-pill rounded-full px-2.5 py-1.5 text-[11px] font-bold text-[#FBE39E] hover:brightness-110 transition items-center gap-1" title="顯示／隱藏虛擬方向鍵">
                <i data-lucide="gamepad-2" class="w-3.5 h-3.5"></i>
                <span>搖桿</span>
              </button>
              <button onclick="setUiMode('simple')" class="flex rpg-currency-pill rounded-full px-3 py-1.5 text-[11px] font-bold text-[#FFF8E4] hover:brightness-110 transition items-center gap-1 shrink-0" title="離開 2D 小世界，改用簡潔介面">
                <span>📋</span>
                <span>離開 2D 世界</span>
              </button>
            </div>
          </div>

          ${curMap.id === "spider_cave" ? `
            <!-- Reference-Matched Spider Cave Stage Info Signboard -->
            <div class="hidden sm:block absolute left-3 top-[224px] z-20 w-[196px] rounded-2xl rpg-hud-plate p-3 shadow-xl text-left">
              <div class="font-xianxia font-black text-sm text-[#341E08] border-b border-[#8A5E2B]/30 pb-1 mb-1.5 flex items-center gap-1.5">
                <span>🕷️</span><span>關卡資訊</span>
              </div>
              <div class="space-y-1 text-[11px] font-bold text-[#4A2E0B]">
                <div>敵人：蛛蛛俠・蜘蛛女王</div>
                <div>推薦：築基期・普通</div>
                <div class="text-[#235E3B]">獎勵：修為、靈石、裝備</div>
              </div>
            </div>
            <!-- Reference-Matched Golden "進入秘境" CTA Button -->
            <button onclick="navigate('trial')" class="absolute bottom-[92px] sm:bottom-[104px] right-3 z-30 px-5 py-2.5 rounded-2xl jade-plaque-gold border-2 border-[#FFF3C4] text-[#2B1A06] font-xianxia font-black text-sm sm:text-base shadow-[0_10px_28px_rgba(232,184,72,0.55)] hover:scale-105 active:scale-95 transition flex items-center gap-2">
              <span>⚔️</span><span>進入秘境</span>
            </button>
          ` : ""}

          <!-- ===============================================================
               BOTTOM-RIGHT HUD: 5 Sculpted Gold-Rimmed RPG Action Medallions
               =============================================================== -->
          <div class="absolute bottom-3 right-3 z-30 flex items-center gap-2 sm:gap-3">
            ${[
              { fn: "openRpgBagModal()", svg: RPG_SVG_ICONS.bag, label: "背包", alert: false },
              { fn: "openRpgQuestModal()", svg: RPG_SVG_ICONS.quest, label: "任務", alert: hasQuestAlert },
              { fn: "openLibrarySmart()", svg: RPG_SVG_ICONS.library, label: "藏經閣", alert: false },
              { fn: "navigate('trial')", svg: RPG_SVG_ICONS.trial, label: "試煉", alert: getHeartDemonWords().length > 0 },
              { fn: "openAudioSettingsModal()", svg: RPG_SVG_ICONS.settings, label: "設定", alert: false }
            ].map(btn => `
              <button onclick="${btn.fn}" class="group relative flex flex-col items-center">
                <div class="w-[54px] h-[54px] sm:w-[62px] sm:h-[62px] rounded-full rpg-medallion-btn flex items-center justify-center">
                  ${btn.svg}
                </div>
                ${btn.alert ? `<span class="absolute -top-0.5 right-0 w-4 h-4 rounded-full bg-[#DC2626] border-2 border-[#FFF8E6] text-white text-[9px] font-black flex items-center justify-center shadow">!</span>` : ""}
                <span class="-mt-2.5 relative z-10 text-[11px] sm:text-xs font-black rpg-hud-label tracking-wider">${btn.label}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }

    function renderLibrary() {
      const topics = getTopicsSummary();
      const q = state.libraryFilter.search.trim().toLowerCase();
      const lv = state.libraryFilter.level;
      const totalWordsCount = TOEIC_WORDS.length;
      const totalMasteredCount = Object.values(state.mastery).filter(v => v === "familiar").length;

      const filteredTopics = topics.filter(t => {
        if (lv !== "all" && !t.level.includes(lv)) return false;
        if (!q) return true;
        if (t.name.toLowerCase().includes(q)) return true;
        return t.words.some(w => w.word.toLowerCase().includes(q) || w.zh.includes(q));
      });

      const levels = [
        { key: "all", label: "全部秘笈" },
        { key: "國中小2000單", label: "📖 國中小2000單" },
        { key: "英檢初級", label: "🌿 英檢初級" },
        { key: "英檢中級", label: "⚔️ 英檢中級" },
        { key: "英檢中高級", label: "🔥 英檢中高級" },
        { key: "高中參考詞彙", label: "🎓 高中參考詞彙" },
        { key: "生活實用", label: "🌱 生活實用" },
        { key: "600分", label: "600分・煉氣入門" },
        { key: "800分", label: "800分・築基金丹" },
        { key: "900分", label: "900分・進階宗師" },
        { key: "片語秘笈", label: "📘 片語秘笈" }
      ];

      const getSpineColor = (levelStr) => {
        if (levelStr.includes("900") || levelStr.includes("中高級")) return "#A0463C";
        if (levelStr.includes("800") || levelStr.includes("高中") || levelStr.includes("中級")) return "#B88428";
        if (levelStr.includes("片語")) return "#5D4B82";
        return "#3B7A57";
      };

      return `
        <div class="space-y-5">
          <!-- Scenic Hand-Painted 2D World Library Header -->
          <div class="xianxia-scenic-banner p-5 md:p-7">
            <img src="${ASSETS.libraryBg}" alt="萬語天書藏經閣" class="absolute inset-0 w-full h-full object-cover opacity-80" />
            <div class="absolute inset-0 xianxia-scenic-scrim"></div>
            <div class="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div class="space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="xianxia-signboard text-[11px]">📚 藏經閣・星夜藏書樓</span>
                  <span class="px-2.5 py-1 rounded-full bg-[#1C3B2B]/85 border border-[#E2BE6B]/65 text-[#FFF6DC] text-[11px] font-bold shadow-sm">
                    已悟道 ${totalMasteredCount.toLocaleString()} / ${totalWordsCount.toLocaleString()} 字
                  </span>
                </div>
                <h1 class="font-xianxia text-2xl md:text-3xl font-black text-[#FFF9EB] drop-shadow-[0_2px_6px_rgba(20,12,4,0.7)] tracking-wide">萬語天書・宗門藏經閣</h1>
                <p class="text-xs sm:text-sm text-[#FAF0D8]/95 max-w-2xl leading-relaxed drop-shadow-[0_1px_3px_rgba(20,12,4,0.65)]">收錄多益、職場片語、生活實用、國中小 2000 單、英檢初／中／中高級與高中參考詞彙（已自動過濾重複單字）。</p>
              </div>
              <div class="relative w-full md:w-72 shrink-0">
                <i data-lucide="search" class="w-4 h-4 text-[#8A5D1E] absolute left-3.5 top-1/2 -translate-y-1/2"></i>
                <input type="text" value="${escapeHtml(state.libraryFilter.search)}" oninput="setLibrarySearch(this.value)" placeholder="搜尋符：單字、中文或功法..." class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFDF6]/96 text-[#2B1A08] border-2 border-[#C6993A] shadow-[0_6px_16px_rgba(20,12,4,0.3)] focus:outline-none focus:border-[#4F8F69] text-sm font-medium" />
              </div>
            </div>
          </div>

          <!-- Carved Bamboo Category Filter Tags -->
          <div class="flex flex-wrap gap-2">
            ${levels.map(l => `
              <button onclick="setLibraryLevel('${l.key}')" class="xianxia-filter-pill ${lv === l.key ? "is-active" : ""}">${l.label}</button>
            `).join("")}
          </div>

          <!-- Illustrated Ancient Xianxia Tome Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${filteredTopics.map(t => {
              const mastered = t.words.filter(w => state.mastery[w.id] === "familiar").length;
              const pct = Math.round((mastered / t.words.length) * 100);
              const isExp = state.libraryFilter.expandedTopicId === t.id;
              const matchingWords = q ? t.words.filter(w => w.word.toLowerCase().includes(q) || w.zh.includes(q) || t.name.includes(q)) : t.words;
              const spineColor = getSpineColor(t.level);

              return `
                <div class="xianxia-tome-card p-5 flex flex-col justify-between ${isExp ? "md:col-span-2 ring-2 ring-[#C6993A]" : ""}" style="border-left-color:${spineColor};">
                  <div>
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E5F0E6] border border-[#6E9E7D]/60 text-[#1E4431]">${t.level}</span>
                        <h3 class="font-xianxia text-lg sm:text-xl font-black text-[#2B1A08] mt-1.5 leading-snug">${t.id <= 15 ? `${t.id}. ` : ""}${t.name}</h3>
                      </div>
                      <div class="flex items-center gap-2 shrink-0">
                        <span class="px-2.5 py-1 rounded-lg bg-[#F3E5C5] border border-[#C6993A]/50 text-xs font-black text-[#5C3B14]">${t.words.length} 字</span>
                        <span class="sect-seal px-1.5 py-0.5 text-[10px] rounded">秘笈</span>
                      </div>
                    </div>

                    <div class="mt-3.5">
                      <div class="flex justify-between text-[11px] font-bold text-[#6E4A1E] mb-1">
                        <span>修煉進度</span>
                        <span>${mastered} / ${t.words.length} (${pct}%)</span>
                      </div>
                      <div class="h-2.5 rounded-full p-0.5 bg-[#3D2C18] border border-[#B88B44]/70 overflow-hidden shadow-inner">
                        <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%;background:linear-gradient(90deg,#3D8F63 0%,#72C488 65%,#E8C974 100%);"></div>
                      </div>
                    </div>
                  </div>

                  <div class="mt-4 flex gap-2.5">
                    <button onclick="startStudyDeck('topic', ${t.id}, '${escapeJs(t.name)}')" class="flex-1 py-2.5 rounded-xl pavilion-jade-btn text-xs sm:text-sm font-black tracking-wide">📖 開始修煉</button>
                    <button onclick="toggleExpandTopic(${t.id})" class="px-4 py-2.5 rounded-xl xianxia-wood-btn text-xs font-bold">
                      ${isExp ? "收合卷軸" : "查看卷軸"}
                    </button>
                  </div>

                  ${isExp ? `
                    <div class="mt-4 pt-4 border-t border-[#C6993A]/35 max-h-80 overflow-y-auto space-y-2 pr-1">
                      ${matchingWords.slice(0, state.libraryFilter.previewLimit || 100).map(w => `
                        <div class="xianxia-word-slip p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div class="flex items-center gap-2 flex-wrap">
                              <span class="font-bold text-[#2B1A08] text-base">${escapeHtml(w.word)}</span>
                              <span class="text-xs text-[#3B7A57] font-bold">${escapeHtml(w.pos)}</span>
                              <span class="text-xs text-[#6E4A1E]/75">${escapeHtml(w.ipa)}</span>
                              <button onclick="speakText('${escapeJs(w.word)}')" class="p-1 rounded-full bg-[#E5F0E6] border border-[#6E9E7D]/50 hover:bg-[#CBE5D2] text-[#1E4431]" title="發音">
                                <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
                              </button>
                            </div>
                            <div class="text-xs text-[#4A3219] mt-0.5">${escapeHtml(w.zh)}</div>
                          </div>
                          <div class="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                            <button onclick="setLibraryWordStatus('${w.id}', 'familiar')" title="會（熟悉）" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${state.mastery[w.id] === "familiar" ? "bg-[#2F6E4A] text-[#FFFDF6] border-[#D9B05B] shadow-sm" : "bg-[#FFFDF6] text-[#2F6E4A] border-[#6E9E7D]/50 hover:bg-[#E5F0E6]"}">✓ 會</button>
                            <button onclick="setLibraryWordStatus('${w.id}', 'unfamiliar')" title="還不太熟" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${state.mastery[w.id] === "unfamiliar" ? "bg-[#B88428] text-[#FFFDF6] border-[#7C521B] shadow-sm" : "bg-[#FFFDF6] text-[#8A5D1E] border-[#C6993A]/55 hover:bg-[#F5E9CE]"}">△ 不太熟</button>
                            <button onclick="setLibraryWordStatus('${w.id}', 'unknown')" title="不會" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${state.mastery[w.id] === "unknown" ? "bg-[#8E3B46] text-[#FFFDF6] border-[#5E2129] shadow-sm" : "bg-[#FFFDF6] text-[#8E3B46] border-[#8E3B46]/40 hover:bg-[#F8E7E9]"}">✕ 不會</button>
                          </div>
                        </div>
                      `).join("")}
                      ${matchingWords.length > (state.libraryFilter.previewLimit || 100) ? `
                        <div class="pt-2 text-center">
                          <button onclick="showMoreLibraryWords()" class="px-4 py-2 rounded-xl xianxia-wood-btn text-xs font-bold">顯示更多（還有 ${matchingWords.length - (state.libraryFilter.previewLimit || 100)} 字）</button>
                        </div>
                      ` : ""}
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
          <div class="xianxia-scenic-banner p-5 md:p-7">
            <img src="${ASSETS.customBg}" alt="功法殿古代書房" class="absolute inset-0 w-full h-full object-cover opacity-80" />
            <div class="absolute inset-0 xianxia-scenic-scrim"></div>
            <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="space-y-1.5">
                <span class="xianxia-signboard text-[11px]">📜 功法殿・玉簡刻錄室</span>
                <h1 class="font-xianxia text-2xl md:text-3xl font-black text-[#FFF9EB] drop-shadow-[0_2px_6px_rgba(20,12,4,0.7)]">功法殿・自創單字秘笈</h1>
                <p class="text-xs sm:text-sm text-[#FAF0D8]/95 leading-relaxed drop-shadow-[0_1px_3px_rgba(20,12,4,0.65)]">設定功法為「公開」或「不公開」，產生邀請碼分享給道友，或輸入別人的邀請碼直接修煉！<span class="block text-xs text-[#F7DC8E] font-bold mt-1">💡 貼心小提醒：有更改功法內容的話，記得要重新產生並傳送邀請碼給好道友喔！</span></p>
              </div>
              <div class="flex flex-wrap gap-2 shrink-0">
                <button onclick="promptImportSheet()" class="px-4 py-2.5 rounded-xl xianxia-wood-btn text-xs font-bold flex items-center gap-1.5">
                  <i data-lucide="table" class="w-4 h-4 text-[#3B7A57]"></i> 匯入試算表/Excel
                </button>
                <button onclick="promptImportCode()" class="px-4 py-2.5 rounded-xl xianxia-wood-btn text-xs font-bold flex items-center gap-1.5">
                  <i data-lucide="download" class="w-4 h-4 text-[#3B7A57]"></i> 輸入邀請碼匯入
                </button>
                <button onclick="promptNewBook()" class="px-4 py-2.5 rounded-xl jade-plaque-gold text-xs font-black flex items-center gap-1.5">
                  <i data-lucide="plus" class="w-4 h-4"></i> 創立新功法
                </button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- Left: Books List -->
            <div class="lg:col-span-4 space-y-3">
              ${books.map(b => {
                const isSel = activeBook && b.id === activeBook.id;
                const isPub = b.isPublic !== false;
                return `
                  <div onclick="selectCustomBook('${b.id}')" class="cursor-pointer p-4 rounded-2xl transition ${isSel ? "xianxia-tome-card ring-2 ring-[#4F8F69]/50" : "xianxia-word-slip opacity-90 hover:opacity-100"}" style="${isSel ? "border-left-color:#3B7A57;" : ""}">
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
                    <div class="xianxia-word-slip p-3.5 flex items-center justify-between gap-3">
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

    // 6. 單字修煉頁面（仙術祕典・展開古籍書桌介面 — 支援翻卡、拼字、配對、聽力四模式）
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
      const filledBeads = Math.max(1, Math.min(10, Math.round((pct / 100) * 10)));
      const currStatus = state.mastery[curr.id];
      const modes = [
        { id: "flashcard", label: "🃏 悟道參悟" },
        { id: "spelling", label: "⌨️ 凝字成形" },
        { id: "matching", label: "🧩 靈犀配對" },
        { id: "listening", label: "🎧 天音辨識" }
      ];
      const zhChoices = ["甲", "乙", "丙", "丁"];
      const catMascot = CUTOUT_ASSETS.cat_orange || ASSETS.catImg;
      const dogMascot = CUTOUT_ASSETS.dog_shiba || ASSETS.dogImg;

      const sealA = currStatus === "familiar" ? "甲<br>上" : currStatus === "unfamiliar" ? "精<br>進" : "悟<br>道";
      const sealB = currStatus === "familiar" ? "圓<br>滿" : "修<br>行";

      // Build Left Page & Right Page content per study mode
      let leftPageHtml = "";
      let rightActionHtml = "";
      let hintTitle = "記憶提示：";
      let hintBody = curr.exEn
        ? `例句引導：「${curr.exEn}」`
        : `詞性 ${curr.pos}，建議先點擊銅鈴「聽」跟讀三遍，加深靈識記憶！`;

      if (mode === "flashcard") {
        hintBody = s.flipped
          ? (curr.exZh ? `「${curr.exZh}」— 默唸英文單字並檢驗熟悉度！` : `「${curr.zh}」— 點擊下方玉牌記錄今日修煉熟悉度！`)
          : `點擊左頁古籍法陣即可翻面查看中文釋義與職場例句，也可點擊「聽」銅鈴聆聽發音。`;

        leftPageHtml = `
          <div class="flex items-start justify-center gap-3 mb-3">
            <div class="text-center">
              <div class="font-xianxia text-2xl sm:text-3xl font-black text-[#1E2E24] tracking-tight">【${escapeHtml(curr.word)}】</div>
              <div class="text-xs sm:text-sm font-mono text-[#6E5535] mt-0.5">${escapeHtml(curr.ipa || "")} <span class="ml-1 px-2 py-0.5 rounded-full bg-[#E3EFE6] border border-[#72A684] text-[#1E4A32] text-[10px] font-bold">${escapeHtml(curr.pos)}</span></div>
            </div>
            <button type="button" onclick="speakText('${escapeJs(curr.word)}')" title="聆聽單字發音" class="tome-bronze-bell w-11 h-12 shrink-0 flex flex-col items-center justify-center">
              <span class="text-sm font-black leading-none">聽</span>
              <span class="text-[8px] opacity-85">🔊</span>
            </button>
          </div>

          <div class="perspective-1000 my-2">
            <div onclick="flipStudyCard()" class="flip-inner cursor-pointer ${s.flipped ? "is-flipped" : ""}" style="min-height:245px;">
              <!-- Front -->
              <div class="flip-face tome-lattice-frame p-5 flex flex-col items-center justify-center text-center">
                <div class="text-xs font-bold text-[#6E5535] mb-2">✦ 仙術詞訣・正面 ✦</div>
                <div class="text-3xl sm:text-4xl font-black text-[#1A3526] tracking-tight mb-2">${escapeHtml(curr.word)}</div>
                <div class="text-xs text-[#6E5535]/80 mb-3">${escapeHtml(curr.ipa || "")}</div>
                ${currStatus ? `<span class="px-3 py-0.5 rounded-full bg-[#EFE3C6] border border-[#C6993A]/60 text-[#7A5016] text-[11px] font-bold mb-2">${currStatus === "familiar" ? "✓ 已熟悉" : currStatus === "unfamiliar" ? "△ 還不太熟" : "✕ 心魔待克"}</span>` : ""}
                <div class="mt-3 text-[11px] text-[#7A5E3B] font-bold">👆 點擊書頁法陣翻面參悟</div>
              </div>
              <!-- Back -->
              <div class="flip-face flip-back tome-lattice-frame p-5 flex flex-col justify-between text-left">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="text-[11px] font-bold text-[#3D7455]">${escapeHtml(curr.word)} (${escapeHtml(curr.pos)})</div>
                    <h2 class="font-xianxia text-xl sm:text-2xl font-black text-[#1A3526] mt-0.5">${escapeHtml(curr.zh)}</h2>
                  </div>
                  ${curr.exEn ? `<button type="button" onclick="event.stopPropagation(); speakText('${escapeJs(curr.exEn)}')" class="px-2.5 py-1 rounded-full bg-[#E3EFE6] border border-[#72A684] text-[10px] font-bold text-[#1E4A32] shrink-0">🔊 唸例句</button>` : ""}
                </div>
                <div class="my-2 p-3 rounded-lg bg-[#F5EAD2]/80 border border-[#C6993A]/35 space-y-1">
                  <div class="text-[10px] font-bold text-[#8C6126]">職場真言例句</div>
                  <p class="text-xs sm:text-sm text-[#1E2E24] font-medium leading-relaxed">${escapeHtml(curr.exEn || "（此為自創功法單字，尚無例句）")}</p>
                  <p class="text-[11px] text-[#5C4932]">${escapeHtml(curr.exZh || "")}</p>
                </div>
                <div class="text-center text-[10px] text-[#7A5E3B]">👆 點擊翻回正面</div>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2.5 mt-3 pt-2 border-t border-[#C6993A]/25">
            <span class="tome-red-seal">${sealA}</span>
            <span class="tome-red-seal">${sealB}</span>
            <div class="text-xs text-[#4A3824] font-bold leading-snug">
              「${escapeHtml(s.flipped ? (curr.exZh || curr.zh) : "點擊書頁參悟字義，再於右頁點選熟悉度")}」
            </div>
          </div>
        `;

        rightActionHtml = `
          <div class="text-sm font-black text-[#2B1A08] mb-2">辨識此詞之修煉熟練度：</div>
          <div class="space-y-2.5">
            <button type="button" onclick="markStudyWord('${curr.id}', 'familiar')" class="tome-choice-plaque w-full px-5 py-3 flex items-center justify-between text-left">
              <span class="font-black text-sm"><span class="text-[#2D6E49] mr-2">甲.</span>「✓ 會（熟悉）」</span>
              <span class="text-[11px] font-bold text-[#2D6E49] bg-[#E3F1E7] px-2.5 py-0.5 rounded-full border border-[#72A684]/60">+15 修為</span>
            </button>
            <button type="button" onclick="markStudyWord('${curr.id}', 'unfamiliar')" class="tome-choice-plaque w-full px-5 py-3 flex items-center justify-between text-left">
              <span class="font-black text-sm"><span class="text-[#8C5B1A] mr-2">乙.</span>「△ 還不太熟」</span>
              <span class="text-[11px] font-bold text-[#7A4E14] bg-[#F7E9C8] px-2.5 py-0.5 rounded-full border border-[#C6993A]/60">+8 修為・入心魔</span>
            </button>
            <button type="button" onclick="markStudyWord('${curr.id}', 'unknown')" class="tome-choice-plaque w-full px-5 py-3 flex items-center justify-between text-left">
              <span class="font-black text-sm"><span class="text-[#7E3749] mr-2">丙.</span>「✕ 不會」</span>
              <span class="text-[11px] font-bold text-[#7E3749] bg-[#F4E1E5] px-2.5 py-0.5 rounded-full border border-[#B57282]/50">+5 修為・入心魔</span>
            </button>
          </div>
        `;
      } else if (mode === "spelling") {
        const maskedEx = curr.exEn
          ? curr.exEn.split(curr.word).join("______").split(curr.word.charAt(0).toUpperCase() + curr.word.slice(1)).join("______")
          : "";
        const firstLetterHint = curr.word.slice(0, 1) + " " + "_ ".repeat(Math.max(1, curr.word.length - 1));
        hintBody = maskedEx
          ? `例句填空：「${maskedEx}」（共 ${curr.word.length} 個字母）`
          : `此單字共 ${curr.word.length} 個字母，詞性為 ${curr.pos}，可點擊左頁「聽」銅鈴或字首提示！`;

        leftPageHtml = `
          <div class="flex items-start justify-center gap-3 mb-3">
            <div class="text-center">
              <div class="font-xianxia text-2xl sm:text-3xl font-black text-[#1E2E24]">【${s.spellResult ? escapeHtml(curr.word) : "凝字成形"}】</div>
              <div class="text-xs font-bold text-[#6E5535] mt-0.5">共 ${curr.word.length} 字母・${escapeHtml(curr.pos)}</div>
            </div>
            <button type="button" onclick="speakText('${escapeJs(curr.word)}')" title="聽發音提示" class="tome-bronze-bell w-11 h-12 shrink-0 flex flex-col items-center justify-center">
              <span class="text-sm font-black leading-none">聽</span>
              <span class="text-[8px] opacity-85">🔊</span>
            </button>
          </div>

          <div class="tome-lattice-frame p-5 min-h-[225px] flex flex-col items-center justify-center text-center space-y-3">
            <span class="px-3 py-0.5 rounded-full bg-[#E3EFE6] border border-[#72A684] text-[#1E4A32] text-xs font-bold">${escapeHtml(curr.pos)}</span>
            <h2 class="font-xianxia text-2xl sm:text-3xl font-black text-[#1A3526]">${escapeHtml(curr.zh)}</h2>
            ${curr.exZh ? `<p class="text-xs text-[#5C4932] max-w-xs">「${escapeHtml(curr.exZh)}」</p>` : ""}
            <button type="button" onclick="toggleSpellHint()" class="px-4 py-1.5 rounded-full bg-[#F5E7C6] hover:bg-[#EDD8AA] text-[#5C3A12] text-xs font-bold border border-[#C6993A]/60 transition">
              💡 ${s.spellHint ? "隱藏字首提示" : "顯示字首提示"}
            </button>
            ${s.spellHint ? `<div class="font-mono text-base font-black text-[#2D6E49] tracking-widest bg-[#E6F3EA] px-4 py-1.5 rounded-lg border border-[#72A684]">${escapeHtml(firstLetterHint)}</div>` : ""}
          </div>

          <div class="flex items-center gap-2.5 mt-3 pt-2 border-t border-[#C6993A]/25">
            <span class="tome-red-seal">凝<br>字</span>
            <span class="tome-red-seal">成<br>形</span>
            <div class="text-xs text-[#4A3824] font-bold">「落筆生靈氣，拼出正確英文真言！」</div>
          </div>
        `;

        rightActionHtml = `
          <div class="text-sm font-black text-[#2B1A08] mb-2">於下方玉簡書寫對應英文單字：</div>
          <form onsubmit="submitSpelling(event)" class="space-y-3">
            <input id="spellInputBox" type="text" autocomplete="off" ${s.spellResult ? "disabled" : ""} value="${escapeHtml(s.spellInput || "")}" oninput="updateSpellInput(this.value)" placeholder="在此輸入英文單字..." class="w-full px-4 py-3 rounded-xl bg-[#FFFDF7] border-2 border-[#B3853B] focus:outline-none focus:border-[#3E7B57] text-center text-lg font-black tracking-wide text-[#1A3526] shadow-inner" />
            ${!s.spellResult ? `
              <button type="submit" class="pavilion-jade-btn w-full py-3 text-sm font-black tracking-widest">送出檢驗真言</button>
            ` : `
              <div class="p-3.5 rounded-xl text-xs sm:text-sm font-bold border ${s.spellResult === "correct" ? "bg-[#DFF2E5] text-[#1D5234] border-[#63A379]" : "bg-[#F6E0E4] text-[#7A2B3D] border-[#C78390]"}">
                ${s.spellResult === "correct" ? `✨ 拼寫完全正確！「${escapeHtml(curr.word)}」(+15 修為)` : `😵 差一點！正確拼法是「${escapeHtml(curr.word)}」（已收入心魔名單）`}
              </div>
              <button type="button" onclick="nextStudyWord()" class="pavilion-jade-btn w-full py-3 text-sm font-black tracking-widest">下一個單字 →</button>
            `}
          </form>
        `;
      } else if (mode === "matching") {
        if (!s.matchBatch) initMatchBatch();
        const mb = s.matchBatch;
        const allDone = mb.matchedIds.length === mb.pairs.length;
        hintBody = `左頁點選英文真言、右頁點選對應中文釋義，完成 ${mb.pairs.length} 組靈犀連連看可一次獲得 +30 修為！`;

        leftPageHtml = `
          <div class="flex items-center justify-between mb-3">
            <div class="font-xianxia text-xl font-black text-[#1E2E24]">【靈犀配對・英文篇】</div>
            <button type="button" onclick="resetMatchBatch()" class="px-3 py-1 rounded-full bg-[#EFE0BC] border border-[#B3853B] text-[#4A2E0B] text-[11px] font-bold hover:brightness-105">🔄 換一組</button>
          </div>
          <div class="tome-lattice-frame p-3.5 space-y-2">
            ${mb.leftOrder.map((item, idx) => {
              const isMatched = mb.matchedIds.includes(String(item.id));
              const isSel = String(mb.selLeft) === String(item.id);
              const cls = isMatched ? "is-correct opacity-70" : isSel ? "is-selected" : "";
              return `
                <button type="button" onclick="pickMatchSide('left', '${item.id}')" ${isMatched ? "disabled" : ""} class="tome-choice-plaque w-full px-4 py-2.5 text-left text-xs sm:text-sm font-black flex items-center justify-between ${cls}">
                  <span>${idx + 1}. ${escapeHtml(item.word)}</span>
                  <span class="text-[10px] font-normal opacity-80">${escapeHtml(item.pos)}</span>
                </button>
              `;
            }).join("")}
          </div>
          <div class="flex items-center gap-2.5 mt-3 pt-2 border-t border-[#C6993A]/25">
            <span class="tome-red-seal">靈<br>犀</span>
            <div class="text-xs text-[#4A3824] font-bold">已成功配對 ${mb.matchedIds.length} / ${mb.pairs.length} 組</div>
          </div>
        `;

        rightActionHtml = `
          <div class="text-sm font-black text-[#2B1A08] mb-2">點選右頁對應之中文含義：</div>
          <div class="space-y-2">
            ${mb.rightOrder.map((item, idx) => {
              const isMatched = mb.matchedIds.includes(String(item.id));
              const isSel = String(mb.selRight) === String(item.id);
              const cls = isMatched ? "is-correct opacity-70" : isSel ? "is-selected" : "";
              return `
                <button type="button" onclick="pickMatchSide('right', '${item.id}')" ${isMatched ? "disabled" : ""} class="tome-choice-plaque w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold ${cls}">
                  <span class="mr-2 font-black opacity-80">${zhChoices[idx] || (idx + 1)}.</span>「${escapeHtml(item.zh)}」
                </button>
              `;
            }).join("")}
          </div>
          ${allDone ? `
            <div class="pt-3">
              <button type="button" onclick="resetMatchBatch()" class="pavilion-jade-btn w-full py-2.5 text-xs sm:text-sm font-black">✨ 靈犀全通！再來下一組</button>
            </div>
          ` : ""}
        `;
      } else if (mode === "listening") {
        if (!s.listenOptions) initListenOptions();
        const opts = s.listenOptions;
        hintBody = s.listenAnswered !== null
          ? `正解單字：【${curr.word}】${curr.ipa || ""} — ${curr.zh}`
          : `先點擊左頁「聽」銅鈴聆聽天音發音，再於右頁甲乙丙丁玉牌中選出正確中文！`;

        leftPageHtml = `
          <div class="flex items-start justify-center gap-3 mb-3">
            <div class="text-center">
              <div class="font-xianxia text-2xl sm:text-3xl font-black text-[#1E2E24]">【${s.listenAnswered !== null ? escapeHtml(curr.word) : "天音辨識"}】</div>
              <div class="text-xs font-bold text-[#6E5535] mt-0.5">詞性提示：${escapeHtml(curr.pos)} ${s.listenAnswered !== null ? `・${escapeHtml(curr.ipa || "")}` : ""}</div>
            </div>
          </div>

          <div class="tome-lattice-frame p-6 min-h-[225px] flex flex-col items-center justify-center text-center space-y-4">
            <button type="button" onclick="speakText('${escapeJs(curr.word)}')" class="tome-bronze-bell w-24 h-28 flex flex-col items-center justify-center gap-1 shadow-xl">
              <span class="text-2xl font-black leading-none">聽</span>
              <span class="text-[11px] font-bold opacity-90">點擊播放</span>
            </button>
            <div class="text-xs text-[#5C4932] font-bold">
              ${s.listenAnswered !== null ? `「${escapeHtml(curr.exEn || curr.zh)}」` : "豎起貓耳／柴耳，仔細聆聽發音！"}
            </div>
          </div>

          <div class="flex items-center gap-2.5 mt-3 pt-2 border-t border-[#C6993A]/25">
            <span class="tome-red-seal">天<br>音</span>
            <span class="tome-red-seal">辨<br>識</span>
            <div class="text-xs text-[#4A3824] font-bold">「耳聽八方靈韻，口吐流利外語！」</div>
          </div>
        `;

        rightActionHtml = `
          <div class="text-sm font-black text-[#2B1A08] mb-2">辨識此天音所示之中文釋義：</div>
          <div class="space-y-2.5">
            ${opts.map((opt, idx) => {
              let cls = "";
              if (s.listenAnswered !== null) {
                if (opt === curr.zh) cls = "is-correct";
                else if (idx === s.listenAnswered) cls = "is-wrong";
                else cls = "opacity-55";
              }
              return `
                <button type="button" onclick="answerListen(${idx})" ${s.listenAnswered !== null ? "disabled" : ""} class="tome-choice-plaque w-full px-5 py-3 text-left text-sm font-black flex items-center gap-2 ${cls}">
                  <span class="shrink-0">${zhChoices[idx] || (idx + 1)}.</span>
                  <span>「${escapeHtml(opt)}」</span>
                </button>
              `;
            }).join("")}
          </div>
          ${s.listenAnswered !== null ? `
            <div class="pt-3">
              <button type="button" onclick="nextStudyWord()" class="pavilion-jade-btn w-full py-2.5 text-sm font-black tracking-wider">下一個單字 →</button>
            </div>
          ` : ""}
        `;
      }

      return `
        <div class="max-w-5xl mx-auto tome-wooden-desk rounded-3xl p-4 sm:p-6 space-y-4 page-enter">
          <!-- Top Desk Bar: Calligraphy Title + Deck Selector + Mode Tabs -->
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <h1 class="font-xianxia text-xl sm:text-2xl font-black text-[#FFF7E2] drop-shadow-[0_2px_4px_rgba(20,12,4,0.65)] tracking-wider">
                仙術祕典・${escapeHtml(s.deckTitle)}
              </h1>
              <span class="px-2 py-0.5 rounded border border-[#E57368] text-[#FFD5CF] bg-[#8C2D24]/75 text-[10px] font-black">祕典</span>
            </div>
            <select onchange="handleSwitchStudyDeck(this.value)" class="px-3.5 py-2 rounded-xl bg-[#FBF4E3] border-2 border-[#C6993A] text-xs font-bold text-[#2B1A08] shadow focus:outline-none">
              <optgroup label="藏經閣（多益主題）">
                ${topics.map(t => `<option value="topic:${t.id}" ${s.deckType === "topic" && Number(s.deckId) === t.id ? "selected" : ""}>${t.name} (${t.words.length}字)</option>`).join("")}
              </optgroup>
              <optgroup label="自創功法">
                ${state.customBooks.map(b => `<option value="custom:${b.id}" ${s.deckType === "custom" && s.deckId === b.id ? "selected" : ""}>${escapeHtml(b.name)} (${b.words.length}字)</option>`).join("")}
              </optgroup>
            </select>
          </div>

          <!-- 4 Study Mode Bamboo Plaques -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${modes.map(m => `
              <button type="button" onclick="switchStudyMode('${m.id}')" class="py-2 px-3 rounded-xl text-xs font-black border-2 transition ${mode === m.id ? "pavilion-jade-btn shadow-lg" : "bg-[#F5E9CE]/92 text-[#3D2407] border-[#B88B4A] hover:bg-[#FFF9E8]"}">
                ${m.label}
              </button>
            `).join("")}
          </div>

          <!-- Open Ancient Cultivation Manual 2-Page Book Spread (Ref 1) -->
          <div class="tome-book-cover">
            <div class="tome-book-spread grid grid-cols-1 lg:grid-cols-2">
              <!-- LEFT PAGE -->
              <div class="p-5 sm:p-7 lg:pr-8 border-b lg:border-b-0 lg:border-r border-[#C6993A]/35 flex flex-col justify-between">
                ${leftPageHtml}
              </div>

              <!-- RIGHT PAGE -->
              <div class="p-5 sm:p-7 lg:pl-8 flex flex-col justify-between gap-4">
                <!-- Bamboo-Branch Emerald Jade Bead Progress Bar -->
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between text-xs font-black text-[#2B1A08]">
                    <span>🎋 修煉進度</span>
                    <span>第 ${s.index + 1} / ${words.length} 字 ・ +${s.sessionXp} 修為 ${s.combo >= 2 ? `<span class="ml-1 px-2 py-0.5 rounded-full bg-[#E8C670] text-[#2B1A08] border border-[#8C5E1A]">🔥 連擊 x${s.combo}</span>` : ""}</span>
                  </div>
                  <div class="relative flex items-center justify-between px-2 py-1.5">
                    <div class="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-gradient-to-r from-[#5A9A6E] via-[#8EC69C] to-[#C8B288] z-0"></div>
                    ${Array.from({ length: 10 }, (_, i) => `<span class="tome-jade-bead ${i < filledBeads ? "filled" : ""}"></span>`).join("")}
                  </div>
                </div>

                <!-- Glowing Gold Memory Hint Scroll -->
                <div class="tome-hint-scroll px-4 py-2.5 flex items-start gap-2.5 text-left">
                  <span class="px-1.5 py-0.5 rounded border border-[#C6993A] text-[10px] font-black text-[#94641C] bg-[#FFFDF6] shrink-0 mt-0.5">訣</span>
                  <div class="text-xs text-[#3D2A10] leading-relaxed">
                    <span class="font-black text-[#6E4612]">${hintTitle}</span>${escapeHtml(hintBody)}
                  </div>
                </div>

                <!-- Mode Actions / Cloud-Bracketed Jade-Gold Choice Plaques -->
                <div class="flex-1 flex flex-col justify-center">
                  ${rightActionHtml}
                </div>

                <!-- Cheering 喵喵大王 & 熱血小汪 at Bottom-Right -->
                <div class="flex items-end justify-end gap-2 pt-1">
                  <div class="flex items-end gap-1">
                    <img src="${catMascot}" alt="喵喵大王" class="h-14 sm:h-16 w-auto object-contain drop-shadow" />
                    <img src="${dogMascot}" alt="熱血小汪" class="h-14 sm:h-16 w-auto object-contain drop-shadow" />
                  </div>
                  <div class="mb-4 px-3 py-1 rounded-2xl rounded-bl-sm bg-[#FFFDF6] border border-[#C6993A] text-[11px] font-black text-[#2B1A08] shadow-sm">
                    修行大吉！
                  </div>
                </div>
              </div>
            </div>
          </div>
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
            <div class="xianxia-scenic-banner p-5 md:p-7">
              <img src="${ASSETS.trialBg}" alt="心魔試煉秘境入口" class="absolute inset-0 w-full h-full object-cover opacity-80" />
              <div class="absolute inset-0 xianxia-scenic-scrim"></div>
              <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="space-y-1.5">
                  <span class="xianxia-signboard text-[11px]">⚔️ 心魔試煉秘境・PVE 闖關</span>
                  <h1 class="font-xianxia text-2xl md:text-3xl font-black text-[#FFF9EB] drop-shadow-[0_2px_6px_rgba(20,12,4,0.7)]">被單宗降魔錄：小怪 PK 戰</h1>
                  <p class="text-xs sm:text-sm text-[#FAF0D8]/95 max-w-2xl leading-relaxed drop-shadow-[0_1px_3px_rgba(20,12,4,0.65)]">優先抽取你的「不熟悉／不會」心魔單字出題！答對由你的角色發動攻擊，答錯則會被小怪反擊扣血（共 3 顆心）。擊敗關卡怪物即可解鎖下一位 Boss！</p>
                </div>
                <div class="xianxia-signboard px-4 py-2 text-xs shrink-0">
                  待淨化心魔字：${demons.length} 個
                </div>
              </div>
            </div>

            <!-- 4 Stages Monster Progression -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${MONSTERS.map((m) => {
                const unlocked = m.stage <= (t.unlockedStage || 0);
                const cleared = m.stage < (t.unlockedStage || 0);
                const monSrc = (typeof CUTOUT_ASSETS !== "undefined" && CUTOUT_ASSETS["mon_" + m.id]) ? CUTOUT_ASSETS["mon_" + m.id] : m.img;
                const spineColor = m.tier === "秘境 Boss" ? "#7C3B63" : m.tier === "精英怪" ? "#B88428" : "#3B7A57";
                return `
                  <div class="xianxia-tome-card p-5 flex flex-col justify-between ${unlocked ? "" : "opacity-60"}" style="border-left-color:${spineColor};">
                    <div class="flex items-start gap-4">
                      <div class="w-24 h-24 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE1BE] border-2 border-[#C6993A]/60 flex items-center justify-center p-1.5 shadow-inner shrink-0 relative">
                        <img src="${monSrc}" alt="${m.name}" class="w-full h-full object-contain drop-shadow-[0_4px_6px_rgba(28,18,8,0.28)]" />
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${m.tier === "秘境 Boss" ? "bg-[#7C3B63] text-[#FFF9EB]" : m.tier === "精英怪" ? "bg-[#B88428] text-[#FFF9EB]" : "bg-[#E5F0E6] text-[#1E4431] border border-[#6E9E7D]/50"}">${m.tier}</span>
                          ${cleared ? `<span class="text-[11px] font-bold text-[#2F6E4A]">✅ 已擊敗</span>` : ""}
                        </div>
                        <h3 class="font-xianxia text-xl font-black text-[#2B1A08] mt-1">第 ${m.stage + 1} 關：${m.name}</h3>
                        <p class="text-xs text-[#4A3219] mt-1 leading-relaxed">${m.lore}</p>
                        <div class="text-[11px] text-[#8A5D1E] font-bold mt-1.5">絕招：${m.skill} ・ 勝利獎勵：+${m.rewardXp} 修為</div>
                      </div>
                    </div>
                    <div class="mt-4 pt-3 border-t border-[#C6993A]/30 flex justify-end">
                      ${unlocked
                        ? `<button onclick="startTrialBattle('${m.id}')" class="px-5 py-2 rounded-xl pavilion-jade-btn text-xs font-black tracking-wide">⚔️ 挑戰 ${m.name}</button>`
                        : `<span class="px-4 py-2 rounded-xl bg-[#EFE2C3] border border-[#C6993A]/40 text-[#7A5B32] text-xs font-bold">🔒 擊敗前一關後解鎖</span>`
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
      setTimeout(() => {
        if (!document.querySelector("#phaserBattleMount canvas")) startPhaserBattleScene();
        if (window._phaserBattleScene) {
          if (t.lastResult === "hit") {
            window._phaserBattleScene.playHeroAttack(t.skillId || "slash");
            if (t.bossHp === 0) window._phaserBattleScene.playBossDefeat();
          } else if (t.lastResult === "hurt") {
            window._phaserBattleScene.playBossAttack();
          }
        }
      }, 25);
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

          <!-- Dynamic Secret Realm PK Stage -->
          <div class="rounded-3xl p-5 md:p-6 border-2 border-gold/55 shadow-2xl relative overflow-hidden bg-ink-deep">
            <img src="${ASSETS.trialBg}" alt="秘境戰場" class="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none" />
            <div class="absolute inset-0 pointer-events-none ${
              monster.id === 'spider' ? 'bg-gradient-to-br from-[#14261D]/80 via-[#1E382B]/55 to-[#0D1A14]/85' :
              monster.id === 'roach' ? 'bg-gradient-to-br from-[#241E33]/80 via-[#342B47]/55 to-[#161221]/85' :
              monster.id === 'mosquito' ? 'bg-gradient-to-br from-[#162033]/80 via-[#22304A]/55 to-[#0F1521]/85' :
              'bg-gradient-to-br from-[#33182A]/80 via-[#47213A]/55 to-[#1B0C16]/85'
            }"></div>
            <div class="relative z-10">
            <div class="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
              <!-- Left: Player Character -->
              <div class="md:col-span-5 p-4 rounded-2xl bg-cream/95 border-2 border-gold/55 shadow-lg flex items-center gap-3.5 relative ${t.lastResult === "hit" ? "animate-strike" : t.lastResult === "hurt" ? "animate-shake" : ""}">
                <div class="relative shrink-0">
                  ${renderCharacterAvatar(u.charId, u.breedId, "w-20 h-20 md:w-24 md:h-24", "rounded-2xl")}
                  ${(() => {
                    const trialPet = PETS.find(p => p.id === u.petId) || PETS[0];
                    const isAlpacaSpit = trialPet.id === "alpaca" && t.lastResult === "hit";
                    return `<img id="trialPetAvatar" src="${trialPet.img}" alt="${trialPet.name}" title="${trialPet.name}" class="w-10 h-10 md:w-11 md:h-11 rounded-xl object-cover border-2 border-gold bg-cream shadow-md absolute -bottom-1.5 -right-2 ${isAlpacaSpit ? "animate-alpaca-recoil ring-2 ring-bamboo" : ""}" />`;
                  })()}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-bamboo">${char.name}・${currBreed.name}</div>
                  <div class="font-xianxia text-lg font-bold text-ink truncate">${escapeHtml(u.daoTitle)}</div>
                  <div class="mt-1.5 flex items-center gap-1">${heartsHtml}</div>
                  <div class="text-[11px] text-charcoal/65 mt-1">宗主生命值：${t.playerHp} / ${t.playerMaxHp}</div>
                </div>
              </div>

              <!-- Animated Sprite Battle Canvas -->
              <div class="md:col-span-11 mb-1">
                <div id="phaserBattleMount" class="w-full aspect-[820/250] rounded-2xl overflow-hidden border-2 border-gold/45 shadow-inner bg-[#131E18]"></div>
              </div>
              <!-- Center: VS & Spell Slash VFX -->
              <div class="md:col-span-1 flex flex-col items-center justify-center relative">
                <div class="w-11 h-11 rounded-full bg-ink text-gold-light font-xianxia font-black text-sm flex items-center justify-center shadow border-2 border-gold">VS</div>
                ${t.lastResult === "hit" ? `<div class="absolute -top-5 text-2xl animate-spell-slash pointer-events-none">${state.user.petId === "alpaca" ? "💦" : "⚡"}</div>` : ""}
              </div>

              <!-- Right: Monster / Boss -->
              <div id="bossCard" class="md:col-span-5 p-4 rounded-2xl bg-cream/95 border-2 border-plum/50 shadow-lg flex items-center gap-4 ${t.lastResult === "hit" ? "animate-boss-hit" : t.lastResult === "hurt" ? "animate-strike" : ""}">
                <img src="${monster.img}" alt="${monster.name}" class="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover border-2 border-plum/40 bg-cream shrink-0 ${t.bossHp === 0 ? "boss-defeated" : ""}" />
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
          </div>

          <!-- 3 RPG Skills Selector -->
          <div class="flex flex-wrap items-center justify-center gap-2">
            ${[
              { id: "slash", label: "⚔️ 萬語破魔斬", desc: "穩定高傷" },
              { id: "heal",  label: "🔥 宗主靈氣訣", desc: "傷害＋回血" },
              { id: "pet",   label: state.user.petId === "alpaca" ? "💦 羊駝吐口水" : "🐾 靈寵合擊", desc: "靈寵暴擊" }
            ].map(sk => `
              <button onclick="setTrialSkill('${sk.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold transition ${(t.skillId || "slash") === sk.id ? "jade-plaque-gold text-ink-deep shadow" : "bg-beige text-ink border border-gold/35 hover:bg-parchment"}">
                ${sk.label} <span class="text-[10px] opacity-75">(${sk.desc})</span>
              </button>
            `).join("")}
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
            <!-- Character Courtyard Profile -->
            <div class="lg:col-span-5 xianxia-scenic-banner p-6 flex flex-col items-center text-center text-[#FFF9EB]">
              <img src="${ASSETS.caveBg}" alt="專屬洞府庭院" class="absolute inset-0 w-full h-full object-cover opacity-80" />
              <div class="absolute inset-0 bg-gradient-to-b from-[#2B1B0D]/45 via-[#2B1B0D]/62 to-[#201308]/88"></div>
              <div class="relative z-10 flex flex-col items-center w-full">
              <div class="relative mb-2 flex items-center justify-center">
                <div class="absolute w-32 h-32 rounded-full pointer-events-none" style="background:radial-gradient(circle, rgba(255,234,174,0.45) 0%, transparent 72%);"></div>
                <img src="${(typeof CUTOUT_ASSETS !== 'undefined' && CUTOUT_ASSETS[currBreed.id]) ? CUTOUT_ASSETS[currBreed.id] : currBreed.img}" alt="${escapeHtml(u.daoTitle)}" class="relative z-10 h-32 w-auto object-contain drop-shadow-[0_8px_14px_rgba(12,8,2,0.55)] animate-float" />
              </div>
              <span class="xianxia-signboard text-[11px]">${realm.badge} ${realm.name}・${realm.title}</span>
              <h1 class="font-xianxia text-2xl font-black text-[#FFF9EB] mt-2 drop-shadow-[0_2px_6px_rgba(20,12,4,0.75)]">${escapeHtml(u.daoTitle)}（${escapeHtml(u.charName)}）</h1>
              <p class="text-xs text-[#FAF0D8]/90 mt-1">流派：${char.name}・品種：${currBreed.name}</p>
              <div class="mt-4 w-full grid grid-cols-3 gap-2 text-center">
                <div class="p-2.5 rounded-xl bg-[#2B1B0D]/65 border border-[#E2BE6B]/55 backdrop-blur-sm"><div class="text-lg font-black text-[#F7DC8E]">${u.xp}</div><div class="text-[11px] text-[#FAF0D8]/85">總修為</div></div>
                <div class="p-2.5 rounded-xl bg-[#2B1B0D]/65 border border-[#E2BE6B]/55 backdrop-blur-sm"><div class="text-lg font-black text-[#F7DC8E]">${mastered}</div><div class="text-[11px] text-[#FAF0D8]/85">已熟單字</div></div>
                <div class="p-2.5 rounded-xl bg-[#2B1B0D]/65 border border-[#E2BE6B]/55 backdrop-blur-sm"><div class="text-lg font-black text-[#F7DC8E]">${u.streakDays} 天</div><div class="text-[11px] text-[#FAF0D8]/85">連續閉關</div></div>
              </div>
              </div>
            </div>

            <!-- Spiritual Pet Care -->
            <div class="lg:col-span-7 xianxia-tome-card p-6 flex flex-col justify-between" style="border-left-color:#3B7A57;">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <h2 class="font-xianxia text-xl font-black text-[#2B1A08]">${
                    pet.id === 'turtle' ? '🪷 洞府靈池・靈寵夥伴' :
                    pet.id === 'alpaca' ? '🎋 翠綠竹林・靈寵夥伴' :
                    '🏮 仙居庭院・靈寵夥伴'
                  }</h2>
                  <span class="px-3 py-0.5 rounded-full bg-[#E5F0E6] border border-[#6E9E7D]/60 text-xs font-bold text-[#1E4431]">親密度 Lv.${Math.floor(u.petAffection / 25) + 1} (${u.petAffection} 點)</span>
                </div>
                <div class="p-4 rounded-2xl border-2 border-[#C6993A]/55 flex flex-col sm:flex-row items-center gap-4 shadow-inner ${
                  pet.id === 'turtle' ? 'bg-gradient-to-br from-[#E2F0E8] to-[#CBE1D4]' :
                  pet.id === 'alpaca' ? 'bg-gradient-to-br from-[#EAF2E2] to-[#D4E4C8]' :
                  'bg-gradient-to-br from-[#FAF0DC] to-[#ECD9B7]'
                }">
                  <img id="cavePetImg" onclick="petInteract()" src="${(typeof CUTOUT_ASSETS !== 'undefined' && CUTOUT_ASSETS['pet_' + pet.id]) ? CUTOUT_ASSETS['pet_' + pet.id] : pet.img}" alt="${pet.name}" class="h-28 w-28 object-contain drop-shadow-[0_6px_10px_rgba(24,16,8,0.28)] animate-float shrink-0 transition cursor-pointer hover:scale-105" title="點擊與靈寵互動" />
                  <div id="cavePetTarget" class="flex-1 text-center sm:text-left">
                    <div class="font-bold text-base text-ink">${pet.name}</div>
                    <div class="text-xs text-charcoal/75 mt-1">${pet.trait}</div>
                    <div class="mt-3 h-2 rounded-full bg-cream overflow-hidden border border-bamboo/20">
                      <div class="h-full bg-gold transition-all" style="width:${Math.min(100, u.petAffection)}%"></div>
                    </div>
                  </div>
                  <div class="flex flex-col gap-2 shrink-0">
                    <button onclick="feedPet()" class="px-4 py-2.5 rounded-xl bg-ink text-cream text-xs font-bold hover:bg-bamboo transition">
                      🌿 餵食靈草 (+10親密)
                    </button>
                    ${pet.id === "alpaca" ? `
                      <button onclick="alpacaSpitDemo()" class="px-4 py-2 rounded-xl bg-jade text-ink border border-bamboo/40 text-xs font-bold hover:bg-bamboo hover:text-cream transition">
                        💦 發揮本能・吐口水
                      </button>
                    ` : ""}
                  </div>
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
      if (state.user.hasCreatedChar && state.authTab !== "register") {
        state.page = "hall";
        saveState();
        showToast(`歡迎回到被單宗，${state.user.daoTitle}！`, "gold");
      } else {
        state.page = "create";
        saveState();
        showToast("山門驗證通過！請選擇角色與道號後正式進入仙界");
      }
      render();
    }
    function quickDemoEnter() {
      SoundEngine.xp();
      state.user.loggedIn = true;
      if (state.user.hasCreatedChar) {
        state.page = "hall";
        saveState();
        showToast(`歡迎回到被單宗，${state.user.daoTitle}！`, "gold");
      } else {
        state.page = "create";
        saveState();
      }
      render();
    }
    function logout() {
      SoundEngine.click();
      state.user.loggedIn = false;
      state.authTab = "login";
      state.page = "auth";
      saveState();
      render();
    }
    function toggleMute() {
      state.muted = !state.muted;
      if (state.muted) SoundEngine.stopBgm();
      else { SoundEngine.click(); SoundEngine.playBgm("sect"); }
      saveState();
      render();
    }
    function toggleBgmEnabled() {
      state.bgmEnabled = state.bgmEnabled === false ? true : false;
      if (state.bgmEnabled) { SoundEngine.ensure(); SoundEngine.playBgm("sect"); }
      else SoundEngine.stopBgm();
      saveState();
      openAudioSettingsModal();
    }
    function setAudioVolume(val) {
      state.audioVolume = Math.max(0, Math.min(1, Number(val) / 100));
      const lbl = document.getElementById("volPctLbl");
      if (lbl) lbl.textContent = Math.round(state.audioVolume * 100) + "%";
      saveState();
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
    function startCutsceneParticles(mode) {
      if (window._cutsceneRaf) { cancelAnimationFrame(window._cutsceneRaf); window._cutsceneRaf = null; }
      const canvas = document.getElementById("cutsceneFxCanvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const rect = canvas.getBoundingClientRect();
      const w = canvas.width = rect.width || window.innerWidth;
      const h = canvas.height = rect.height || 420;
      const count = mode === "sparks" ? 42 : mode === "danger" ? 30 : 24;
      const particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: mode === "sparks" ? 1.8 + Math.random() * 2.8 : 2.5 + Math.random() * 3.5,
        vx: mode === "leaves" ? 0.6 + Math.random() * 0.8 : (Math.random() - 0.5) * 0.9,
        vy: mode === "leaves" ? 0.8 + Math.random() * 1.1 : -0.6 - Math.random() * 1.1,
        a: 0.4 + Math.random() * 0.55
      }));
      function tick() {
        if (!document.getElementById("cutsceneFxCanvas")) return;
        ctx.clearRect(0, 0, w, h);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
          if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
          if (p.x > w + 10) p.x = -10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = mode === "danger"
            ? `rgba(210, 95, 130, ${p.a})`
            : mode === "leaves"
              ? `rgba(145, 200, 155, ${p.a})`
              : `rgba(232, 198, 112, ${p.a})`;
          ctx.fill();
        }
        window._cutsceneRaf = requestAnimationFrame(tick);
      }
      tick();
    }

    function onCutsceneVideoLoaded() {
      const v = document.getElementById("cutsceneVideo");
      const fb = document.getElementById("cutsceneFallbackLayer");
      if (v) {
        v.classList.remove("opacity-0");
        v.muted = state.muted;
        v.play().catch(() => {
          if (v) { v.muted = true; v.play().catch(() => {}); }
        });
      }
      if (fb) fb.classList.add("hidden");
      if (window._introAutoTimer) { clearTimeout(window._introAutoTimer); window._introAutoTimer = null; }
      window._cutsceneVideoActive = true;
    }
    function onCutsceneVideoError() {
      const v = document.getElementById("cutsceneVideo");
      const fb = document.getElementById("cutsceneFallbackLayer");
      if (v) v.remove();
      if (fb) fb.classList.remove("hidden", "opacity-0");
      window._cutsceneVideoActive = false;
      if (state.introAuto !== false && !window._introTypeTimer && !window._introAutoTimer) {
        window._introAutoTimer = setTimeout(() => nextIntroLine(), 3400);
      }
    }
    function onCutsceneVideoEnded(jumpStep) {
      window._cutsceneVideoActive = false;
      if (state.introAuto === false) return;
      if (typeof state.introEndStep === "number" && (state.introStep || 0) >= state.introEndStep) {
        skipIntroStory();
        return;
      }
      if (typeof jumpStep === "number") {
        clearIntroTimers();
        if (typeof state.introEndStep === "number" && jumpStep > state.introEndStep) {
          skipIntroStory();
          return;
        }
        state.introStep = jumpStep;
        render();
      } else {
        nextIntroLine();
      }
    }
    function runIntroEffects(cur, isLast, autoPlay, ep) {
      const vid = document.getElementById("cutsceneVideo");
      window._cutsceneVideoActive = !!(vid && cur.videoSrc);
      clearIntroTimers();
      startCutsceneParticles(cur.fxMode || "qi");
      if (cur.sting) SoundEngine.dramaSting();
      else if (cur.showToken) {
        SoundEngine.dramaChime();
        try { confetti({ particleCount: 65, spread: 80, origin: { y: 0.45 }, colors: ["#C6993A", "#E8C670", "#4F7D5A"] }); } catch (e) {}
      } else {
        SoundEngine.flip();
      }
      if (isLast && ep) {
        state.watchedEpisodes = state.watchedEpisodes || {};
        if (!state.watchedEpisodes[ep.id]) {
          state.watchedEpisodes[ep.id] = true;
          addXp(15, `觀賞《${ep.title}》`);
        }
      }
      const el = document.getElementById("introSubtitleText");
      if (!el) return;
      const full = cur.text || "";
      let idx = 0;
      el.textContent = "";
      window._introTypeTimer = setInterval(() => {
        idx += 1;
        el.textContent = full.slice(0, idx);
        if (idx >= full.length) {
          clearInterval(window._introTypeTimer);
          window._introTypeTimer = null;
          if (autoPlay && !isLast && !window._cutsceneVideoActive) {
            window._introAutoTimer = setTimeout(() => nextIntroLine(), 3400);
          }
        }
      }, 28);
    }
    function selectDramaEpisode(epId) {
      clearIntroTimers();
      SoundEngine.dramaChime();
      state.introEp = epId;
      state.introStep = 0;
      state.introEndStep = null;
      state.page = "intro";
      render();
    }
    function toggleIntroAuto() {
      SoundEngine.click();
      state.introAuto = state.introAuto === false ? true : false;
      render();
    }
    function startIntroStory(epId = 1, startStep = 0, endStep = null) {
      SoundEngine.dramaChime();
      clearIntroTimers();
      state.introEp = epId;
      state.introStep = startStep;
      state.introEndStep = endStep;
      state.introAuto = true;
      state.page = "intro";
      render();
    }
    function nextIntroLine() {
      clearIntroTimers();
      SoundEngine.click();
      const epId = state.introEp || 1;
      const u = state.user;
      const char = CHARACTERS[u.charId] || CHARACTERS.cat;
      const npcMap = Object.fromEntries(NPCS.map(n => [n.id, n]));
      const ep = getDramaEpisodes(u, char, npcMap).find(e => e.id === epId);
      const epMax = ep ? ep.scenes.length - 1 : 4;
      const maxStep = (typeof state.introEndStep === 'number') ? Math.min(epMax, state.introEndStep) : epMax;
      const curScene = ep ? ep.scenes[state.introStep || 0] : null;
      if ((state.introStep || 0) >= maxStep) {
        skipIntroStory();
      } else if (window._cutsceneVideoActive && curScene && typeof curScene.videoJumpStep === "number") {
        state.introStep = curScene.videoJumpStep;
        render();
      } else {
        state.introStep = (state.introStep || 0) + 1;
        render();
      }
    }
    function skipIntroStory() {
      clearIntroTimers();
      SoundEngine.xp();
      state.introEndStep = null;
      state.page = "hall";
      saveState();
      showToast(`歡迎 ${state.user.daoTitle} 駕臨被單宗宗門主城！`, "gold");
      render();
    }
    function confirmCharacter() {
      if (!state.user.charName.trim()) state.user.charName = "小糰子";
      if (!state.user.daoTitle.trim()) state.user.daoTitle = "被單真君";
      SoundEngine.breakthrough();
      clearIntroTimers();
      state.user.loggedIn = true;
      state.user.hasCreatedChar = true;
      state.introEp = 1;
      state.introStep = 0;
      state.introEndStep = 0;
      state.introAuto = true;
      state.page = "intro";
      state.logs.unshift(`以「${state.user.daoTitle}」之名正式接管被單宗！`);
      saveState();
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
      state.libraryFilter.previewLimit = 100;
      render();
    }
    function showMoreLibraryWords() {
      SoundEngine.click();
      state.libraryFilter.previewLimit = (state.libraryFilter.previewLimit || 100) + 120;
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
    function triggerStudyCombo(isHit) {
      if (isHit) {
        state.studySession.combo = (state.studySession.combo || 0) + 1;
        const c = state.studySession.combo;
        if (c >= 2) SoundEngine.combo(c);
        if (c > 0 && c % 5 === 0) {
          try { confetti({ particleCount: 35, spread: 55, origin: { y: 0.6 }, colors: ["#4F7D5A", "#C6993A", "#FAF6EE"] }); } catch (e) {}
          showToast(`🔥 連擊 x${c}！道心大進，靈氣爆發！`, "gold");
        }
      } else {
        state.studySession.combo = 0;
      }
    }
    function markStudyWord(wordId, status) {
      state.mastery[wordId] = status;
      state.user.totalReviews += 1;
      state.quests.studyCount += 1;
      const xpMap = { familiar: 15, unfamiliar: 8, unknown: 5 };
      const gain = xpMap[status] || 5;
      state.studySession.sessionXp += gain;
      triggerStudyCombo(status === "familiar");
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
        triggerStudyCombo(true);
        state.mastery[curr.id] = "familiar";
        state.user.totalReviews += 1;
        state.quests.studyCount += 1;
        s.sessionXp += 15;
        addXp(15);
      } else {
        s.spellResult = "wrong";
        triggerStudyCombo(false);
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
        triggerStudyCombo(true);
        state.user.totalReviews += 1;
        state.quests.studyCount += 1;
        s.sessionXp += 15;
        addXp(15);
      } else {
        state.mastery[curr.id] = "unfamiliar";
        triggerStudyCombo(false);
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
        playerHp: getRpgPlayerStats().maxHp,
        playerMaxHp: getRpgPlayerStats().maxHp,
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
    function setTrialSkill(sk) {
      SoundEngine.click();
      state.trial.skillId = sk;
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
        const stats = getRpgPlayerStats();
        const skill = t.skillId || "slash";
        const dmg = skill === "pet" ? stats.atk + 8 : skill === "heal" ? Math.max(14, stats.atk - 4) : stats.atk;
        t.bossHp = Math.max(0, t.bossHp + 20 - dmg); // adjust from -20 base to skill dmg
        if (skill === "heal" && t.playerHp < t.playerMaxHp) {
          t.playerHp = Math.min(t.playerMaxHp, t.playerHp + 1);
        }
        const isAlpaca = state.user.petId === "alpaca";
        t.lastEvent = skill === "pet" && isAlpaca
          ? `💦 仙界草泥馬發動本能「神聖吐口水」，對 ${monster.name} 造成 ${dmg} 點暴擊傷害！`
          : skill === "heal"
            ? `🔥 施展「宗主靈氣訣」，造成 ${dmg} 點傷害並回復 1 顆生命值！`
            : `⚔️ 施展「萬語破魔斬」，對 ${monster.name} 造成 ${dmg} 點傷害！`;
        state.mastery[qItem.word.id] = "familiar";
        if (isAlpaca) SoundEngine.spit();
        SoundEngine.hit();
        addXp(20, `在與 ${monster.name} 對決中答對「${qItem.word.word}」`);
        saveState();
        render();
        if (isAlpaca) {
          requestAnimationFrame(() => triggerAlpacaSpit(document.getElementById("trialPetAvatar"), document.getElementById("bossCard"), "💦 吐口水淨化！"));
        }
        return;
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
          const rpg = ensureRpgState();
          rpg.kills = (rpg.kills || 0) + 1;
          const stoneGain = 25 + monster.stage * 15;
          rpg.spiritStones = (rpg.spiritStones || 0) + stoneGain;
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
      SoundEngine.combo(4);
      addXp(10, "餵食洞府靈寵");
      try { confetti({ particleCount: 22, spread: 50, origin: { y: 0.6 }, colors: ["#4F7D5A", "#E2BE6B", "#D8EAE0"] }); } catch (e) {}
      render();
      const petEl = document.getElementById("cavePetImg");
      if (petEl) petEl.classList.add("animate-pet-happy");
    }
    function triggerAlpacaSpit(fromEl, toEl, labelText = "💦 呸！") {
      if (!fromEl) return;
      const fr = fromEl.getBoundingClientRect();
      const tr = toEl ? toEl.getBoundingClientRect() : { left: fr.left + 220, top: fr.top - 10, width: 80, height: 60 };
      const startX = fr.left + fr.width * 0.72;
      const startY = fr.top + fr.height * 0.35;
      const endX = tr.left + tr.width * 0.45;
      const endY = tr.top + tr.height * 0.42;

      const drops = ["💦", "💧", "🫧", "💧", "💦", "💧", "✨"];
      drops.forEach((glyph, i) => {
        const el = document.createElement("div");
        el.textContent = glyph;
        const jx = (Math.random() - 0.5) * 34;
        const jy = (Math.random() - 0.5) * 34;
        el.style.cssText = `position:fixed;left:${startX}px;top:${startY}px;z-index:9999;pointer-events:none;font-size:${16 + (i % 3) * 5}px;--spit-dx:${Math.round(endX - startX + jx)}px;--spit-dy:${Math.round(endY - startY + jy)}px;animation:spitProjectile ${0.38 + i * 0.045}s cubic-bezier(0.2,0.8,0.4,1) ${i * 0.035}s forwards;filter:drop-shadow(0 2px 4px rgba(79,125,90,0.45));`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 800);
      });

      setTimeout(() => {
        const pop = document.createElement("div");
        pop.textContent = labelText;
        pop.style.cssText = `position:fixed;left:${endX}px;top:${endY}px;z-index:9999;pointer-events:none;padding:4px 10px;border-radius:999px;background:#FAF6EE;border:2px solid #4F7D5A;color:#1C3B2B;font-weight:800;font-size:13px;box-shadow:0 4px 12px rgba(28,59,43,0.2);animation:spitPop 0.85s ease-out forwards;`;
        document.body.appendChild(pop);
        setTimeout(() => pop.remove(), 900);
      }, 260);
    }
    function alpacaSpitDemo() {
      SoundEngine.spit();
      const img = document.getElementById("cavePetImg");
      const tgt = document.getElementById("cavePetTarget");
      if (img) {
        img.classList.remove("animate-alpaca-recoil");
        void img.offsetWidth;
        img.classList.add("animate-alpaca-recoil");
        triggerAlpacaSpit(img, tgt, "💦 吐口水真君・呸！");
      }
      showToast("💦 仙界草泥馬發揮本能「呸！」出神聖口水，方圓十里心魔退散！");
    }
    function petInteract() {
      if (state.user.petId === "alpaca") {
        alpacaSpitDemo();
      } else {
        feedPet();
      }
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
      } else if (state.page === "intro") {
        root.innerHTML = renderIntro();
      } else {
        let content = "";
        if (state.page === "hall") content = renderHall();
        else if (state.page === "library") content = renderLibrary();
        else if (state.page === "custom") content = renderCustom();
        else if (state.page === "study") content = renderStudy();
        else if (state.page === "trial") content = renderTrial();
        else if (state.page === "cave") content = renderCave();

        const isRpgWorld = state.page === "hall" && state.uiMode !== "simple";
        if (!isRpgWorld) destroyPhaserRpg();
        if (state.page !== 'trial' || !state.trial.active) destroyPhaserBattle();
        root.innerHTML = isRpgWorld ? `
          <main class="min-h-screen w-full bg-ink-deep p-1.5 sm:p-2">
            <div class="w-full max-w-[1680px] mx-auto page-enter">
              ${content}
            </div>
          </main>
        ` : `
          ${renderSidebar()}
          <main class="lg:pl-64 pb-20 lg:pb-10">
            <div class="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8 page-enter">
              ${state.uiMode === "simple" ? (state.page === "hall" ? "" : `
                <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <button onclick="navigate('hall')" class="px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#B88B44]/50 text-[#3A240E] text-xs font-bold shadow-sm hover:bg-[#F8F1E1] transition flex items-center gap-1.5">
                    ← 返回簡潔總覽
                  </button>
                  <button onclick="setUiMode('rpg')" class="px-4 py-2 rounded-xl jade-plaque-gold text-[#2B1A06] text-xs font-black shadow flex items-center gap-1.5">
                    🗺️ 進入 2D 仙俠小世界
                  </button>
                </div>
              `) : `
                <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <button onclick="navigate('hall')" class="px-4 py-2 rounded-xl jade-plaque-gold text-[#2B1A06] text-xs font-black shadow flex items-center gap-1.5">
                    🗺️ 返回 2D RPG 宗門世界
                  </button>
                  <button onclick="setUiMode('simple')" class="px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#B88B44]/50 text-[#3A240E] text-xs font-bold shadow-sm hover:bg-[#F8F1E1] transition flex items-center gap-1.5">
                    📋 切換簡潔介面
                  </button>
                </div>
              `}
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
