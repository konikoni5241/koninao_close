/* =========================================================
   垢抜け関西人の服装診断
   - 外部ライブラリなし / 回答は端末内(localStorage)だけに保存し、外部送信しません
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     ★ 設定（ここだけ書き換えればOK）
     --------------------------------------------------------- */
  var CONFIG = {
    // 垢抜け関西人のInstagram URL（例: 'https://www.instagram.com/xxxxx/'）
    instagramUrl: 'https://www.instagram.com/koninao_52chan/',
    // シェア文に入れるURL。空なら今開いているページのURLを使います
    siteUrl: '',
    // 端末内保存のキー（形式を変えたら数字を上げる）
    storageKey: 'akanuke-fashion-v1'
  };

  /* ---------------------------------------------------------
     ファッション系統
     K=きれいめ系 / C=シンプルカジュアル系 / S=ストリート系 / R=韓国系
     --------------------------------------------------------- */
  var TYPE_KEYS = ['K', 'C', 'S', 'R'];
  // 同点が最後まで残ったときの優先順（初心者が取り入れやすい順）
  var FALLBACK_ORDER = ['C', 'K', 'R', 'S'];

  var TYPES = {
    K: {
      name: 'きれいめ系', en: 'CLEAN STYLE',
      catch: '大人っぽく、清潔感のある服装がおすすめ！',
      desc: 'シャツやスラックスなど「ちゃんとして見える」アイテムを軸に、シンプルで上品にまとめるスタイル。派手さより清潔感と落ち着きで差がつく。',
      features: ['清潔感がある', '大人っぽい', '落ち着いた印象', 'シンプルで上品'],
      keyItems: ['無地のシャツ', 'スラックス', 'きれいめなカーディガン', 'シンプルなスニーカー'],
      colors: ['白', '黒', 'ネイビー', 'グレー', 'ベージュ'],
      rule: 'ベースは白・黒・ネイビー。柄より「シワのなさ」と「サイズの合い方」で勝負。'
    },
    C: {
      name: 'シンプルカジュアル系', en: 'SIMPLE CASUAL',
      catch: '気取らず、自然体で着こなせる服装がおすすめ！',
      desc: '無地Tシャツ・スウェット・デニムなど定番アイテムで作る、親しみやすいスタイル。初心者でも失敗しにくく、学校帰りから休日まで合わせやすい。',
      features: ['親しみやすい', '気取らない', '初心者でも取り入れやすい', '日常に合わせやすい'],
      keyItems: ['無地のTシャツ', 'スウェット', 'ストレートデニム', '白や黒のスニーカー'],
      colors: ['白', 'グレー', 'ネイビー', 'インディゴ', '黒'],
      rule: '無地×定番でOK。ロゴや柄は全身で1か所まで。'
    },
    S: {
      name: 'ストリート系', en: 'STREET STYLE',
      catch: 'ゆったりシルエットで、存在感のある服装がおすすめ！',
      desc: 'オーバーサイズのトップスやワイドパンツで作る、トレンド感と迫力のあるスタイル。ゆったりしている分、色数と足元のバランスで垢抜けが決まる。',
      features: ['トレンド感がある', 'ゆったりしたシルエット', '存在感がある', '個性を出しやすい'],
      keyItems: ['オーバーサイズTシャツ', 'パーカー', 'ワイドパンツ', 'ボリューム感のあるスニーカー'],
      colors: ['黒', '白', 'グレー', 'オリーブ', 'ベージュ'],
      rule: '服がゆったりな分、色は全身2〜3色に絞る。靴はボリュームのあるものでバランスを取る。'
    },
    R: {
      name: '韓国系', en: 'KOREAN STYLE',
      catch: 'シルエット重視で、今っぽく洗練された服装がおすすめ！',
      desc: 'ショート丈のトップス×太めのスラックスなど、シルエットで脚長に見せるスタイル。シンプルな無地アイテムでも「形」でおしゃれに見えるのが強み。',
      features: ['トレンド感がある', '洗練された印象', 'シルエットを重視', 'シンプルながらおしゃれ'],
      keyItems: ['ショート丈のアウター', 'ワイドスラックス', '無地のニット', 'シンプルなレザー調シューズ'],
      colors: ['黒', 'アイボリー', 'グレー', 'ベージュ', 'ブラウン'],
      rule: '「上は短め・下は太め」で脚長に。色は同系色の濃淡でまとめる。'
    }
  };

  /* ---------------------------------------------------------
     質問とスコア
     score: 各系統への加点（Q1〜Q6のみ）
     重み: Q1（なりたい雰囲気）とQ6（重視すること）は「目指す方向」なので 1.5倍
     --------------------------------------------------------- */
  var QUESTIONS = [
    {
      q: 'どんな雰囲気になりたい？', section: 'STYLE', weight: 1.5, hint: '「こう見られたい」で選んでな！',
      short: 'なりたい雰囲気',
      options: [
        { t: '大人っぽくて落ち着いた感じ', score: { K: 3, R: 1 } },
        { t: '自然体で親しみやすい感じ', score: { C: 3, K: 1 } },
        { t: 'かっこよくて存在感のある感じ', score: { S: 3, R: 1 } },
        { t: '今っぽくて洗練された感じ', score: { R: 3, K: 1 } }
      ]
    },
    {
      q: '普段の服装に一番近いのは？', section: 'STYLE', weight: 1, hint: '今いちばんよく着てる服でOK！',
      short: '普段の服装',
      options: [
        { t: 'シャツやスラックス', score: { K: 3, R: 1 } },
        { t: 'Tシャツやデニム', score: { C: 3, S: 1 } },
        { t: 'パーカーやワイドパンツ', score: { S: 3, C: 1 } },
        { t: 'ニットや韓国風のアイテム', score: { R: 3, K: 1 } }
      ]
    },
    {
      q: '好きなトップスは？', section: 'ITEM', weight: 1, hint: '持ってなくても「好き」で選んでええで',
      short: '好きなトップス',
      options: [
        { t: 'シャツ', score: { K: 3, R: 1 } },
        { t: '無地Tシャツ', score: { C: 3, K: 1 } },
        { t: 'オーバーサイズのパーカー', score: { S: 3, C: 1 } },
        { t: 'ニットや短丈トップス', score: { R: 3, S: 1 } }
      ]
    },
    {
      q: '好きなパンツは？', section: 'ITEM', weight: 1, hint: 'シルエットのイメージで選んでな',
      short: '好きなパンツ',
      options: [
        { t: 'スラックス', score: { K: 3, R: 1 } },
        { t: 'ストレートデニム', score: { C: 3, K: 1 } },
        { t: 'ワイドカーゴパンツ', score: { S: 3, C: 1 } },
        { t: 'ワイドスラックス', score: { R: 3, S: 1 } }
      ]
    },
    {
      q: '靴を選ぶなら？', section: 'ITEM', weight: 1, hint: '足元で印象はかなり変わるで',
      short: '選ぶ靴',
      options: [
        { t: 'ローファー', score: { K: 3, R: 1 } },
        { t: 'シンプルなスニーカー', score: { C: 3, K: 1 } },
        { t: 'ボリュームのあるスニーカー', score: { S: 3, R: 1 } },
        { t: 'スタイリッシュなレザー調シューズ', score: { R: 3, K: 1 } }
      ]
    },
    {
      q: '服装で一番重視したいことは？', section: 'STYLE', weight: 1.5, hint: 'ひとつに絞るならどれ？',
      short: '重視したいこと',
      options: [
        { t: '大人っぽさ', score: { K: 3, R: 1 } },
        { t: '着回しやすさ', score: { C: 3, K: 1 } },
        { t: '個性や存在感', score: { S: 3, R: 1 } },
        { t: 'トレンド感', score: { R: 3, S: 1 } }
      ]
    },
    {
      q: '自分の服のサイズ感は？', section: 'CHECK', hint: '正直に答えるほど改善点が正確になるで',
      options: [
        { t: '大きすぎたり小さすぎたりする' },
        { t: 'サイズ感が合っているか分からない' },
        { t: 'ゆったりした服が好きだが、バランスが難しい' },
        { t: '好みに合ったサイズ感を選べている' }
      ]
    },
    {
      q: '服装で一番困っていることは？', section: 'CHECK', hint: 'いちばん近いものを選んでな',
      options: [
        { t: '上下の組み合わせが分からない' },
        { t: '色の組み合わせが分からない' },
        { t: '何を買えばいいか分からない' },
        { t: '服はあるけど、おしゃれに見えない' }
      ]
    },
    {
      q: '服に使える予算は？', section: 'PLAN', hint: '0円でもちゃんと改善できるで！',
      options: [
        { t: 'できれば0円' },
        { t: '3,000円以内' },
        { t: '5,000円以内' },
        { t: '10,000円以上' }
      ]
    },
    {
      q: '普段どんな場面で着る服が欲しい？', section: 'PLAN', hint: 'ラスト1問！',
      options: [
        { t: '学校帰り・普段のお出かけ' },
        { t: '友達と遊ぶとき' },
        { t: 'デート' },
        { t: 'どんな場面でも使える服' }
      ]
    }
  ];

  var BUDGETS = [
    { key: 'zero', label: '0円', cap: 0 },
    { key: 'b3', label: '3,000円以内', cap: 3000 },
    { key: 'b5', label: '5,000円以内', cap: 5000 },
    { key: 'b10', label: '10,000円以上', cap: Infinity }
  ];
  var SCENES = [
    { key: 'daily', label: '学校帰り・普段のお出かけ', coordTitle: '普段のお出かけ向け' },
    { key: 'friends', label: '友達と遊ぶとき', coordTitle: '友達と遊ぶとき向け' },
    { key: 'date', label: 'デート', coordTitle: 'デート向け' },
    { key: 'any', label: 'どんな場面でも', coordTitle: 'どんな場面でも使える万能' }
  ];

  /* ---------------------------------------------------------
     色（イラスト用）
     --------------------------------------------------------- */
  var COLOR = {
    '白': '#f6f6f3', '黒': '#1b1b1b', 'グレー': '#a3a3a3', 'ライトグレー': '#cfcfcf', 'チャコール': '#4b4b4b',
    'ネイビー': '#253250', 'ベージュ': '#d9c8a9', 'アイボリー': '#eee7d6', 'ブラウン': '#6e5038',
    'オリーブ': '#5d6140', 'インディゴ': '#3a5373', '淡色ブルー': '#8ea8c3'
  };

  /* ---------------------------------------------------------
     コーディネート
     part: { name: 表示名, color: 色名, shape: イラストの形, fit: slim/regular/over }
     top.shape: tee / shirt / sweat / hoodie / knit
     outer.shape: cardigan / short / coat / blouson
     pants.shape: slim / straight / wide
     shoes.shape: sneaker / chunky / loafer
     alt: 0円のとき「手持ちで代用するなら」
     --------------------------------------------------------- */
  function P(name, color, shape, fit) { return { name: name, color: color, shape: shape, fit: fit || 'regular' }; }

  var COORDS = {
    K: {
      beginner: {
        outer: P('ネイビーのカーディガン（寒い日）', 'ネイビー', 'cardigan'),
        top: P('白の無地Tシャツ', '白', 'tee'),
        pants: P('黒のスラックス', '黒', 'straight'),
        shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
        point: '色を白・黒・紺の3色に抑えて、清潔感のあるコーデに！Tシャツはシワのないものを。',
        alt: '黒スラックスがなければ、黒か紺の細すぎない長ズボンでOK。'
      },
      scene: {
        daily: {
          outer: P('ネイビーのカーディガン', 'ネイビー', 'cardigan'),
          top: P('白の無地Tシャツ', '白', 'tee'),
          pants: P('グレーのスラックス', 'グレー', 'straight'),
          shoes: P('黒のシンプルなスニーカー', '黒', 'sneaker'),
          point: 'カーディガンを羽織るだけで一気に大人っぽく。ボタンは全部開けて縦のラインを作る。',
          alt: 'カーディガンがなければ、無地のジップパーカー（黒・紺・グレー）で代用。'
        },
        friends: {
          outer: P('ネイビーのブルゾン（寒い日）', 'ネイビー', 'blouson'),
          top: P('白のボタンダウンシャツ', '白', 'shirt'),
          pants: P('ベージュのチノパン', 'ベージュ', 'straight'),
          shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
          point: 'シャツは第1ボタンを開けて、袖を軽くまくるとカジュアルに。遊びでも浮かないきれいめ。',
          alt: 'チノパンがなければ、黒やベージュの無地パンツで。シャツは制服以外の白シャツがベスト。'
        },
        date: {
          outer: P('黒のステンカラーコート（寒い日）', '黒', 'coat'),
          top: P('アイボリーの無地ニット', 'アイボリー', 'knit'),
          pants: P('黒のスラックス', '黒', 'straight'),
          shoes: P('黒のローファー', '黒', 'loafer'),
          point: '柔らかい色のニットで優しい印象に。足元をローファーにすると一段大人っぽくなる。',
          alt: 'ローファーがなければ、黒のシンプルなスニーカーをきれいに磨いて代用。'
        },
        any: {
          outer: P('ネイビーのカーディガン（寒い日）', 'ネイビー', 'cardigan'),
          top: P('白の無地シャツ', '白', 'shirt'),
          pants: P('黒のスラックス', '黒', 'straight'),
          shoes: P('黒のレザー調スニーカー', '黒', 'sneaker'),
          point: '白シャツ×黒スラックスは最強の万能コンビ。学校行事からお出かけまで外さない。',
          alt: 'シャツはアイロンをかけるだけで印象が別物に。'
        }
      },
      advanced: {
        outer: P('チャコールのコート', 'チャコール', 'coat'),
        top: P('グレーのニット（白シャツの裾を少し出す）', 'グレー', 'knit'),
        pants: P('ベージュのスラックス', 'ベージュ', 'straight'),
        shoes: P('黒のローファー', '黒', 'loafer'),
        point: 'ニットの下から白シャツの裾と襟を少し見せるレイヤードで、上品な奥行きを。',
        alt: 'ニット＋シャツの重ね着は手持ちでも再現しやすい。まずは重ねる練習から。'
      }
    },
    C: {
      beginner: {
        outer: P('黒のジップパーカー（寒い日）', '黒', 'cardigan'),
        top: P('白の無地Tシャツ', '白', 'tee'),
        pants: P('インディゴのストレートデニム', 'インディゴ', 'straight'),
        shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
        point: '白T×デニム×白スニーカーは失敗しない王道。Tシャツは首元がヨレてないものを。',
        alt: 'デニムがなければ、黒か紺の無地パンツでOK。'
      },
      scene: {
        daily: {
          outer: null,
          top: P('グレーの無地スウェット', 'グレー', 'sweat'),
          pants: P('黒のストレートパンツ', '黒', 'straight'),
          shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
          point: 'スウェットは無地を選ぶだけで部屋着感が消える。下を黒にして引き締める。',
          alt: 'スウェットはロゴが小さいものなら手持ちでもOK。'
        },
        friends: {
          outer: P('黒のMA-1（寒い日）', '黒', 'blouson'),
          top: P('ネイビーのスウェット', 'ネイビー', 'sweat'),
          pants: P('淡色ブルーのストレートデニム', '淡色ブルー', 'straight'),
          shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
          point: '淡い色のデニムで明るく爽やかに。歩き回る日でも動きやすい。',
          alt: '淡色デニムがなければ、普通の色のデニムで十分。'
        },
        date: {
          outer: P('ネイビーのカーディガン', 'ネイビー', 'cardigan'),
          top: P('白の無地Tシャツ', '白', 'tee'),
          pants: P('インディゴのストレートデニム', 'インディゴ', 'straight'),
          shoes: P('黒のシンプルなスニーカー', '黒', 'sneaker'),
          point: 'いつものTシャツ×デニムにカーディガンを足すだけで「ちゃんと感」が出る。',
          alt: 'カーディガンがなければ、無地のシャツを羽織りにしてもOK。'
        },
        any: {
          outer: P('黒のジップパーカー（寒い日）', '黒', 'cardigan'),
          top: P('白の無地Tシャツ', '白', 'tee'),
          pants: P('黒のストレートデニム', '黒', 'straight'),
          shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
          point: '白×黒のモノトーンはどこに行っても浮かない。迷ったらこれ。',
          alt: '黒いパンツなら何でも代用OK。ジャージ素材は避けよう。'
        }
      },
      advanced: {
        outer: P('ベージュのコーチジャケット', 'ベージュ', 'blouson'),
        top: P('グレーのスウェット（白Tの裾を少し出す）', 'グレー', 'sweat'),
        pants: P('黒のストレートデニム', '黒', 'straight'),
        shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
        point: 'スウェットの裾から白Tを1〜2cm見せて、靴の白と色をつなげる（色の連動）のが上級ワザ。',
        alt: '白Tを中に着て裾を少し出すだけなら、手持ちですぐできる。'
      }
    },
    S: {
      beginner: {
        outer: null,
        top: P('黒のオーバーサイズパーカー', '黒', 'hoodie', 'over'),
        pants: P('グレーのワイドパンツ', 'グレー', 'wide'),
        shoes: P('白のボリュームスニーカー', '白', 'chunky'),
        point: '上がゆったりなら、色は黒・グレー・白の3色に抑える。ロゴは小さめが垢抜けの近道。',
        alt: 'パーカーはワンサイズ大きめを持っていればそれでOK。'
      },
      scene: {
        daily: {
          outer: P('黒のMA-1（寒い日）', '黒', 'blouson'),
          top: P('白のオーバーサイズTシャツ', '白', 'tee', 'over'),
          pants: P('黒のワイドパンツ', '黒', 'wide'),
          shoes: P('黒のボリュームスニーカー', '黒', 'chunky'),
          point: '白T×黒ワイドのシンプル配色で、ゆったりでもだらしなく見えない。',
          alt: '大きめの白Tなら手持ちのものでOK。首元のヨレだけはチェック。'
        },
        friends: {
          outer: null,
          top: P('グレーのオーバーサイズパーカー', 'グレー', 'hoodie', 'over'),
          pants: P('オリーブのワイドカーゴパンツ', 'オリーブ', 'wide'),
          shoes: P('白のボリュームスニーカー', '白', 'chunky'),
          point: 'カーゴのポケットがアクセント。差し色はオリーブ1色だけに絞る。',
          alt: 'カーゴがなければ黒や紺のワイドパンツで代用。'
        },
        date: {
          outer: P('黒のショート丈ダウン（寒い日）', '黒', 'short'),
          top: P('黒の無地オーバーサイズスウェット', '黒', 'sweat', 'over'),
          pants: P('ベージュのワイドチノ', 'ベージュ', 'wide'),
          shoes: P('白のボリュームスニーカー', '白', 'chunky'),
          point: 'デートはロゴ・柄を控えめに。ベージュで柔らかさを足すと近寄りやすい印象に。',
          alt: '無地のスウェットとベージュ系パンツがあれば再現できる。'
        },
        any: {
          outer: null,
          top: P('黒の無地パーカー', '黒', 'hoodie', 'over'),
          pants: P('黒のワイドパンツ', '黒', 'wide'),
          shoes: P('白のボリュームスニーカー', '白', 'chunky'),
          point: '上下黒のワントーンは合わせる手間ゼロ。白い靴で重さを抜く。',
          alt: '黒パーカー＋黒パンツなら手持ちで揃う人も多いはず。'
        }
      },
      advanced: {
        outer: P('黒のマウンテンパーカー', '黒', 'coat'),
        top: P('グレーのパーカー（白ロンTの裾を長めに出す）', 'グレー', 'hoodie', 'over'),
        pants: P('ベージュのワイドカーゴパンツ', 'ベージュ', 'wide'),
        shoes: P('黒のボリュームスニーカー', '黒', 'chunky'),
        point: '裾から白ロンTを見せる重ね着で立体感。足元は黒で全体を締める。',
        alt: 'パーカーの下に長めのTシャツを重ねるだけでも雰囲気は出る。'
      }
    },
    R: {
      beginner: {
        outer: P('黒のショート丈コート（寒い日）', '黒', 'short'),
        top: P('アイボリーの無地ニット', 'アイボリー', 'knit'),
        pants: P('黒のワイドスラックス', '黒', 'wide'),
        shoes: P('黒のレザー調シューズ', '黒', 'loafer'),
        point: 'トップスは腰くらいの短め丈、パンツは太め。この形だけで脚が長く見える。',
        alt: 'ニットがなければ無地のスウェットで。裾を前だけ軽くインしてもOK。'
      },
      scene: {
        daily: {
          outer: null,
          top: P('グレーの短め丈スウェット', 'グレー', 'sweat'),
          pants: P('黒のワイドスラックス', '黒', 'wide'),
          shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
          point: 'センタープレス（真ん中の折り目）入りのワイドスラックスで、ラフでも洗練された印象に。',
          alt: '太めの黒パンツがあれば代用OK。スウェットは裾をくしゅっと上げて短め丈に。'
        },
        friends: {
          outer: P('黒のショート丈ブルゾン', '黒', 'short'),
          top: P('白の無地Tシャツ', '白', 'tee'),
          pants: P('グレーのワイドスラックス', 'グレー', 'wide'),
          shoes: P('白のシンプルなスニーカー', '白', 'sneaker'),
          point: 'ショート丈アウターは韓国系の主役。インナーは白Tでシンプルに。',
          alt: 'アウターは丈が腰までの短めのものなら、手持ちのブルゾンでOK。'
        },
        date: {
          outer: P('ベージュのニットカーディガン', 'ベージュ', 'cardigan'),
          top: P('白の無地Tシャツ', '白', 'tee'),
          pants: P('黒のワイドスラックス', '黒', 'wide'),
          shoes: P('黒のレザー調シューズ', '黒', 'loafer'),
          point: 'ベージュのカーディガンで柔らかく、足元のレザー調シューズで大人っぽく締める。',
          alt: 'カーディガンは淡い色のものなら何でも合わせやすい。'
        },
        any: {
          outer: null,
          top: P('黒の無地ニット', '黒', 'knit'),
          pants: P('グレーのワイドスラックス', 'グレー', 'wide'),
          shoes: P('黒のレザー調シューズ', '黒', 'loafer'),
          point: '黒ニット×グレーのワイドスラックスは、学校行事にも休日にも使える万能コーデ。',
          alt: '無地のニットかスウェット＋太めのパンツで再現できる。'
        }
      },
      advanced: {
        outer: P('ブラウンのスエード調ショートブルゾン', 'ブラウン', 'short'),
        top: P('アイボリーのニット（白Tの裾を少し出す）', 'アイボリー', 'knit'),
        pants: P('ベージュのワイドスラックス', 'ベージュ', 'wide'),
        shoes: P('黒のレザー調シューズ', '黒', 'loafer'),
        point: 'アイボリー→ベージュ→ブラウンの同系色グラデーション。色の濃淡だけでおしゃれ上級者に。',
        alt: '茶色・ベージュ系の手持ちを集めて、同じ系統の色で揃えるところから。'
      }
    }
  };

  /* ---------------------------------------------------------
     優先して揃えたいアイテム
     price: 目安価格帯（プチプラ店でよく見かける価格帯の目安。実在の商品価格ではありません）
     vers: 着回しやすさ（1〜5）
     find: 0円のとき「手持ちから探すなら」
     --------------------------------------------------------- */
  var ITEMS = {
    K: [
      { name: '無地のシャツ（白）', reason: 'きれいめ系の主役。1枚でも羽織りでも使えて、清潔感が一番出せるアイテム。', price: [2000, 4000], color: '白・ライトブルー', combo: '黒やグレーのスラックス、デニムにも◎', vers: 5, find: '制服以外の白シャツがあれば最優先。アイロンをかけて使おう。' },
      { name: 'スラックス（黒）', reason: 'はくだけで大人っぽくなる。Tシャツでもシャツでも合わせられる万能パンツ。', price: [2000, 4000], color: '黒・グレー', combo: '白T、シャツ、ニット、カーディガンなんでも', vers: 5, find: '黒や紺の、細すぎず太すぎない長ズボンを探そう。' },
      { name: 'きれいめなカーディガン', reason: '羽織るだけでいつもの服がきれいめに変わる。体温調節もしやすい。', price: [2000, 4000], color: 'ネイビー・黒・グレー', combo: '白T＋スラックス、シャツ＋チノ', vers: 4, find: '無地で毛玉のないカーディガンかジップパーカーを探そう。' },
      { name: 'シンプルなスニーカー（白）', reason: '足元が清潔だと全身が垢抜ける。ロゴが目立たない白が一番合わせやすい。', price: [3000, 7000], color: '白・黒', combo: 'スラックスにもデニムにも', vers: 5, find: '今ある靴を洗うだけでも印象が大きく変わる。' },
      { name: '無地のニット', reason: '冬のきれいめに欠かせない。シャツを中に重ねると一気におしゃれに見える。', price: [2000, 4000], color: 'グレー・アイボリー・ネイビー', combo: 'スラックス、チノ、シャツの重ね着', vers: 4, find: '無地のニットやセーターがあれば、毛玉を取って使おう。' },
      { name: 'ローファー（黒）', reason: '足元を一段大人っぽくする。デートやイベントで差がつく。', price: [4000, 9000], color: '黒・ダークブラウン', combo: 'スラックス、チノパン', vers: 3, find: '黒の革靴やシンプルな黒スニーカーで代用できる。' }
    ],
    C: [
      { name: '無地のTシャツ（白）', reason: 'すべての基本。首元がしっかりした厚手を選ぶと1枚でもサマになる。', price: [1000, 2000], color: '白・黒・グレー', combo: 'デニム、黒パンツ、スウェットの下', vers: 5, find: '首元がヨレていない無地のTシャツを探そう。' },
      { name: 'ストレートデニム', reason: '細すぎず太すぎない形で、どんな体型でも合わせやすい定番。', price: [2000, 4000], color: 'インディゴ・黒', combo: '白T、スウェット、シャツ', vers: 5, find: 'ピタピタではないデニムかチノパンを探そう。' },
      { name: '無地のスウェット', reason: 'ロゴなしを選ぶだけで部屋着感ゼロ。秋冬の主役になる。', price: [2000, 3000], color: 'グレー・ネイビー・黒', combo: 'デニム、黒パンツ、白Tの重ね着', vers: 4, find: 'ロゴが小さいか無地のトレーナーを探そう。' },
      { name: 'シンプルなスニーカー', reason: '白か黒の無地スニーカーは何にでも合う。カジュアル系の土台。', price: [3000, 7000], color: '白・黒', combo: 'デニム、チノ、黒パンツ', vers: 5, find: '今ある靴の汚れを落として、ひもを白に替えるだけでも◎' },
      { name: '黒のストレートパンツ', reason: 'デニム以外にもう1本あると着回しが一気に広がる。', price: [2000, 4000], color: '黒・チャコール', combo: '白T、スウェット、カーディガン', vers: 5, find: '黒の無地パンツ（ジャージ素材以外）を探そう。' },
      { name: 'MA-1・コーチジャケット', reason: '羽織るだけで「おしゃれしてる感」が出る冬の主役。', price: [4000, 8000], color: '黒・ネイビー・ベージュ', combo: '白T＋デニム、スウェット＋黒パンツ', vers: 4, find: '無地のブルゾンやジャンパーがあればOK。' }
    ],
    S: [
      { name: 'オーバーサイズの無地パーカー', reason: 'ストリート系の主役。無地を選べば派手すぎず、誰でも取り入れやすい。', price: [2500, 4000], color: '黒・グレー', combo: 'ワイドパンツ、カーゴパンツ', vers: 5, find: '大きめのパーカーがあれば、ロゴが控えめなものを選ぼう。' },
      { name: 'ワイドパンツ', reason: 'ゆったりトップスとのバランスを取るための必須アイテム。', price: [2500, 4000], color: '黒・グレー・ベージュ', combo: 'パーカー、オーバーサイズT、スウェット', vers: 5, find: '太めのパンツやスウェットパンツ（無地）を探そう。' },
      { name: 'オーバーサイズTシャツ', reason: '安く手に入って、1枚でも重ね着でも使える。', price: [1000, 2500], color: '白・黒', combo: 'ワイドパンツ、パーカーの下', vers: 5, find: 'ワンサイズ大きい無地Tシャツでも代用できる。' },
      { name: 'ワイドカーゴパンツ', reason: 'ポケットのデザインで、シンプルな上でもストリート感が出る。', price: [3000, 5000], color: 'オリーブ・ベージュ・黒', combo: '無地パーカー、白T', vers: 4, find: 'ポケットの多い太めのパンツがあれば使おう。' },
      { name: 'ボリューム感のあるスニーカー', reason: 'ゆったりした服に負けない足元で、全身のバランスが整う。', price: [4000, 9000], color: '白・黒', combo: 'ワイドパンツ全般', vers: 4, find: '今ある中で一番ゴツめのスニーカーを洗って使おう。' },
      { name: '無地のキャップ', reason: '低予算で一気にストリート感が出る小物。髪型が決まらない日にも。', price: [1000, 2000], color: '黒・ベージュ', combo: 'パーカーコーデ全般', vers: 3, find: 'ロゴが小さいキャップがあれば使ってみよう。' }
    ],
    R: [
      { name: '無地のニット', reason: '韓国系の基本。少し短めの丈を選ぶと脚長に見える。', price: [2000, 4000], color: 'アイボリー・黒・グレー', combo: 'ワイドスラックス', vers: 5, find: '無地のニットかスウェットを探して、毛玉を取っておこう。' },
      { name: 'ワイドスラックス', reason: 'センタープレス入りの太めスラックスが、韓国系シルエットの土台。', price: [2500, 4000], color: '黒・グレー・ベージュ', combo: 'ニット、白T、ショート丈アウター', vers: 5, find: '太めの黒やグレーの長ズボンを探そう。' },
      { name: '白の無地Tシャツ', reason: 'インナーにも1枚でも使える。アウターやカーディガンの下に必須。', price: [1000, 2000], color: '白・黒', combo: 'ワイドスラックス、カーディガン、アウターの下', vers: 5, find: '首元がヨレていない白Tを探そう。' },
      { name: 'シンプルなレザー調シューズ', reason: '足元をきれいめにすると、全身が一気に洗練される。', price: [3000, 6000], color: '黒', combo: 'ワイドスラックス、ストレートパンツ', vers: 4, find: '黒の革靴か黒の無地スニーカーで代用できる。' },
      { name: 'ショート丈のアウター', reason: '腰までの短い丈で脚長シルエットが完成する韓国系の主役。', price: [4000, 9000], color: '黒・ブラウン・グレー', combo: 'ニット＋ワイドスラックス', vers: 4, find: '丈が腰くらいまでのブルゾンやジャケットがあれば使おう。' },
      { name: 'ニットカーディガン', reason: '羽織るだけで柔らかく今っぽい雰囲気に。', price: [2500, 4500], color: 'ベージュ・グレー', combo: '白T＋ワイドスラックス', vers: 4, find: '無地のカーディガンがあれば使おう。' }
    ]
  };

  /* ---------------------------------------------------------
     改善ポイント
     --------------------------------------------------------- */
  var IMPROVE = {
    size: {
      name: 'サイズ感',
      headline: '今のお前は、服のサイズ感から見直そう！',
      methods: [
        '肩の縫い目が自分の肩の端にあるか、鏡でチェックする',
        'トップスの着丈はベルトが隠れるくらい、パンツの裾は靴に少しかかる程度が目安',
        '手持ちの服で「上ゆったり×下すっきり」「上すっきり×下ゆったり」を着比べて、写真で比較する'
      ]
    },
    color: {
      name: '色合わせ',
      headline: '今のお前は、色の組み合わせから整えよう！',
      methods: [
        '全身の色は3色以内にする',
        '白・黒・グレー・紺をベースにして、色物は1点だけにする',
        '靴とトップスなど、同じ色を2か所に入れて色をつなげる'
      ]
    },
    coord: {
      name: 'コーディネート',
      headline: '今のお前は、上下の組み合わせ方から覚えよう！',
      methods: [
        '上下どちらかは無地のシンプルなアイテムにする',
        '上がゆったりなら下はすっきり、上がすっきりなら下は太めにして「メリハリ」をつける',
        '下のコーデ①を自分の「定番」にして、1週間同じ型で着回してみる'
      ]
    },
    item: {
      name: 'アイテム選び',
      headline: '今のお前は、買うアイテムの順番を決めよう！',
      methods: [
        'まずは下の「優先して揃えたいアイテムTOP3」の①から揃える',
        '柄やロゴが大きいものより、無地を選ぶ',
        '買う前に「手持ちの服3着以上と合わせられるか」を考える'
      ]
    }
  };
  var IMPROVE_ORDER = ['size', 'coord', 'color', 'item']; // 同点のときの優先順

  // 系統ごとに追加するワンポイント
  var IMPROVE_TYPE_TIP = {
    size: {
      K: 'きれいめ系は「ジャストサイズ」が命。肩・袖丈・裾の長さが合っているだけで清潔感が出る。',
      C: 'カジュアル系はTシャツの首元と着丈が大事。大きすぎるとだらしなく、小さすぎると窮屈に見える。',
      S: 'ゆったり服は「どこか1か所を締める」：袖をまくる・裾をロールアップする・靴にボリュームを持たせる。',
      R: '韓国系は「上は短め・下は太め」。トップスが長い時は前だけ軽くインして丈を調整する。'
    },
    color: {
      K: 'きれいめ系のおすすめ配色：白×黒、白×ネイビー、グレー×黒。',
      C: 'カジュアル系のおすすめ配色：白×インディゴ、グレー×黒、ネイビー×淡色ブルー。',
      S: 'ストリート系のおすすめ配色：黒×グレー×白、黒×オリーブ。服が大きい分、色数は少なめに。',
      R: '韓国系のおすすめ配色：アイボリー×黒、ベージュ×ブラウン、グレーの濃淡。'
    },
    coord: {
      K: 'きれいめ系は「シャツ or ニット × スラックス」を軸にすると迷わない。',
      C: 'カジュアル系は「無地T or スウェット × ストレートパンツ」を軸にすると迷わない。',
      S: 'ストリート系は「オーバーサイズの上 × ワイドパンツ × ボリューム靴」。上下とも大きい分、色を絞る。',
      R: '韓国系は「短め丈トップス × ワイドスラックス」を軸にすると迷わない。'
    },
    item: {
      K: 'きれいめ系なら、まず「白シャツ」と「黒スラックス」の2つで基本コーデが完成する。',
      C: 'カジュアル系なら、まず「無地T」と「ストレートデニム」の2つで基本コーデが完成する。',
      S: 'ストリート系なら、まず「無地パーカー」と「ワイドパンツ」の2つで基本コーデが完成する。',
      R: '韓国系なら、まず「無地ニット」と「ワイドスラックス」の2つで基本コーデが完成する。'
    }
  };

  // 0円でできる垢抜けワザ
  var ZERO_TIPS = [
    { t: 'シワを伸ばす', d: '洗濯後すぐに形を整えて干す。シャツはアイロン。シワがないだけで清潔感が段違い。' },
    { t: '毛玉・ヨレを取る', d: 'ニットやスウェットの毛玉を取る。首元がヨレたTシャツは部屋着に回す。' },
    { t: '色を3色以内に絞る', d: '手持ちの中から白・黒・グレー・紺を中心に組み直す。' },
    { t: '裾と袖を調整する', d: 'パンツの裾をロールアップ、袖を軽くまくるだけでバランスが良くなる。' },
    { t: '前だけタックイン', d: 'トップスの前だけ軽くパンツに入れると、脚が長く見える。' },
    { t: '靴を洗う', d: '汚れた靴は全身の印象を下げる。洗うかふくだけでOK。' }
  ];

  /* =========================================================
     状態と保存（端末内のみ）
     ========================================================= */
  var state = { answers: new Array(QUESTIONS.length).fill(null), idx: 0, done: false };

  function load() {
    try {
      var raw = localStorage.getItem(CONFIG.storageKey);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && Array.isArray(d.answers) && d.answers.length === QUESTIONS.length) {
        state.answers = d.answers.map(function (a) { return (a === 0 || a === 1 || a === 2 || a === 3) ? a : null; });
        state.idx = Math.min(Math.max(parseInt(d.idx, 10) || 0, 0), QUESTIONS.length - 1);
        state.done = !!d.done && state.answers.every(function (a) { return a !== null; });
      }
    } catch (e) { /* 保存できない環境では何もしない */ }
  }
  function save() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); } catch (e) { /* noop */ }
  }

  /* =========================================================
     診断ロジック
     ========================================================= */
  function diagnose(ans) {
    // ① ファッション系統スコア
    var score = { K: 0, C: 0, S: 0, R: 0 };
    var maxScore = 0;
    for (var i = 0; i < 6; i++) {
      var q = QUESTIONS[i];
      var opt = q.options[ans[i]];
      maxScore += 3 * q.weight;
      for (var k in opt.score) score[k] += opt.score[k] * q.weight;
    }
    var primaryOf = function (qi) { // その回答が最も加点する系統
      var s = QUESTIONS[qi].options[ans[qi]].score, best = null;
      for (var k in s) if (best === null || s[k] > s[best]) best = k;
      return best;
    };

    // 同点ルール：①Q1の回答が示す系統 → ②Q6の回答が示す系統 → ③Q2（普段の服装） → ④取り入れやすい順(C,K,R,S)
    var tieBreakers = [primaryOf(0), primaryOf(5), primaryOf(1)];
    function rank(a, b) {
      if (score[b] !== score[a]) return score[b] - score[a];
      for (var t = 0; t < tieBreakers.length; t++) {
        if (tieBreakers[t] === a && tieBreakers[t] !== b) return -1;
        if (tieBreakers[t] === b && tieBreakers[t] !== a) return 1;
      }
      return FALLBACK_ORDER.indexOf(a) - FALLBACK_ORDER.indexOf(b);
    }
    var order = TYPE_KEYS.slice().sort(rank);
    var top = order[0];
    var pct = {};
    TYPE_KEYS.forEach(function (k) { pct[k] = Math.round(score[k] / maxScore * 100); });
    var tied = score[order[0]] === score[order[1]];

    // 選ばれた理由：トップ系統を一番に示した回答
    var reasons = [];
    for (var j = 0; j < 6; j++) {
      if (primaryOf(j) === top) reasons.push({ label: QUESTIONS[j].short, text: QUESTIONS[j].options[ans[j]].t });
    }
    // 2位が近い（差が最大スコアの15%以内）ならミックス提案
    var second = order[1];
    var close = (score[top] - score[second]) <= maxScore * 0.15;

    // ② 改善ポイント
    var imp = { size: 0, color: 0, coord: 0, item: 0 };
    var why = { size: [], color: [], coord: [], item: [] };
    var q7 = ans[6], q8 = ans[7];
    if (q7 === 0) { imp.size += 5; why.size.push('サイズが大きすぎたり小さすぎたりすると答えたから'); }
    if (q7 === 1) { imp.size += 4; why.size.push('サイズ感が合っているか分からないと答えたから'); }
    if (q7 === 2) { imp.size += 3; imp.coord += 1; why.size.push('ゆったりした服のバランスが難しいと答えたから'); }
    if (q7 === 3) { imp.size -= 2; }
    if (q8 === 0) { imp.coord += 5; why.coord.push('上下の組み合わせが分からないと答えたから'); }
    if (q8 === 1) { imp.color += 5; why.color.push('色の組み合わせが分からないと答えたから'); }
    if (q8 === 2) { imp.item += 5; why.item.push('何を買えばいいか分からないと答えたから'); }
    if (q8 === 3) {
      // 「おしゃれに見えない」原因は回答だけでは特定できないので、可能性の高い順に少しずつ加点
      imp.coord += 3; imp.size += 2; imp.color += 1;
      why.coord.push('服はあるのにおしゃれに見えないと答えたから（組み合わせ方で変わることが多い）');
      if (q7 !== 3) why.size.push('おしゃれに見えない原因がサイズ感の可能性もあるから');
    }
    // Q1〜Q6からの参考情報
    if (top === 'S') { imp.size += 1; if (why.size.length) why.size.push('ストリート系はゆったり服のバランスが特に大事だから'); }
    var styleSet = {};
    for (var m = 1; m <= 4; m++) styleSet[primaryOf(m)] = true; // Q2〜Q5のアイテムの好み
    var spread = Object.keys(styleSet).length;
    if (spread >= 3) { imp.coord += 2; why.coord.push('選んだアイテムの系統がバラバラだったから（まとまりを作ると垢抜けやすい）'); }
    if (primaryOf(1) !== top) { imp.item += 2; why.item.push('普段の服（Q2）と、目指す系統が少し違うから'); }

    var impOrder = IMPROVE_ORDER.slice().sort(function (a, b) {
      if (imp[b] !== imp[a]) return imp[b] - imp[a];
      return IMPROVE_ORDER.indexOf(a) - IMPROVE_ORDER.indexOf(b);
    });

    // ③ 予算とシーン
    var budget = BUDGETS[ans[8]];
    var scene = SCENES[ans[9]];
    var items = pickItems(top, budget, scene);

    return {
      answers: ans.slice(), score: score, pct: pct, order: order, top: top, second: second, close: close, tied: tied,
      reasons: reasons.slice(0, 3), imp: imp, why: why, impOrder: impOrder,
      budget: budget, scene: scene, items: items,
      coords: [
        { level: '初心者向け', title: 'まずはこれ', data: COORDS[top].beginner },
        { level: scene.coordTitle, title: scene.label + 'に', data: COORDS[top].scene[scene.key] },
        { level: 'おしゃれ上級者向け', title: '慣れてきたら', data: COORDS[top].advanced }
      ]
    };
  }

  function pickItems(top, budget, scene) {
    var list = ITEMS[top].map(function (it, i) { return { it: it, i: i }; });
    var cap = budget.cap;
    var eligible;
    if (budget.key === 'zero') {
      eligible = list.slice(); // 0円：手持ちから探す順。優先度はそのまま
    } else {
      eligible = list.filter(function (x) { return x.it.price[0] <= cap; });
      if (eligible.length < 3) eligible = list.slice();
    }
    if (budget.key === 'b10') {
      // 予算に余裕があるときは、印象を大きく変える靴・アウターを1つ入れる
      var shoesOrOuter = eligible.filter(function (x) { return x.it.price[1] >= 6000; });
      if (shoesOrOuter.length) {
        var picked = eligible.filter(function (x) { return x.it.price[1] < 6000; }).slice(0, 2);
        picked.push(shoesOrOuter[0]);
        eligible = picked;
      }
    }
    if (scene.key === 'any') {
      // 「どんな場面でも」は着回しやすさを優先（同じなら元の優先度）
      eligible.sort(function (a, b) { return (b.it.vers - a.it.vers) || (a.i - b.i); });
    }
    return eligible.slice(0, 3).map(function (x) { return x.it; });
  }

  /* =========================================================
     表示ユーティリティ
     ========================================================= */
  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function yen(n) { return n.toLocaleString('ja-JP') + '円'; }
  function priceText(p) { return yen(p[0]) + '〜' + yen(p[1]); }
  function stars(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
  function colorOf(name) { return COLOR[name] || '#999'; }

  function showScreen(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.toggle('is-active', screens[i].id === id);
    window.scrollTo(0, 0);
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-show'); }, 2200);
  }

  /* =========================================================
     質問画面
     ========================================================= */
  var LETTERS = ['A', 'B', 'C', 'D'];
  var locked = false;

  function renderQuestion(dir) {
    var i = state.idx, q = QUESTIONS[i];
    $('q-num').textContent = i + 1;
    $('q-label').textContent = 'Q' + (i + 1);
    $('q-text').textContent = q.q;
    $('q-section').textContent = q.section + '  ·  ' + (i + 1 <= 6 ? 'あなたの好み' : i + 1 <= 8 ? '今の服装チェック' : '予算とシーン');
    $('q-hint').textContent = q.hint;
    $('progress-fill').style.width = (i / QUESTIONS.length * 100) + '%';
    $('progress').setAttribute('aria-valuenow', String(i));
    $('btn-back').textContent = i === 0 ? '← トップ' : '← 戻る';
    $('btn-back').setAttribute('aria-label', i === 0 ? 'トップに戻る' : '前の質問に戻る');

    var box = $('options');
    box.innerHTML = '';
    q.options.forEach(function (o, oi) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'option' + (state.answers[i] === oi ? ' is-selected' : '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', state.answers[i] === oi ? 'true' : 'false');
      b.style.setProperty('--d', (oi * 50) + 'ms');
      b.innerHTML = '<span class="option__key">' + LETTERS[oi] + '</span><span class="option__text">' + esc(o.t) + '</span><span class="option__check" aria-hidden="true"></span>';
      b.addEventListener('click', function () { choose(oi); });
      box.appendChild(b);
    });

    var card = $('qcard');
    card.classList.remove('anim-next', 'anim-prev');
    if (!reduceMotion) { void card.offsetWidth; card.classList.add(dir === 'prev' ? 'anim-prev' : 'anim-next'); }
    locked = false;
  }

  function choose(oi) {
    if (locked) return;
    locked = true;
    state.answers[state.idx] = oi;
    var all = $('options').querySelectorAll('.option');
    for (var j = 0; j < all.length; j++) {
      all[j].classList.toggle('is-selected', j === oi);
      all[j].setAttribute('aria-checked', j === oi ? 'true' : 'false');
    }
    $('progress-fill').style.width = ((state.idx + 1) / QUESTIONS.length * 100) + '%';
    save();
    setTimeout(function () {
      if (state.idx < QUESTIONS.length - 1) {
        state.idx++;
        save();
        renderQuestion('next');
      } else {
        finish();
      }
    }, reduceMotion ? 120 : 320);
  }

  function goBack() {
    if (state.idx === 0) { showScreen('screen-start'); refreshStart(); return; }
    state.idx--;
    save();
    renderQuestion('prev');
  }

  function startQuiz(fresh) {
    if (fresh) { state.answers = new Array(QUESTIONS.length).fill(null); state.idx = 0; state.done = false; save(); }
    showScreen('screen-quiz');
    renderQuestion('next');
  }

  function finish() {
    // 未回答があればそこへ戻す（通常は起きない）
    var miss = state.answers.indexOf(null);
    if (miss !== -1) { state.idx = miss; renderQuestion('next'); return; }
    state.done = true;
    save();
    showScreen('screen-loading');
    var steps = $('loading-steps').children;
    for (var i = 0; i < steps.length; i++) steps[i].className = '';
    var wait = reduceMotion ? 300 : 650;
    [0, 1, 2].forEach(function (n) {
      setTimeout(function () { steps[n].className = 'is-on'; }, wait * n + 100);
    });
    setTimeout(function () { showResult(); }, wait * 3 + 250);
  }

  /* =========================================================
     服装イラスト（CSSで描画）
     ========================================================= */
  function figHTML(c, big) {
    var top = c.top, pants = c.pants, shoes = c.shoes, outer = c.outer;
    var h = '<div class="fig' + (big ? ' fig--big' : '') + ' fig--top-' + top.shape + ' fig--fit-' + top.fit + '" aria-hidden="true">';
    h += '<span class="fig__head"></span><span class="fig__hair"></span>';
    if (top.shape === 'hoodie') h += '<span class="fig__hood" style="--c:' + colorOf(top.color) + '"></span>';
    h += '<span class="fig__pants fig__pants--' + pants.shape + '" style="--c:' + colorOf(pants.color) + '"><i></i><i></i></span>';
    h += '<span class="fig__shoes fig__shoes--' + shoes.shape + '" style="--c:' + colorOf(shoes.color) + '"><i></i><i></i></span>';
    h += '<span class="fig__top fig__top--' + top.shape + '" style="--c:' + colorOf(top.color) + '"><i class="sl sl--l"></i><i class="sl sl--r"></i>' + (top.shape === 'shirt' ? '<b class="collar"></b>' : '') + '</span>';
    if (outer) h += '<span class="fig__outer fig__outer--' + outer.shape + '" style="--c:' + colorOf(outer.color) + '"><i class="sl sl--l"></i><i class="sl sl--r"></i><b class="panel panel--l"></b><b class="panel panel--r"></b></span>';
    h += '</div>';
    return h;
  }

  function swatch(name) {
    return '<span class="sw" style="--c:' + colorOf(name) + '" title="' + esc(name) + '"></span>';
  }

  /* =========================================================
     結果画面
     ========================================================= */
  var currentResult = null;

  function showResult() {
    currentResult = diagnose(state.answers);
    renderResult(currentResult);
    showScreen('screen-result');
    setupReveal();
  }

  function renderResult(r) {
    var T = TYPES[r.top];
    var isZero = r.budget.key === 'zero';
    var medals = ['🥇', '🥈', '🥉'];
    var h = '';

    /* ---------- ヘッダー ---------- */
    h += '<header class="r-head reveal">';
    h += '<p class="r-head__done">🎉 診断完了！</p>';
    h += '<div class="r-head__talk"><img class="avatar js-char" src="./char-face.webp" width="294" height="320" alt="垢抜け関西人">';
    h += '<p class="bubble">お前におすすめのファッションは…</p></div>';
    h += '</header>';

    /* ---------- ① 系統 ---------- */
    h += '<section class="r-type reveal" id="sec-type" aria-labelledby="type-name">';
    h += '<p class="r-type__en">' + esc(T.en) + '</p>';
    h += '<h2 class="r-type__name" id="type-name"><span class="br">【</span>' + esc(T.name) + '<span class="br">】</span></h2>';
    h += '<p class="r-type__catch">「' + esc(T.catch) + '」</p>';
    h += '<div class="r-type__fig">' + figHTML(COORDS[r.top].beginner, true) + '</div>';
    h += '<ul class="chips">' + T.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>';
    h += '<p class="r-type__desc">' + esc(T.desc) + '</p>';
    h += '<div class="r-reason"><p class="r-reason__title">選ばれた理由</p><ul>';
    r.reasons.forEach(function (x) { h += '<li><span>' + esc(x.label) + '</span>「' + esc(x.text) + '」</li>'; });
    if (!r.reasons.length) h += '<li>回答全体を合計すると、この系統のアイテムを一番多く選んでいたから</li>';
    if (r.tied) h += '<li class="r-reason__note">' + esc(TYPES[r.second].name) + 'と同点やったけど、「' + esc(QUESTIONS[0].short) + '」「' + esc(QUESTIONS[5].short) + '」の答えを優先して判定したで。</li>';
    h += '</ul></div>';
    if (r.close && !r.tied) h += '<p class="r-mix">💡 2位の<strong>' + esc(TYPES[r.second].name) + '</strong>とも相性が近いから、慣れてきたら少し取り入れてもええで。</p>';
    h += '<div class="r-palette"><p>おすすめの色</p><div>' + T.colors.map(function (c) { return '<span class="r-palette__c">' + swatch(c) + esc(c) + '</span>'; }).join('') + '</div></div>';
    h += '<p class="r-rule">📏 ' + esc(T.rule) + '</p>';
    h += '</section>';

    /* ---------- ② TOP3 ---------- */
    h += '<section class="r-sec reveal" id="sec-rank" aria-labelledby="rank-title">';
    h += secHead('RANKING', 'おすすめファッションランキングTOP3', 'rank-title');
    h += '<ol class="rank">';
    r.order.slice(0, 3).forEach(function (k, i) {
      h += '<li class="rank__item' + (i === 0 ? ' is-top' : '') + '">';
      h += '<span class="rank__medal">' + medals[i] + '</span>';
      h += '<span class="rank__name">' + esc(TYPES[k].name) + '</span>';
      h += '<span class="rank__pct"><b class="js-count" data-to="' + r.pct[k] + '">0</b>%</span>';
      h += '<span class="rank__bar"><span class="rank__fill" style="--w:' + r.pct[k] + '%"></span></span>';
      h += '</li>';
    });
    h += '</ol>';
    h += '<p class="note">※%は、Q1〜Q6の回答がそれぞれの系統にどれだけ当てはまったかを表す「回答との相性度（相対値）」です。外見的に似合う確率ではありません。</p>';
    h += '</section>';

    /* ---------- ③ 改善ポイント ---------- */
    var p1 = r.impOrder[0], P1 = IMPROVE[p1];
    h += '<section class="r-sec reveal" id="sec-improve" aria-labelledby="imp-title">';
    h += secHead('CHECK POINT', '今の服装で改善するべきポイント', 'imp-title');
    h += '<div class="imp imp--main">';
    h += '<p class="imp__tag">最優先</p>';
    h += '<h3 class="imp__name">' + esc(P1.name) + '</h3>';
    h += '<p class="imp__headline">「' + esc(P1.headline) + '」</p>';
    if (r.why[p1].length) h += '<p class="imp__why">判定の理由：' + esc(r.why[p1][0]) + '</p>';
    h += '<p class="imp__sub">改善方法</p><ol class="imp__list">';
    P1.methods.forEach(function (m) { h += '<li>' + esc(m) + '</li>'; });
    h += '</ol>';
    h += '<p class="imp__tip">👉 ' + esc(IMPROVE_TYPE_TIP[p1][r.top]) + '</p>';
    h += '</div>';
    h += '<div class="imp-sub">';
    [r.impOrder[1], r.impOrder[2]].forEach(function (k, i) {
      h += '<details class="imp imp--sub"><summary><span class="imp__tag imp__tag--sub">' + (i === 0 ? '次に' : 'その次') + '</span>' + esc(IMPROVE[k].name) + '</summary>';
      h += '<ul class="imp__list imp__list--plain">';
      IMPROVE[k].methods.slice(0, 2).forEach(function (m) { h += '<li>' + esc(m) + '</li>'; });
      h += '<li>' + esc(IMPROVE_TYPE_TIP[k][r.top]) + '</li></ul></details>';
    });
    h += '</div>';
    if (state.answers[6] === 3 && p1 !== 'size') h += '<p class="note">サイズ感は「選べている」と答えてくれたから、今回は優先度を下げてあるで。</p>';
    h += '</section>';

    /* ---------- 0円ワザ（0円のときは上に、それ以外は後で） ---------- */
    var zeroHTML = '<section class="r-sec reveal' + (isZero ? ' r-sec--zero' : '') + '" id="sec-zero" aria-labelledby="zero-title">' +
      secHead('0 YEN', isZero ? '0円！手持ちの服で今日からできること' : '0円でできる垢抜けワザ', 'zero-title') +
      '<ul class="zero">' + ZERO_TIPS.map(function (z, i) { return '<li><span class="zero__no">' + (i + 1) + '</span><div><b>' + esc(z.t) + '</b><p>' + esc(z.d) + '</p></div></li>'; }).join('') + '</ul></section>';
    if (isZero) h += zeroHTML;

    /* ---------- ④ コーデ3選 ---------- */
    h += '<section class="r-sec r-sec--hl reveal" id="sec-coord" aria-labelledby="coord-title">';
    h += secHead('COORDINATE', 'おすすめコーディネート3選', 'coord-title');
    h += '<p class="r-sec__lead">「この服とこのズボンを合わせればええんや！」が分かるように、そのまま真似できる組み合わせにしたで。</p>';
    r.coords.forEach(function (c, i) {
      var d = c.data;
      h += '<article class="coord">';
      h += '<div class="coord__head"><span class="coord__no">0' + (i + 1) + '</span><div><p class="coord__level">コーデ' + ['①', '②', '③'][i] + '：' + esc(c.level) + '</p></div></div>';
      h += '<div class="coord__body"><div class="coord__fig">' + figHTML(d, false) + '</div><dl class="coord__list">';
      if (d.outer) h += partRow('羽織り', d.outer);
      h += partRow('トップス', d.top) + partRow('パンツ', d.pants) + partRow('靴', d.shoes);
      h += '</dl></div>';
      h += '<p class="coord__point"><b>ポイント</b>「' + esc(d.point) + '」</p>';
      if (isZero) h += '<p class="coord__alt">🧺 手持ちで代用するなら：' + esc(d.alt) + '</p>';
      h += '</article>';
    });
    h += '</section>';

    /* ---------- ⑤ アイテムTOP3 ---------- */
    h += '<section class="r-sec r-sec--hl reveal" id="sec-items" aria-labelledby="items-title">';
    h += secHead('MUST ITEMS', isZero ? 'まず手持ちから探したいアイテムTOP3' : '優先して揃えたいアイテムTOP3', 'items-title');
    h += '<p class="r-sec__lead">予算「' + esc(r.budget.label) + '」' + (r.scene.key === 'any' ? '・着回し重視' : '') + 'に合わせて選んだで。' + budgetLead(r.budget) + '</p>';
    r.items.forEach(function (it, i) {
      h += '<article class="item">';
      h += '<div class="item__head"><span class="item__rank">' + (i + 1) + '</span><h3 class="item__name">' + esc(it.name) + '</h3></div>';
      h += '<p class="item__reason">' + esc(it.reason) + '</p>';
      h += '<dl class="item__spec">';
      if (isZero) {
        h += '<div><dt>目安価格</dt><dd><b>0円</b>（手持ちを活用）<small>持っていない場合の目安：' + priceText(it.price) + '</small></dd></div>';
        h += '<div><dt>探し方</dt><dd>' + esc(it.find) + '</dd></div>';
      } else {
        h += '<div><dt>目安価格</dt><dd><b>' + priceText(it.price) + '</b><small>プチプラ店でよく見かける価格帯の目安</small></dd></div>';
      }
      h += '<div><dt>おすすめの色</dt><dd>' + esc(it.color) + '</dd></div>';
      h += '<div><dt>組み合わせ方</dt><dd>' + esc(it.combo) + '</dd></div>';
      h += '<div><dt>着回しやすさ</dt><dd><span class="stars" aria-label="5段階中' + it.vers + '">' + stars(it.vers) + '</span></dd></div>';
      h += '</dl></article>';
    });
    h += '<p class="note">※価格は一般的な目安です。実際の商品の価格・在庫はお店や通販サイトで確認してな。</p>';
    h += '</section>';

    if (!isZero) h += zeroHTML;

    /* ---------- まとめ（スクショ用） ---------- */
    var c1 = r.coords[0].data;
    h += '<section class="r-sec reveal" id="sec-summary" aria-labelledby="sum-title">';
    h += secHead('SUMMARY', 'スクショ用まとめ', 'sum-title');
    h += '<div class="summary">';
    h += '<p class="summary__brand">垢抜け関西人の服装診断</p>';
    h += '<p class="summary__label">俺に合うファッションは</p>';
    h += '<p class="summary__type">' + esc(T.name) + '</p>';
    h += '<p class="summary__rank">' + r.order.slice(0, 3).map(function (k, i) { return medals[i] + esc(TYPES[k].name); }).join('　') + '</p>';
    h += '<div class="summary__grid">';
    h += '<div class="summary__fig">' + figHTML(c1, false) + '</div>';
    h += '<div><p class="summary__h">明日はこれ着とけ</p><p class="summary__p">' + (c1.outer ? esc(c1.outer.name.replace(/（.*?）/, '')) + '<br>' : '') + esc(c1.top.name) + '<br>' + esc(c1.pants.name) + '<br>' + esc(c1.shoes.name) + '</p>';
    h += '<p class="summary__h">最優先の改善</p><p class="summary__p">' + esc(P1.name) + '</p>';
    h += '<p class="summary__h">まず揃える</p><p class="summary__p">' + esc(r.items[0].name) + '</p></div>';
    h += '</div></div>';
    h += '</section>';

    /* ---------- シェア・再診断 ---------- */
    h += '<section class="r-sec r-actions reveal" aria-label="シェアと再診断">';
    h += '<button type="button" class="btn btn--primary" id="btn-share"><span>📤 診断結果をシェアする</span></button>';
    h += '<div class="r-actions__row">';
    h += '<a class="btn btn--sub" id="btn-x" target="_blank" rel="noopener noreferrer">𝕏 でポスト</a>';
    h += '<a class="btn btn--sub" id="btn-line" target="_blank" rel="noopener noreferrer">LINEで送る</a>';
    h += '<button type="button" class="btn btn--sub" id="btn-copy">結果をコピー</button>';
    h += '</div>';
    h += '<button type="button" class="btn btn--ghost" id="btn-retry">もう一度診断する</button>';
    h += '</section>';

    /* ---------- Instagram ---------- */
    h += '<section class="insta reveal" aria-labelledby="insta-title">';
    h += '<img class="insta__char js-char" src="./char.webp" width="581" height="760" alt="" loading="lazy">';
    h += '<h2 class="insta__title" id="insta-title">🔥 服装だけじゃ、<br>垢抜けは完成せえへん！</h2>';
    h += '<p class="insta__text">髪型・眉毛・スキンケア・清潔感まで、垢抜けに必要なことを発信中！</p>';
    h += '<p class="insta__text"><strong>垢抜け関西人のInstagramで、さらにかっこよくなろう！</strong></p>';
    h += '<a class="btn btn--insta" id="btn-insta" target="_blank" rel="noopener noreferrer">🔥 垢抜け関西人をフォローする</a>';
    h += '<p class="insta__sub" id="insta-sub"></p>';
    h += '</section>';

    h += '<footer class="r-foot"><p>この診断は回答をもとにした提案で、外見上の似合う・似合わないを判定するものではありません。回答と結果はこの端末の中だけに保存され、外部には送信されません。</p></footer>';

    $('result').innerHTML = h;
    bindResult(r);
    hideBrokenChars();
  }

  function secHead(en, ja, id) {
    return '<div class="sec-head"><p class="sec-head__en">' + esc(en) + '</p><h2 class="sec-head__ja" id="' + id + '">' + esc(ja) + '</h2></div>';
  }
  function partRow(label, p) {
    return '<div class="part"><dt>' + esc(label) + '</dt><dd>' + swatch(p.color) + esc(p.name) + '</dd></div>';
  }
  function budgetLead(b) {
    if (b.key === 'zero') return 'まずは手持ちの服から探して、どうしても無い物だけ後で買えばOK。';
    if (b.key === 'b3') return '3,000円なら①から1つずつ。残りは次のお小遣いで揃えていこう。';
    if (b.key === 'b5') return '5,000円なら①＋②（または③）くらいが目安。';
    return '1万円以上あれば3つ揃えて、コーデ①〜③が全部作れるで。';
  }

  /* ---------- シェア ---------- */
  function siteUrl() {
    if (CONFIG.siteUrl) return CONFIG.siteUrl;
    return location.href.split('#')[0].split('?')[0];
  }
  function shareBody(r) {
    var t = r.order;
    return '【垢抜け関西人の服装診断】\n俺に合うファッションは『' + TYPES[r.top].name + '』やった！\n' +
      '🥇' + TYPES[t[0]].name + ' 🥈' + TYPES[t[1]].name + ' 🥉' + TYPES[t[2]].name + '\n' +
      'お前に似合う服装、知ってる？👇';
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function bindResult(r) {
    var body = shareBody(r), url = siteUrl();
    $('btn-x').href = 'https://x.com/intent/post?text=' + encodeURIComponent(body + '\n') + '&url=' + encodeURIComponent(url);
    $('btn-line').href = 'https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(body);
    $('btn-copy').addEventListener('click', function () {
      copyText(body + '\n' + url).then(function (ok) { toast(ok ? '📋 診断結果をコピーしたで！' : 'コピーできへんかった…長押しで選択してな'); });
    });
    $('btn-share').addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: document.title, text: body, url: url }).catch(function () { /* キャンセル時は何もしない */ });
      } else {
        copyText(body + '\n' + url).then(function (ok) { toast(ok ? '📋 シェア用の文章をコピーしたで！' : 'コピーできへんかった…'); });
      }
    });
    $('btn-retry').addEventListener('click', function () { startQuiz(true); });
    setupInsta();
  }

  /* ---------- Instagram ---------- */
  function setupInsta() {
    var btn = $('btn-insta');
    if (!btn) return;
    var url = (CONFIG.instagramUrl || '').trim();
    var valid = /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?(\?.*)?$/.test(url);
    if (valid) {
      btn.href = url;
    } else {
      btn.removeAttribute('href');
      btn.removeAttribute('target');
      btn.classList.add('is-disabled');
      btn.setAttribute('aria-disabled', 'true');
      btn.textContent = '📸 Instagramは準備中';
      $('insta-sub').textContent = '※アカウントのリンクは準備中です';
    }
  }

  /* ---------- 表示アニメーション ---------- */
  function setupReveal() {
    var els = document.querySelectorAll('#result .reveal');
    var counters = document.querySelectorAll('#result .js-count');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      for (var i = 0; i < els.length; i++) els[i].classList.add('is-in');
      for (var j = 0; j < counters.length; j++) counters[j].textContent = counters[j].getAttribute('data-to');
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        var cs = e.target.querySelectorAll('.js-count');
        for (var k = 0; k < cs.length; k++) countUp(cs[k]);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    for (var n = 0; n < els.length; n++) io.observe(els[n]);
  }
  function countUp(el) {
    var to = parseInt(el.getAttribute('data-to'), 10) || 0, start = null, dur = 900;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- キャラ画像が無い場合は非表示 ---------- */
  function hideBrokenChars() {
    var imgs = document.querySelectorAll('.js-char');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        var hide = function () { img.style.display = 'none'; document.body.classList.add('no-char'); };
        if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) hide();
        img.addEventListener('error', hide);
      })(imgs[i]);
    }
  }

  /* =========================================================
     スタート画面
     ========================================================= */
  function refreshStart() {
    var answered = state.answers.filter(function (a) { return a !== null; }).length;
    $('btn-show-last').hidden = !state.done;
    $('btn-resume').hidden = state.done || answered === 0;
    if (!state.done && answered > 0) $('btn-resume').textContent = '続きから再開する（Q' + (state.idx + 1) + 'から）';
  }

  function init() {
    load();
    hideBrokenChars();
    refreshStart();
    $('btn-start').addEventListener('click', function () { startQuiz(true); });
    $('btn-resume').addEventListener('click', function () { startQuiz(false); });
    $('btn-show-last').addEventListener('click', function () { showResult(); });
    $('btn-back').addEventListener('click', goBack);
  }

  // テスト・確認用（ブラウザのコンソールから診断ロジックを呼べる）
  window.AkanukeFashion = { diagnose: diagnose, QUESTIONS: QUESTIONS };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
