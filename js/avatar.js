function getBreed(charId, breedId) {
      const list = BREEDS[charId] || BREEDS.cat;
      return list.find(b => b.id === breedId) || list[0];
    }

    function renderCharacterAvatar(charId, breedId, sizeClass = "w-28 h-28", roundedClass = "rounded-2xl") {
      const b = getBreed(charId, breedId);
      return `<img src="${b.img}" alt="${escapeHtml(b.name)}" class="${sizeClass} ${roundedClass} object-cover border-2 border-gold/60 shadow-md shrink-0 bg-beige" />`;
    }

    const UNIFIED_GEAR = {
      cat: { name: "宗主小皇冠 + 竹葉金邊披風", icon: "👑", desc: "全貓咪品種統一配備：傲嬌霸氣與仙氣兼具" },
      dog: { name: "熱血宗門頭帶 + 竹葉金邊披風", icon: "🎋", desc: "全狗狗品種統一配備：全力修煉絕不退縮" }
    };
