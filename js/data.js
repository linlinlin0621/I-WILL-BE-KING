// =========================================================================
    // 1. ASSETS & REALM SYSTEM & PETS & TOEIC DATA
    // =========================================================================
    const ASSETS = {
      heroBg: "assets/hero_bg.jpg",
      coverKeyVisual: "assets/cover_key_visual.jpg",
      catImg: "assets/breeds/cat_orange.jpg",
      dogImg: "assets/breeds/dog_shiba.jpg"
    };

    const REALMS = [
      { id: 0, name: "小廢材", minXp: 0, maxXp: 100, badge: "🌿", title: "被單宗外門雜役", desc: "剛領到一條薄被單，連 Apple 都常唸成阿婆。" },
      { id: 1, name: "煉氣期", minXp: 100, maxXp: 250, badge: "🍃", title: "竹林聽風弟子", desc: "開始感應天地單字靈氣，聽得懂會議議程了。" },
      { id: 2, name: "築基期", minXp: 250, maxXp: 500, badge: "🎋", title: "玉簡抄經執事", desc: "單字根基漸穩，看到商業合約不再眼神渙散。" },
      { id: 3, name: "金丹期", minXp: 500, maxXp: 850, badge: "✨", title: "金丹被單護法", desc: "體內凝結多益金丹，600分關卡如履平地！" },
      { id: 4, name: "元嬰期", minXp: 850, maxXp: 1300, badge: "🪷", title: "萬語天書長老", desc: "元嬰初成，連財務報表與英文書信都能秒讀。" },
      { id: 5, name: "化神期", minXp: 1300, maxXp: 1900, badge: "☁️", title: "御風化神尊者", desc: "心魔見你都要繞道走，800分已成囊中之物。" },
      { id: 6, name: "渡劫期", minXp: 1900, maxXp: 2600, badge: "⚡", title: "九重雷劫真人", desc: "直面高階同義替換天劫，離飛升僅一步之遙！" },
      { id: 7, name: "飛升期", minXp: 2600, maxXp: 9999, badge: "👑", title: "被單宗至尊宗主", desc: "參透《萬語天書》，成功飛升！全宗貓狗皆聽你號令。" }
    ];

    const CHARACTERS = {
      cat: {
        id: "cat",
        name: "喵喵大王",
        style: "傲嬌・懶散・偶爾毒舌",
        img: ASSETS.catImg,
        slogan: "「本座只是在被單裡閉關，才不是在睡懶覺！順便背十個單字給本座看看。」",
        quotes: [
          "哼，這個單字你昨天才看過，魚的記憶都比你好嗎？",
          "不錯嘛，勉勉強強有本座當年一成的風範。",
          "背完這輪就准你摸一下本座的尾巴，僅限三秒！",
          "把被單蓋好，靈氣才不會漏掉，英文也是。"
        ]
      },
      dog: {
        id: "dog",
        name: "熱血小汪",
        style: "熱血・忠誠・過度積極",
        img: ASSETS.dogImg,
        slogan: "「宗主大人！今天我們也要一起衝破天際！背完一百個單字再去吃罐罐！」",
        quotes: [
          "汪嗚！這股英文靈氣好澎湃！我們一定可以飛升的！",
          "沒關係！忘記的單字就是心魔，小汪陪你再砍它十遍！",
          "宗主大人好厲害！發音標準到連隔壁山頭的烏龜都鼓掌了！",
          "衝啊！為了被單宗的榮耀，今天也要全力修煉！"
        ]
      }
    };

    const BREEDS = {
      cat: [
        { id: "orange", name: "橘貓", desc: "大橘為重・皇冠披風", swatch: "#E89B4C", img: "assets/breeds/cat_orange.jpg" },
        { id: "tuxedo", name: "賓士貓", desc: "黑白雙煞・正裝宗主", swatch: "#2C3236", img: "assets/breeds/cat_tuxedo.jpg" },
        { id: "ragdoll", name: "布偶貓", desc: "仙氣藍瞳・軟萌貴族", swatch: "#D6C5B3", img: "assets/breeds/cat_ragdoll.jpg" },
        { id: "white", name: "白貓", desc: "雪玉仙喵・一塵不染", swatch: "#FAF6EE", img: "assets/breeds/cat_white.jpg" },
        { id: "black", name: "黑貓", desc: "玄冥墨喵・金瞳夜行", swatch: "#24282B", img: "assets/breeds/cat_black.jpg" },
        { id: "siamese", name: "暹羅貓", desc: "焦糖挖煤・高冷毒舌", swatch: "#7D6252", img: "assets/breeds/cat_siamese.jpg" }
      ],
      dog: [
        { id: "shiba", name: "柴犬", desc: "忠犬小柴・熱血滿點", swatch: "#E09B4B", img: "assets/breeds/dog_shiba.jpg" },
        { id: "husky", name: "哈士奇", desc: "二哈拆宗・冰藍神瞳", swatch: "#6F7B85", img: "assets/breeds/dog_husky.jpg" },
        { id: "chihuahua", name: "吉娃娃", desc: "暴走小吉・大耳戰神", swatch: "#D8B384", img: "assets/breeds/dog_chihuahua.jpg" },
        { id: "maltese", name: "馬爾濟斯", desc: "棉花糖汪・蓬鬆仙氣", swatch: "#FAF6EE", img: "assets/breeds/dog_maltese.jpg" },
        { id: "golden", name: "金毛", desc: "暖男黃金・微笑宗師", swatch: "#E5B96B", img: "assets/breeds/dog_golden.jpg" },
        { id: "spitz", name: "狐狸犬", desc: "銀狐疾風・尖耳靈動", swatch: "#EDE8DD", img: "assets/breeds/dog_spitz.jpg" }
      ]
    };
