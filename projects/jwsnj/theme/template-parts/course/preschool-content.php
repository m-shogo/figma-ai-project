<?php
/**
 * Design-authorized copy, verified existing icons, and the 16 official media originals.
 * Unapproved FAQ answers and link destinations stay absent.
 * Isolated QA may load this sample. Production ACF pages do not use it as fallback.
 */
defined('ABSPATH') || exit;
return [
  'intro' => [
    'heading' => '幼児部について',
    'heading_en' => 'PRESCHOOL',
    'lead' => "海外で暮らす子どもたちの、\n<span>心とことばの成長</span>を支えます。",
    'description' => "幼児部では、担任とアシスタントの2名体制で活動を支えます。\n友達と日本語で過ごし、季節の行事や体験を楽しみながら、ことばの力と豊かな心を育みます。",
    'grades' => ['年中組（満4歳以上）', '年長組（満5歳以上）'],
    'photo' => get_theme_file_uri('images/course/img_preschool-intro.webp'),
    'links' => [
      ['label' => '入学・編入案内', 'icon' => get_theme_file_uri('images/top/ico_flow.svg')],
      ['label' => '学費', 'icon' => get_theme_file_uri('images/top/ico_fee.svg')],
    ],
  ],
  'features' => [
    'heading' => '幼児部の特長',
    'badge' => get_theme_file_uri('images/course/ico_preschool-badge.svg'),
    'cards' => [
      [
        'src' => get_theme_file_uri('images/course/img_preschool-feature-01.svg'),
        'title' => '遊びを通して、日本語に親しむ',
        'text' => '歌や手遊び、絵本の読み聞かせなどを通して、日本語を自然に使う楽しさを育みます。遊びの中でことばにふれながら、伝える力の土台を築きます。',
      ],
      [
        'src' => get_theme_file_uri('images/course/img_preschool-feature-02.svg'),
        'title' => '日本の文化や行事を体験できる',
        'title_size' => 'large',
        'text' => '季節ごとの行事や体験活動を通して、海外にいながら日本の文化や習慣に親しめます。楽しみながら、日本ならではの季節感や行事の意味を学びます。',
      ],
      [
        'src' => get_theme_file_uri('images/course/img_preschool-feature-03.svg'),
        'title' => '友達と関わり、心豊かに成長する',
        'text' => '友達と一緒に遊び、学ぶ時間を通して、相手を思いやる気持ちや協力する力を育みます。日本語でのやりとりを重ねながら、安心して過ごせる居場所づくりを大切にしています。',
      ],
    ],
  ],
  'schedule' => [
    'heading' => '幼児部の一日',
    'entries' => [
      ['time' => '8:50', 'title' => '登園', 'text' => '朝の支度　自由遊び'],
      ['time' => '9:30', 'title' => '朝の会', 'text' => '朝の歌、ダンス、お当番の紹介、絵本の貸し出し'],
      ['time' => '10：00', 'text' => '歌、ダンス、絵本の読み聞かせ'],
      ['time' => '10：30', 'title' => '活動', 'text' => '季節の製作や運動遊び、リズム遊び等'],
      ['time' => '11：45', 'title' => '昼食', 'text' => '自由遊び'],
      ['time' => '13：00', 'title' => '縦割り活動', 'text' => '外遊び、行事の集会、誕生会等', 'mobile_type' => 'emphasis'],
      ['time' => '14：00', 'title' => '帰りのしたく', 'text' => '紙芝居、言葉遊び、文字指導'],
      ['time' => '14：30', 'title' => '下校', 'text' => '帰りの歌、ご挨拶'],
    ],
    'photos' => [
      ['src' => get_theme_file_uri('images/course/img_preschool-schedule-bus.webp')],
      ['src' => get_theme_file_uri('images/course/img_preschool-schedule-crafts.webp')],
      ['src' => get_theme_file_uri('images/course/img_preschool-schedule-festival.webp')],
      ['src' => get_theme_file_uri('images/course/img_preschool-schedule-desk.webp')],
    ],
    'note' => '※上記は年長クラスのスケジュールとなり、年中クラスは若干の違いがございます。',
  ],
  'annual' => [
    'heading' => '年間行事',
    'heading_en' => 'ANNUAL EVENT',
    'intro' => 'NJ州の豊かな四季の暮らしの中で、日本の文化に合わせた楽しい活動やイベントを、充実した施設と経験豊富な教師陣により提供します。',
    'events' => [
      ['title' => '入園式', 'src' => get_theme_file_uri('images/course/img_preschool-annual-entrance.webp'), 'text' => '新年度のスタートにあたり、「入園式・入学式」を実施します。一堂に会した講堂は、熱気であふれています。'],
      ['title' => '七夕', 'src' => get_theme_file_uri('images/course/img_preschool-annual-tanabata.webp'), 'text' => '父母の会の方々が中心となって、七夕用の笹を用意してくださり、七夕飾りを行います。児童・生徒がそれぞれの願いを書いて、笹に飾り付けます。廊下一面に並べられた笹の香りや七夕気分を盛り上げてくれます。'],
      ['title' => '秋祭り', 'label_size' => 'large', 'src' => get_theme_file_uri('images/course/img_preschool-annual-festival.webp'), 'text' => '9月に、秋祭りを実施します。はっぴを着て、お神輿を担いだり、踊りを踊ったりして、みんなでお祭りを楽しみます。'],
      ['title' => '遠足', 'src' => get_theme_file_uri('images/course/img_preschool-annual-excursion.webp'), 'text' => '9月には近くの公園に親子で遠足に行きます。一緒にゲームをしたり、運動をして楽しみます。新たに日本から来た親子もここで周りの人たちと仲良くなることができます。'],
    ],
  ],
  'timetable' => [
    'heading' => '時間割',
    'items' => ['8:50 登校', '午前1～3校時', '昼食・お昼休み', '午後4～5校時', '14:30 下校'],
    'photos' => [
      ['src' => get_theme_file_uri('images/course/img_preschool-timetable-outdoors.webp'), 'alt' => ''],
      ['src' => get_theme_file_uri('images/course/img_preschool-timetable-classroom.webp'), 'alt' => ''],
    ],
  ],
  'faq' => [
    'items' => [
      ['question' => '何歳から、何年生まで通えますか？'],
      [
        'question' => '日本語に不安がある場合も、入学を相談できますか？',
        'answer' => '本校には、日本語や日本の文化を学ぶ国際学級があります。通常の学級では日本語で学習し、校内での英語使用を禁止していますが、国際学級はその対象外です。お子さまの日本語力や学習状況に応じた入学・学級のご相談は、事前にお問い合わせください。',
        'open' => true,
      ],
      ['question' => '授業はいつ、どこで行われますか？'],
      ['question' => 'どのような教科や日本文化を学べますか？'],
      ['question' => '宿題はありますか？ 保護者のサポートは必要ですか？'],
      ['question' => '年度途中でも編入できますか？'],
    ],
  ],
  'cta' => [
    'background' => get_theme_file_uri('images/course/img_preschool-cta.webp'),
    'heading' => "幼児部への入学・\n編入をご検討の方へ",
    'description' => "入学・編入に関する手続きの流れをご案内しています。\nお子さまの学習や入学に関してご不明な点がございましたら、お気軽にお問い合わせください。",
    'links' => [
      ['label' => 'お問い合わせはこちら', 'href' => '', 'color' => 'contact'],
      ['label' => '入学・編入案内はこちら', 'href' => '', 'color' => 'admission'],
    ],
  ],
];
